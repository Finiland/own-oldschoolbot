// CAUTION: THIS IS DONE BY AI!


/**
 * Migrates custom Discord emojis found in `src/` and `packages/` into this bot's
 * Application Emojis (max 2,000, usable everywhere without extra emoji servers or
 * USE_EXTERNAL_EMOJIS), saves the oldId -> newId mapping, and rewrites the IDs in source files.
 *
 * Usage:
 *   # 1. Preview without uploading or editing files:
 *   pnpm tsx --env-file=.env scripts/migrateEmojis.ts --dry-run
 *
 *   # 2. Two-step workflow (upload first, inspect/rename emojis in Discord Portal, then replace):
 *   pnpm tsx --env-file=.env scripts/migrateEmojis.ts --no-replace
 *   pnpm tsx --env-file=.env scripts/migrateEmojis.ts --replace-only
 *
 *   # Or upload missing emojis and update all IDs in one go:
 *   pnpm tsx --env-file=.env scripts/migrateEmojis.ts
 *
 *   # 3. Rebuild toolkit so changes in packages/toolkit/src/constants.ts take effect:
 *   pnpm --filter @oldschoolgg/toolkit build
 *
 * Optional flags:
 *   --dry-run        Do not upload emojis or modify source files.
 *   --no-replace     Upload emojis and save mapping JSON, but do not edit source files.
 *   --replace-only   Only update IDs/names in source files (using map JSON + fresh Discord names unless --skip-api).
 *   --skip-api       Skip Discord API calls (works with --dry-run or --replace-only).
 *   --check-cdn      In --dry-run mode, also verify CDN availability with HEAD requests.
 *   --map <path>     Mapping JSON path (default: scripts/emoji-map.json).
 *   --delay <ms>     Delay between uploads in ms (default: 300).
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

interface ScannedEmoji {
	id: string;
	name: string;
	animated: boolean;
	files: Set<string>;
}

interface DiscordEmoji {
	id: string;
	name: string;
	animated?: boolean;
}

interface EmojiMapFile {
	/** oldId -> newId */
	map: Record<string, string>;
	/** oldId -> { name, newId, animated } */
	meta: Record<string, { name: string; newId: string; animated: boolean }>;
}

const DISCORD_API_BASE = 'https://discord.com/api/v10';
const MAX_EMOJI_BYTES = 256 * 1024;
const TARGET_DIRS = ['src', 'packages'];
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage']);
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.mjs', '.cjs']);

const FULL_EMOJI_REGEX = /<(a?):([A-Za-z0-9_]{2,32}):(\d{17,20})>/g;
const REACT_EMOJI_REGEX = /['"]([A-Za-z0-9_]{2,32}):(\d{17,20})['"]/g;
const BARE_COMPONENT_EMOJI_REGEX = /emoji:\s*['"](\d{17,20})['"]|setEmoji\(\s*\{\s*id:\s*['"](\d{17,20})['"]/g;
const EMOJI_ID_OBJECT_ENTRY_REGEX = /([A-Za-z0-9_]+)\s*:\s*['"](\d{17,20})['"]/g;

function parseArgs(argv: string[]) {
	const flags = new Set<string>();
	let mapPath = 'scripts/emojis/emoji-map.json';
	let delayMs = 300;

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '--map' && argv[i + 1]) {
			mapPath = argv[++i];
		} else if (arg === '--delay' && argv[i + 1]) {
			const parsed = Number(argv[++i]);
			if (!Number.isFinite(parsed) || parsed < 0) {
				throw new Error(`Invalid --delay value: ${argv[i]}`);
			}
			delayMs = parsed;
		} else {
			flags.add(arg);
		}
	}

	const dryRun = flags.has('--dry-run');
	const noReplace = flags.has('--no-replace');
	const replaceOnly = flags.has('--replace-only');
	const skipApi = flags.has('--skip-api');
	const checkCdn = flags.has('--check-cdn');

	if (noReplace && replaceOnly) {
		throw new Error('--no-replace and --replace-only cannot be used together.');
	}
	if (skipApi && !dryRun && !replaceOnly) {
		throw new Error('--skip-api can only be used together with --dry-run or --replace-only.');
	}

	return { dryRun, noReplace, replaceOnly, skipApi, checkCdn, mapPath, delayMs };
}

function collectSourceFiles(rootDir: string): string[] {
	const files: string[] = [];

	function walk(dir: string) {
		if (!existsSync(dir)) return;
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			if (IGNORED_DIRS.has(entry.name)) continue;
			const fullPath = join(dir, entry.name);
			if (entry.isDirectory()) {
				walk(fullPath);
			} else if (entry.isFile() && SOURCE_EXTENSIONS.has(extname(entry.name))) {
				files.push(fullPath);
			}
		}
	}

	for (const dir of TARGET_DIRS) {
		walk(join(rootDir, dir));
	}
	return files;
}

function sanitizeEmojiName(rawName: string): string {
	const cleaned = rawName.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 32);
	return cleaned.length >= 2 ? cleaned : `emoji_${cleaned}`.slice(0, 32);
}

function allocateUniqueName(desired: string, usedNamesLower: Set<string>): string {
	const base = sanitizeEmojiName(desired);
	if (!usedNamesLower.has(base.toLowerCase())) {
		usedNamesLower.add(base.toLowerCase());
		return base;
	}

	for (let suffix = 2; suffix < 1000; suffix++) {
		const suffixStr = `_${suffix}`;
		const candidate = `${base.slice(0, 32 - suffixStr.length)}${suffixStr}`;
		if (!usedNamesLower.has(candidate.toLowerCase())) {
			usedNamesLower.add(candidate.toLowerCase());
			return candidate;
		}
	}
	throw new Error(`Could not allocate unique emoji name for "${desired}"`);
}

function scanEmojis(rootDir: string, files: string[]): Map<string, ScannedEmoji> {
	const emojis = new Map<string, ScannedEmoji>();

	function record(id: string, name: string, animated: boolean, filePath: string) {
		const rel = relative(rootDir, filePath);
		const existing = emojis.get(id);
		if (existing) {
			existing.files.add(rel);
			if (animated) existing.animated = true;
			// Prefer a real name over a generated fallback name.
			if (existing.name.startsWith('emoji_') && !name.startsWith('emoji_')) {
				existing.name = name;
			}
			return;
		}
		emojis.set(id, { id, name, animated, files: new Set([rel]) });
	}

	for (const filePath of files) {
		const content = readFileSync(filePath, 'utf8');

		for (const match of content.matchAll(FULL_EMOJI_REGEX)) {
			record(match[3], match[2], match[1] === 'a', filePath);
		}

		for (const match of content.matchAll(REACT_EMOJI_REGEX)) {
			record(match[2], match[1], false, filePath);
		}

		if (relative(rootDir, filePath).replaceAll('\\', '/') === 'src/lib/data/emojis.ts') {
			const emojiIdBlock = content.match(/export const EmojiId\s*=\s*\{([\s\S]*?)\};/);
			if (emojiIdBlock) {
				for (const match of emojiIdBlock[1].matchAll(EMOJI_ID_OBJECT_ENTRY_REGEX)) {
					record(match[2], match[1], false, filePath);
				}
			}
		}

		for (const match of content.matchAll(BARE_COMPONENT_EMOJI_REGEX)) {
			const id = match[1] ?? match[2];
			if (id && !emojis.has(id)) {
				record(id, `emoji_${id.slice(-6)}`, false, filePath);
			}
		}
	}

	return emojis;
}

function loadExistingMap(mapPath: string): EmojiMapFile {
	if (!existsSync(mapPath)) {
		return { map: {}, meta: {} };
	}
	return JSON.parse(readFileSync(mapPath, 'utf8')) as EmojiMapFile;
}

function saveMap(mapPath: string, data: EmojiMapFile) {
	writeFileSync(mapPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function sleep(ms: number) {
	return new Promise(resolve => setTimeout(resolve, ms));
}

async function discordFetch(url: string, token: string, init?: RequestInit): Promise<Response> {
	for (let attempt = 0; attempt < 5; attempt++) {
		const res = await fetch(url, {
			...init,
			headers: {
				Authorization: `Bot ${token}`,
				...(init?.headers ?? {})
			}
		});

		if (res.status === 429) {
			const body = (await res.json().catch(() => ({}))) as { retry_after?: number };
			const waitMs = Math.ceil((body.retry_after ?? 2) * 1000) + 250;
			console.log(`Rate limited by Discord, waiting ${waitMs}ms...`);
			await sleep(waitMs);
			continue;
		}
		return res;
	}
	throw new Error(`Exceeded rate-limit retries for ${url}`);
}

async function fetchApplicationEmojis(clientId: string, token: string): Promise<DiscordEmoji[]> {
	const res = await discordFetch(`${DISCORD_API_BASE}/applications/${clientId}/emojis`, token);
	if (!res.ok) {
		throw new Error(`Failed to fetch application emojis (${res.status}): ${await res.text()}`);
	}
	const body = (await res.json()) as { items?: DiscordEmoji[] };
	return body.items ?? [];
}

function getCandidateCdnUrls(emoji: ScannedEmoji): { url: string; mime: string }[] {
	const base = `https://cdn.discordapp.com/emojis/${emoji.id}`;
	if (emoji.animated) {
		return [
			{ url: `${base}.gif?size=128`, mime: 'image/gif' },
			{ url: `${base}.webp?size=128&animated=true`, mime: 'image/webp' }
		];
	}
	return [
		{ url: `${base}.png?size=128`, mime: 'image/png' },
		{ url: `${base}.webp?size=128`, mime: 'image/webp' },
		{ url: `${base}.gif?size=128`, mime: 'image/gif' }
	];
}

async function checkCdnAvailability(emoji: ScannedEmoji): Promise<string | null> {
	for (const candidate of getCandidateCdnUrls(emoji)) {
		const res = await fetch(candidate.url, { method: 'HEAD' });
		if (res.ok) return candidate.url;
	}
	return null;
}

async function downloadEmojiAsDataUri(emoji: ScannedEmoji): Promise<{ dataUri: string; animated: boolean } | null> {
	for (const candidate of getCandidateCdnUrls(emoji)) {
		const res = await fetch(candidate.url);
		if (!res.ok) continue;
		const buffer = Buffer.from(await res.arrayBuffer());
		if (buffer.byteLength > MAX_EMOJI_BYTES) {
			throw new Error(`Emoji ${emoji.name} (${emoji.id}) exceeds 256 KiB (${buffer.byteLength} bytes).`);
		}
		const contentType = res.headers.get('content-type')?.split(';')[0] ?? candidate.mime;
		return {
			dataUri: `data:${contentType};base64,${buffer.toString('base64')}`,
			animated: contentType === 'image/gif' || emoji.animated
		};
	}
	return null;
}

async function uploadApplicationEmoji(
	clientId: string,
	token: string,
	name: string,
	imageDataUri: string
): Promise<DiscordEmoji> {
	const res = await discordFetch(`${DISCORD_API_BASE}/applications/${clientId}/emojis`, token, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ name, image: imageDataUri })
	});
	if (!res.ok) {
		throw new Error(`Upload failed (${res.status}): ${await res.text()}`);
	}
	return (await res.json()) as DiscordEmoji;
}

function replaceEmojiIdsInFiles(
	files: string[],
	mapping: Record<string, string>,
	meta: EmojiMapFile['meta'],
	dryRun = false
): number {
	const entries = Object.entries(mapping).filter(([oldId, newId]) => oldId !== newId);
	if (entries.length === 0 && Object.keys(meta).length === 0) return 0;

	let updatedFiles = 0;

	for (const filePath of files) {
		const original = readFileSync(filePath, 'utf8');
		let updated = original;

		// Replace full <a?:name:oldId> tokens first so renamed/sanitized names stay in sync.
		updated = updated.replace(FULL_EMOJI_REGEX, (fullMatch, animFlag: string, oldName: string, oldId: string) => {
			const newId = mapping[oldId] ?? oldId;
			const info = meta[oldId];
			if (!mapping[oldId] && !info) return fullMatch;
			const finalName = info?.name ?? oldName;
			return `<${animFlag}:${finalName}:${newId}>`;
		});

		// Replace ReactEmoji-style 'name:oldId' tokens so names stay in sync too.
		updated = updated.replace(REACT_EMOJI_REGEX, (fullMatch, oldName: string, oldId: string) => {
			const quote = fullMatch[0];
			const newId = mapping[oldId] ?? oldId;
			const info = meta[oldId];
			if (!mapping[oldId] && !info) return fullMatch;
			const finalName = info?.name ?? oldName;
			return `${quote}${finalName}:${newId}${quote}`;
		});

		// Replace remaining bare references (EmojiId, button emoji IDs).
		for (const [oldId, newId] of entries) {
			const idRegex = new RegExp(`(?<!\\d)${oldId}(?!\\d)`, 'g');
			updated = updated.replace(idRegex, newId);
		}

		if (updated !== original) {
			if (!dryRun) {
				writeFileSync(filePath, updated, 'utf8');
			}
			updatedFiles++;
		}
	}

	return updatedFiles;
}

async function main() {
	const { dryRun, noReplace, replaceOnly, skipApi, checkCdn, mapPath, delayMs } = parseArgs(process.argv.slice(2));
	const rootDir = process.cwd();
	const files = collectSourceFiles(rootDir);
	const scanned = scanEmojis(rootDir, files);

	console.log(`Scanned ${files.length} source files and found ${scanned.size} unique emoji IDs.`);

	const mapFile = loadExistingMap(mapPath);
	const clientId = process.env.CLIENT_ID;
	const botToken = process.env.BOT_TOKEN;

	let appEmojis: DiscordEmoji[] = [];
	if (!skipApi) {
		if (!clientId || !botToken) {
			throw new Error(
				'CLIENT_ID and BOT_TOKEN are required (run with --env-file=.env, or use --skip-api with --dry-run/--replace-only).'
			);
		}
		appEmojis = await fetchApplicationEmojis(clientId, botToken);
		console.log(`Found ${appEmojis.length} existing Application Emojis on bot ${clientId}.`);
	}

	const appById = new Map(appEmojis.map(e => [e.id, e]));
	const appByName = new Map(appEmojis.map(e => [e.name.toLowerCase(), e]));
	const usedNamesLower = new Set(appEmojis.map(e => e.name.toLowerCase()));

	const alreadyOwned: ScannedEmoji[] = [];
	const matchedByName: { emoji: ScannedEmoji; existing: DiscordEmoji }[] = [];
	const toUpload: ScannedEmoji[] = [];

	for (const emoji of scanned.values()) {
		if (appById.has(emoji.id)) {
			const existing = appById.get(emoji.id)!;
			mapFile.meta[emoji.id] = {
				name: existing.name,
				newId: existing.id,
				animated: Boolean(existing.animated)
			};
			alreadyOwned.push(emoji);
			continue;
		}
		const prevMappedId = mapFile.map[emoji.id];
		if (prevMappedId && appById.has(prevMappedId)) {
			const existing = appById.get(prevMappedId)!;
			mapFile.meta[emoji.id] = {
				name: existing.name,
				newId: existing.id,
				animated: Boolean(existing.animated)
			};
			matchedByName.push({ emoji, existing });
			continue;
		}
		const sameName = appByName.get(sanitizeEmojiName(emoji.name).toLowerCase());
		if (sameName) {
			matchedByName.push({ emoji, existing: sameName });
			mapFile.map[emoji.id] = sameName.id;
			mapFile.meta[emoji.id] = {
				name: sameName.name,
				newId: sameName.id,
				animated: Boolean(sameName.animated)
			};
			continue;
		}
		toUpload.push(emoji);
	}

	// Refresh names for any other entries already in emoji-map.json if Discord API data was loaded.
	if (!skipApi) {
		for (const [oldId, mappedNewId] of Object.entries(mapFile.map)) {
			const existing = appById.get(mappedNewId);
			if (existing) {
				mapFile.meta[oldId] = {
					name: existing.name,
					newId: existing.id,
					animated: Boolean(existing.animated)
				};
			}
		}
	}

	console.log(
		`Summary: ${alreadyOwned.length} already use bot emoji IDs, ${matchedByName.length} matched existing bot emojis by name/map, ${toUpload.length} missing.`
	);

	if (replaceOnly) {
		const updatedFiles = replaceEmojiIdsInFiles(files, mapFile.map, mapFile.meta, dryRun);
		if (dryRun) {
			console.log(`Dry run: would update ${updatedFiles} source file(s). No files modified.`);
		} else {
			saveMap(mapPath, mapFile);
			console.log(`Updated ${updatedFiles} source file(s) using ${mapPath}.`);
			console.log('Remember to run: pnpm --filter @oldschoolgg/toolkit build');
		}
		return;
	}

	if (dryRun) {
		if (matchedByName.length > 0) {
			console.log('\nWould reuse existing Application Emojis (name/map match):');
			for (const { emoji, existing } of matchedByName) {
				console.log(`  ${emoji.name} (${emoji.id}) -> ${existing.name} (${existing.id})`);
			}
		}

		if (toUpload.length > 0) {
			console.log(`\nWould upload ${toUpload.length} emojis:`);
			const unavailable: ScannedEmoji[] = [];
			for (const emoji of toUpload) {
				if (checkCdn) {
					const foundUrl = await checkCdnAvailability(emoji);
					if (!foundUrl) {
						unavailable.push(emoji);
						console.log(`  [404] ${emoji.name} (${emoji.id})`);
					} else {
						console.log(`  [OK]  ${emoji.name} (${emoji.id})`);
					}
				} else {
					console.log(`  - ${emoji.name} (${emoji.id})${emoji.animated ? ' [animated]' : ''}`);
				}
			}
			if (checkCdn && unavailable.length > 0) {
				console.log(`\n${unavailable.length} emoji(s) were not found on Discord CDN.`);
			}
		}
		console.log('\nDry run complete. No emojis uploaded and no files modified.');
		return;
	}

	const failures: { emoji: ScannedEmoji; reason: string }[] = [];
	let uploadedCount = 0;

	for (const emoji of toUpload) {
		try {
			const downloaded = await downloadEmojiAsDataUri(emoji);
			if (!downloaded) {
				failures.push({ emoji, reason: 'Not found on Discord CDN (404)' });
				console.warn(`  [SKIP] ${emoji.name} (${emoji.id}): not found on CDN`);
				continue;
			}

			const uploadName = allocateUniqueName(emoji.name, usedNamesLower);
			const created = await uploadApplicationEmoji(clientId!, botToken!, uploadName, downloaded.dataUri);
			mapFile.map[emoji.id] = created.id;
			mapFile.meta[emoji.id] = {
				name: created.name,
				newId: created.id,
				animated: Boolean(created.animated ?? downloaded.animated)
			};
			uploadedCount++;
			console.log(`  [OK]   ${emoji.name} (${emoji.id}) -> ${created.name} (${created.id})`);

			// Save progress after every upload so interrupted runs can resume safely.
			saveMap(mapPath, mapFile);

			if (delayMs > 0) {
				await sleep(delayMs);
			}
		} catch (err) {
			const reason = err instanceof Error ? err.message : String(err);
			failures.push({ emoji, reason });
			console.warn(`  [FAIL] ${emoji.name} (${emoji.id}): ${reason}`);
		}
	}

	saveMap(mapPath, mapFile);
	console.log(`\nUploaded ${uploadedCount} emoji(s). Mapping saved to ${mapPath}.`);

	if (!noReplace) {
		const updatedFiles = replaceEmojiIdsInFiles(files, mapFile.map, mapFile.meta);
		console.log(`Updated ${updatedFiles} source file(s).`);
		console.log('Remember to run: pnpm --filter @oldschoolgg/toolkit build');
	}

	if (failures.length > 0) {
		console.log(`\n${failures.length} emoji(s) could not be migrated automatically:`);
		for (const { emoji, reason } of failures) {
			console.log(`  - ${emoji.name} (${emoji.id}): ${reason}`);
		}
		process.exitCode = 1;
	}
}

main().catch(err => {
	console.error(err);
	process.exitCode = 1;
});
