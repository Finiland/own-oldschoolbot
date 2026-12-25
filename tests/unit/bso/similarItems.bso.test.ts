import { dyedItems } from '@/lib/bso/dyedItems.js';

import { itemID } from 'oldschooljs';
import { expect, test } from 'vitest';

import { getSimilarItems } from '@/lib/data/similarItems.js';
import { Gear } from '@/lib/structures/Gear.js';

test('comp cape similar items', () => {
	const gear = new Gear();
	gear.equip('Completionist cape');
	expect(gear.hasEquipped("Combatant's cape")).toEqual(true);
	expect(gear.hasEquipped('Support cape')).toEqual(true);

	const gear2 = new Gear();
	gear2.equip('Completionist cape (t)');

	expect(gear2.hasEquipped("Combatant's cape")).toEqual(true);
	expect(gear2.hasEquipped('Support cape')).toEqual(true);
});

test('inverted master capes', () => {
	const gear = new Gear();
	gear.equip('Divination master cape (inverted)');
	expect(gear.hasEquipped('Divination master cape')).toEqual(true);
});

test('Patricia matches Lydia as a one-way similar pet', () => {
	expect(getSimilarItems(itemID('Patricia'))).toContain(itemID('Lydia'));
	expect(getSimilarItems(itemID('Lydia'))).not.toContain(itemID('Patricia'));
});

test('Dwarven warhammer cosmetics count as Dwarven warhammer', () => {
	const dwarvenWarhammer = dyedItems.find(i => i.baseItem.id === itemID('Dwarven warhammer'));
	expect(dwarvenWarhammer).toBeDefined();
	expect(getSimilarItems(itemID('Dwarven warhammer'))).toEqual(
		expect.arrayContaining(dwarvenWarhammer!.dyedVersions.map(i => i.item.id))
	);
});

test('slayer protection items match all slayer helmet variants including dyed and imbued', () => {
	const protections = ['Nose peg', 'Earmuffs', 'Spiny helmet', 'Facemask', 'Reinforced goggles'];
	const helms = [
		'Slayer helmet',
		'Slayer helmet (i)',
		'Infernal slayer helmet',
		'Infernal slayer helmet(i)',
		'Infernal slayer helmet(i) (ice)',
		'Infernal slayer helmet(i) (xmas)',
		'Hooded slayer helmet',
		'Hooded slayer helmet (i)',
		'Oathplate slayer helmet',
		'Oathplate slayer helmet (i)',
		'Radiant slayer helmet',
		'Radiant slayer helmet (i)'
	];

	for (const protection of protections) {
		const similar = getSimilarItems(itemID(protection));
		expect(new Set(similar).size).toBe(similar.length);
		for (const helm of helms) {
			expect(new Gear({ head: helm }).hasEquipped(protection)).toBe(true);
		}
		expect(new Gear({ head: protection }).hasEquipped('Slayer helmet')).toBe(false);
		expect(new Gear({ head: protection }).hasEquipped('Black mask')).toBe(false);
	}

	expect(getSimilarItems(itemID('Slayer helmet (i)'))).toEqual(
		expect.arrayContaining([itemID('Infernal slayer helmet(i) (ice)'), itemID('Infernal slayer helmet(i) (xmas)')])
	);
	expect(getSimilarItems(itemID('Black mask'))).toEqual(
		expect.arrayContaining([itemID('Infernal slayer helmet(i) (ice)'), itemID('Infernal slayer helmet(i) (xmas)')])
	);
});
