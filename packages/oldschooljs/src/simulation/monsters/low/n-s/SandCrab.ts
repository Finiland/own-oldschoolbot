import { GemTable } from '@/simulation/subtables/RareDropTable.js';
import LootTable from '@/structures/LootTable.js';
import { SimpleMonster } from '@/structures/Monster.js';

const SandCrabTable = new LootTable({ limit: 128 })
	// Tertiary
	.tertiary(128, 'Clue scroll (easy)')

	// Weapons and armour
	.add('Bronze pickaxe', 1, 6)
	.add('Iron pickaxe', 1, 5)

	// Coins
	.add('Coins', 4, 29)
	.add('Coins', 36, 8)
	.add('Coins', 8, 6)

	// Seaweed
	.add('Seaweed', 1, 4)
	.add('Seaweed', 2, 4)
	.add('Seaweed', 5, 2)
	.add('Edible seaweed', 2, 2)

	// Ore
	.add('Tin ore', 3, 4)
	.add('Iron ore', 1, 2)
	.add('Coal', 2, 2)
	.add('Copper ore', 3, 2)

	// Oyster
	.add('Oyster', 2, 12)
	.add('Oyster', 1, 9)
	.add('Empty oyster', 1, 3)
	.add('Empty oyster', 3, 1)
	.add('Oyster pearl', 1, 1)

	// Other
	.add('Bucket of sand', 1, 6)
	.add('Opal bolt tips', 5, 2)
	.add('Fishing bait', 10, 2)
	.add('Spinach roll', 1, 1)
	.add('Casket', 1, 1)

	// Rare Drop Table
	.add(GemTable, 1, 1);

export const SandCrab: SimpleMonster = new SimpleMonster({
	id: 5935,
	name: 'Sand Crab',
	table: SandCrabTable,
	aliases: ['sandcrab', 'sand crab']
});
