// Drop table updated: 22.12.2026
import LootTable from '@/structures/LootTable.js';
import { SimpleMonster } from '@/structures/Monster.js';

export const WallBeastTable: LootTable = new LootTable({ limit: 128 })
	/* Runes */
	.add('Air rune', 3, 3)
	.add('Cosmic rune', 2, 3)
	.add('Chaos rune', 3, 2)
	.add('Chaos rune', 7, 1)

	/* Weapons and armour */
	.add('Bronze med helm', 1, 2)
	.add('Bronze full helm', 1, 2)
	.add('Iron med helm', 1, 8)
	.add('Steel med helm', 1, 7)
	.add('Steel full helm', 1, 4)
	.add('Mithril med helm', 1, 1)
	.add('Mithril full helm', 1, 1)
	.add('Adamant med helm', 1, 1)
	.oneIn(512, 'Mystic hat (light)')

	/* Herbs */
	.add('Grimy guam leaf', 1, 32)

	/* Other */
	.add('Coins', 15, 10)
	.add('Tinderbox', 1, 21)
	.add('Lantern lens', 1, 12)
	.add('Unlit torch', 1, 9)
	.add('Bullseye lantern (unf)', 1, 5)
	.add('Eye of newt', 1, 1);

export const WallBeast: SimpleMonster = new SimpleMonster({
	id: 476,
	name: 'Wall beast',
	table: WallBeastTable,
	aliases: ['wall beast', 'wallbeast']
});
