This file might have errors, just writing down so I remember later

# When adding a new monster

Add the monster to "/oldschoolbot/packages/oldschooljs/src/simulation/monsters/CHECK THIS/"
For example: "/oldschoolbot/packages/oldschooljs/src/simulation/monsters/low/n-s/SandCrab.ts"

Add the monster just created to index.ts of its path. For example if "low" monster was created,
add the monster to `/oldschoolbot/packages/oldschooljs/src/simulation/monsters/low/index.ts`
by importing for example the SandCrab.ts and adding it to the bottom

Add the id of the monster to `EMonster.ts`. For example: SAND_CRAB = 5935,

Add the monster to `monsters.json` to BSO, `killable-monsters.json` to BSO. 

Add the monster data to `monsters_data.json`

Now we have to build the oldschooljs package. Run this command `pnpm --filter oldschooljs build`

Some images might require to have the image in `icon_cache` folder. Easiest is to search the item id in item_data.json file. For example I had to download id "409" (Empty oyster) picture and add it to `icon_cache` manually




# Updates from source (oldschoolgg/oldschoolbot)

Haven't tested this yet, so not 100% if it works. But if I am not mistaken it should work

Change the remote to `oldschoolgg/oldschoolbot` by running this command `git remote add upstream https://github.com/oldschoolgg/oldschoolbot.git` when downloading updates