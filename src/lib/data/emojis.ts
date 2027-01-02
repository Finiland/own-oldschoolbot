import { globalConfig } from '@/lib/constants.js';

export const skillEmoji = {
	runecraft: '<:runecraft:1587870916157640704>',
	firemaking: '<:firemaking:1587870913657831675>',
	thieving: '<:thieving:1587870911212560476>',
	mining: '<:mining:1587870909560131654>',
	ranged: '<:ranged:1587872266006307038>',
	construction: '<:construction:1587870907521835069>',
	smithing: '<:smithing:1587870905286131852>',
	herblore: '<:herblore:1587870903268802610>',
	attack: '<:attack:1587870901213466684>',
	strength: '<:strength:1587870898914992249>',
	defence: '<:defence:1587870896906043412>',
	fishing: '<:fishing:1587870894703906958>',
	hitpoints: '<:hitpoints:1587870892367683735>',
	total: '<:xp:1587870890149019778>',
	overall: '<:xp:1587870890149019778>',
	magic: '<:magic:1587870887997087805>',
	crafting: '<:crafting:1587870885224915240>',
	agility: '<:agility:1587870882531909702>',
	fletching: '<:fletching:1587870878644052029>',
	cooking: '<:cooking:1587870876781781053>',
	farming: '<:farming:1587870874894209265>',
	slayer: '<:slayer:1587870872603988090>',
	prayer: '<:prayer:1587870864320368681>',
	woodcutting: '<:woodcutting:1587870862789312642>',
	hunter: '<:hunter:1587870860801478706>',
	cml: '<:CrystalMathLabs:1588163781039755295>',
	clock: '<:ehpclock:1588163784500056175>',
	combat: '<:combat:1587870858964238416>',
	dungeoneering: '<:dungeoneering:1587870856720154664>',
	invention: '<:invention:1587870854551961762>',
	divination: '<:divination:1587870852681171046>'
};

export const EmojiId = {
	ClueScroll: '1587870850894528615',
	Farming: '1587870874894209265',
	Casket: '1588163798169030829',
	Seedpack: '1588163811075166251',
	Slayer: '1587870872603988090',
	MoneyBag: '1588163814036086835',
	BirdsNest: '1588163817316159548',
	Leagues: '1588163820961136850',
	Gear: '1588163824182104169',
	Minion: '1587870845995458642',
	MysteryBox: '1588163827747258378',
	Bank: '1588163830909898792',
	ItemContract: '1588163686336565368',
	HugeXPLamp: '1588163689490423919',
	Fishing: '1587870894703906958'
};

export const ReactEmoji = globalConfig.isProduction
	? {
			Happy: 'RSHappy:1588163804523401246',
			Sad: 'RSSad:1588163807975579739',
			Gift: '🎁'
		}
	: {
			Happy: '😃',
			Sad: '😞',
			Gift: '🎁'
		};

export const miscEmojis = {
	barrowsChests: '<:Dharoks_helm:1588163761783578816>',
	hespori: '<:Bottomless_compost_bucket:1588163787872014536>',
	bryophyta: '<:Bryophytas_essence:1588163791252627466>',
	crazyArchaeologist: '<:Fedora:1588163794788683818>',
	derangedArchaeologist: '<:Fedora:1588163794788683818>',
	mimic: '<:Casket:1588163798169030829>',
	obor: '<:Hill_giant_club:1588163800841068713>'
} as const;
