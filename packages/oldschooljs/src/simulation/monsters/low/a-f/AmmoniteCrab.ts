import { RareDropTable } from '@/simulation/subtables/RareDropTable.js';
import LootTable from '@/structures/LootTable.js';
import { SimpleMonster } from '@/structures/Monster.js';

const AmmoniteCrabTable: LootTable = new LootTable({ limit: 128 })
	/* Weapons */
	.add('Iron pickaxe', 1, 5)

	/* Fossilised currency */
	.add('Numulite', 4, 29)
	.add('Numulite', 2, 8)
	.add('Numulite', 8, 6)

	/* Materials */
	.add('Volcanic ash', 1, 6)
	.add('Tin ore', 3, 4)
	.add('Iron ore', 1, 2)
	.add('Opal bolt tips', 5, 2)
	.add('Coal', 2, 2)
	.add('Copper ore', 3, 2)

	/* Oysters and Seaweed */
	.add('Oyster', 2, 12)
	.add('Oyster', 1, 9)
	.add('Seaweed', [1, 2], 8)
	.add('Empty oyster', 1, 3)
	.add('Seaweed', 5, 2)
	.add('Edible Seaweed', 2, 2)
	.add('Oyster pearl', 1, 1)
	.add('Oyster pearl', 3, 1)

	/* Other */
	.add('Fishing bait', 10, 2)
	.add('Calcite', 1, 1)
	.add('Pyrophosphite', 1, 1)
	.add('Seaweed spore', 2, 1)
	.add('Casket', 1, 1)

	/* Gem drop table */
	.add(RareDropTable, 1, 4)

	/* Tertiary */
	// Drop chance values are from OSRS Wiki
	// Let see if not having a whole number is a bad idea. Let's change
	// them to whole numbers if it is not a good idea
	.tertiary(6.481, 'Numulite', [5, 14])
	.tertiary(116.7, 'Unidentified small fossil')
	.tertiary(128, 'Clue scroll (easy)')
	.tertiary(233.3, 'Unidentified medium fossil')
	.tertiary(291.7, 'Unidentified large fossil')
	.tertiary(1167, 'Unidentified rare fossil');

export const AmmoniteCrab: SimpleMonster = new SimpleMonster({
	id: 7799,
	name: 'Ammonite Crab',
	table: AmmoniteCrabTable,
	aliases: ['ammonite crab', 'ammonitecrab']
});
