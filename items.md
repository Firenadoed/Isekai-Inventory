# Portal Twilight item art tracker

**456 unique sprites** for 458 items. **0 changed**, 0 kept, **456 left to approve** (0.0% complete).

Start with the [first eight](#first-eight) in [theme.md](theme.md#first-redraw-pass). Compare them together at 32 px before using them as references for other batches. Each sprite appears once; names separated by a slash share the same PNG. Click a sprite ID to inspect its art.

| Batch | Total | Pending | Queued | Drawing | Review | Changed | Kept |
|---|---:|---:|---:|---:|---:|---:|---:|
| [First eight](#first-eight) | 8 | 0 | 8 | 0 | 0 | 0 | 0 |
| [Transparency fixes](#transparency-fixes) | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| [Weapons](#weapons) | 121 | 121 | 0 | 0 | 0 | 0 | 0 |
| [Bags](#bags) | 25 | 25 | 0 | 0 | 0 | 0 | 0 |
| [Pets](#pets) | 54 | 54 | 0 | 0 | 0 | 0 | 0 |
| [Gems](#gems) | 35 | 35 | 0 | 0 | 0 | 0 | 0 |
| [Food](#food) | 20 | 20 | 0 | 0 | 0 | 0 | 0 |
| [Chess](#chess) | 11 | 11 | 0 | 0 | 0 | 0 | 0 |
| [Cards](#cards) | 7 | 7 | 0 | 0 | 0 | 0 | 0 |
| [Defence](#defence) | 43 | 43 | 0 | 0 | 0 | 0 | 0 |
| [Consumables](#consumables) | 17 | 17 | 0 | 0 | 0 | 0 | 0 |
| [Tools](#tools) | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| [Magic](#magic) | 40 | 40 | 0 | 0 | 0 | 0 | 0 |
| [Other support](#other-support) | 70 | 70 | 0 | 0 | 0 | 0 | 0 |
| **Total** | 456 | 448 | 8 | 0 | 0 | 0 | 0 |

## Updating progress

1. Edit **Status** and **Notes** in the sprite rows. Move `Pending` → `Queued` → `Drawing` → `Review` as work starts and a replacement lands.
2. Check the [style and export checklist](theme.md#ready-to-ship) against neighbouring sprites. Use `Changed` for an approved replacement or `Kept` for an approved original. Return failed reviews to `Drawing` with a specific note.
3. Run `node --experimental-strip-types tools/item-tracker.mjs` from the project root to refresh counts and add new sprites. Save the tracker alongside each art batch.

## First eight

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`hero-longsword`](public/assets/items/hero-longsword.png) | Caliburn | Queued |  |
| [`flail`](public/assets/items/flail.png) | Himejima's Spiked Flail | Queued |  |
| [`heroic-potion`](public/assets/items/heroic-potion.png) | Phoenixfire Elixir | Queued |  |
| [`boiling-pot`](public/assets/items/boiling-pot.png) | Boiling Pot | Queued |  |
| [`white-king`](public/assets/items/white-king.png) | White King | Queued |  |
| [`reverse`](public/assets/items/reverse.png) | Reverse! | Queued |  |
| [`darksaber`](public/assets/items/darksaber.png) | Elucidator | Queued |  |
| [`blood-harvester`](public/assets/items/blood-harvester.png) | Reaper's Death Scythe | Queued |  |

## Transparency fixes

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`box-of-cogs`](public/assets/items/box-of-cogs.png) | Box of Cogs | Pending | Check opaque edges |
| [`box-of-riches`](public/assets/items/box-of-riches.png) | Box of Riches | Pending | Check opaque edges |
| [`present`](public/assets/items/present.png) | Present | Pending | Check opaque edges |
| [`relic-case`](public/assets/items/relic-case.png) | Relic Case | Pending | Check opaque edges |

## Weapons

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`obsidian-dragon`](public/assets/items/obsidian-dragon.png) | Acnologia | Pending |  |
| [`squirrel-archer`](public/assets/items/squirrel-archer.png) | Acorn Marksman | Pending |  |
| [`bow`](public/assets/items/bow.png) | Agni Gandiva | Pending |  |
| [`armored-courage-puppy`](public/assets/items/armored-courage-puppy.png) | Akamaru | Pending |  |
| [`belladonna-s-shade`](public/assets/items/belladonna-s-shade.png) | Ashisogi Jizo | Pending |  |
| [`dragon-knight`](public/assets/items/dragon-knight.png) | Balmung | Pending |  |
| [`lightsaber`](public/assets/items/lightsaber.png) | Beam Saber | Pending |  |
| [`thorn-whip`](public/assets/items/thorn-whip.png) | Briarlash Whip | Pending |  |
| [`molten-greatsword`](public/assets/items/molten-greatsword.png) | Caladbolg II | Pending |  |
| [`blowgun`](public/assets/items/blowgun.png) | Cherrywood Fukiya | Pending |  |
| [`critwood-staff`](public/assets/items/critwood-staff.png) | Critwood Heartstaff | Pending |  |
| [`jynx-staff`](public/assets/items/jynx-staff.png) | Cutie Moon Rod | Pending |  |
| [`automanaton`](public/assets/items/automanaton.png) | Doraemon | Pending |  |
| [`axe`](public/assets/items/axe.png) | Dragonslayer | Pending |  |
| [`hero-sword`](public/assets/items/hero-sword.png) | Durandal | Pending |  |
| [`eggscalibur`](public/assets/items/eggscalibur.png) | Eggscalibur | Pending |  |
| [`courage-puppy`](public/assets/items/courage-puppy.png) | Ein | Pending |  |
| [`torch`](public/assets/items/torch.png) | Ember Torch | Pending |  |
| [`burning-blade`](public/assets/items/burning-blade.png) | Engetsu | Pending |  |
| [`greatsword`](public/assets/items/greatsword.png) | Excalibur | Pending |  |
| [`forest-dragon`](public/assets/items/forest-dragon.png) | Falchion | Pending |  |
| [`halberd`](public/assets/items/halberd.png) | Fangtian Huaji | Pending |  |
| [`magic-torch`](public/assets/items/magic-torch.png) | Firebrand Torch | Pending |  |
| [`throwing-knife`](public/assets/items/throwing-knife.png) | Flying Raijin Kunai | Pending |  |
| [`fortuna-s-hope`](public/assets/items/fortuna-s-hope.png) | Fortuna's Hope | Pending |  |
| [`wand`](public/assets/items/wand.png) | Fūin no Tsue | Pending |  |
| [`spear`](public/assets/items/spear.png) | Gae Bolg | Pending |  |
| [`molten-spear`](public/assets/items/molten-spear.png) | Gae Buidhe | Pending |  |
| [`blazing-spear`](public/assets/items/blazing-spear.png) | Gae Dearg | Pending |  |
| [`stone-golem`](public/assets/items/stone-golem.png) | Ganseki Colossus | Pending |  |
| [`claws-of-attack`](public/assets/items/claws-of-attack.png) | Goraishi | Pending |  |
| [`impractically-large-bloodthorne`](public/assets/items/impractically-large-bloodthorne.png) | Gram | Pending |  |
| [`sapphire-whelp`](public/assets/items/sapphire-whelp.png) | Grandeeney | Pending |  |
| [`shovel`](public/assets/items/shovel.png) | Gravedigger's Shovel | Pending |  |
| [`very-long-spear`](public/assets/items/very-long-spear.png) | Gungnir | Pending |  |
| [`ruby-chonk`](public/assets/items/ruby-chonk.png) | Happy | Pending |  |
| [`mace`](public/assets/items/mace.png) | Hassaikai | Pending |  |
| [`bloodthorne`](public/assets/items/bloodthorne.png) | Heilig Pfeil | Pending |  |
| [`boomerang`](public/assets/items/boomerang.png) | Hiraikotsu | Pending |  |
| [`javelin`](public/assets/items/javelin.png) | Hrunting | Pending |  |
| [`snow-stick`](public/assets/items/snow-stick.png) | Hyorinmaru | Pending |  |
| [`ruby-whelp`](public/assets/items/ruby-whelp.png) | Igneel | Pending |  |
| [`molten-dagger`](public/assets/items/molten-dagger.png) | Inverted Spear of Heaven | Pending |  |
| [`forging-hammer`](public/assets/items/forging-hammer.png) | Iron Hammer | Pending |  |
| [`pumpkin`](public/assets/items/pumpkin.png) | Jack-o'-Lantern | Pending |  |
| [`chain-whip`](public/assets/items/chain-whip.png) | Jakotsuto | Pending |  |
| [`brass-knuckles`](public/assets/items/brass-knuckles.png) | Jarngreipr | Pending |  |
| [`war-pick`](public/assets/items/war-pick.png) | Kabutowari | Pending |  |
| [`thunder-drake`](public/assets/items/thunder-drake.png) | Kaminari Ryu | Pending |  |
| [`crossblades`](public/assets/items/crossblades.png) | Kanshou and Bakuya | Pending |  |
| [`war-scythe`](public/assets/items/war-scythe.png) | Kazeshini | Pending |  |
| [`daggerang`](public/assets/items/daggerang.png) | Kiba | Pending |  |
| [`scimitar`](public/assets/items/scimitar.png) | Kikoku | Pending |  |
| [`hungry-blade`](public/assets/items/hungry-blade.png) | Kubikiribocho | Pending |  |
| [`bloody-dagger`](public/assets/items/bloody-dagger.png) | Kurikara | Pending |  |
| [`null-blade`](public/assets/items/null-blade.png) | Kyoka Suigetsu | Pending |  |
| [`fancy-fencing-rapier`](public/assets/items/fancy-fencing-rapier.png) | Lambent Light | Pending |  |
| [`holy-spear`](public/assets/items/holy-spear.png) | Lance of Longinus | Pending |  |
| [`stone`](public/assets/items/stone.png) | Lonely Boulder | Pending |  |
| [`flame-whip`](public/assets/items/flame-whip.png) | Magic Whip | Pending |  |
| [`cupdrake`](public/assets/items/cupdrake.png) | Meringue Wyrm | Pending |  |
| [`panzer-dragon`](public/assets/items/panzer-dragon.png) | Metalicana | Pending |  |
| [`water-elemental`](public/assets/items/water-elemental.png) | Mizuchi | Pending |  |
| [`club`](public/assets/items/club.png) | Mjolnir | Pending |  |
| [`pandamonium`](public/assets/items/pandamonium.png) | Monokuma | Pending |  |
| [`cupcake-staff`](public/assets/items/cupcake-staff.png) | Moon Stick | Pending |  |
| [`pan`](public/assets/items/pan.png) | Moonlit Frying Pan | Pending |  |
| [`kusanagi`](public/assets/items/kusanagi.png) | Muramasa | Pending |  |
| [`poison-dagger`](public/assets/items/poison-dagger.png) | Murasame | Pending |  |
| [`chainsaw`](public/assets/items/chainsaw.png) | Mystletainn | Pending |  |
| [`cursed-dagger`](public/assets/items/cursed-dagger.png) | Nidai Kitetsu | Pending |  |
| [`staff-of-fire`](public/assets/items/staff-of-fire.png) | Nintojo | Pending |  |
| [`artifact-stone-heat`](public/assets/items/artifact-stone-heat.png) | Philosopher's Stone | Pending |  |
| [`enraged-phoenix`](public/assets/items/enraged-phoenix.png) | Phoenix Feather | Pending |  |
| [`staff-of-unhealing`](public/assets/items/staff-of-unhealing.png) | Playful Cloud | Pending |  |
| [`pop`](public/assets/items/pop.png) | Pop | Pending |  |
| [`burning-torch`](public/assets/items/burning-torch.png) | Pyrebrand Torch | Pending |  |
| [`dagger`](public/assets/items/dagger.png) | Rule Breaker | Pending |  |
| [`staff`](public/assets/items/staff.png) | Ruyi Jingu Bang | Pending |  |
| [`shell-totem`](public/assets/items/shell-totem.png) | Ryugonai Shell Totem | Pending |  |
| [`archstaff`](public/assets/items/archstaff.png) | Ryūjin Jakka | Pending |  |
| [`longbow`](public/assets/items/longbow.png) | Sacred Longbow of Mount Azusa | Pending |  |
| [`fortuna-s-grace`](public/assets/items/fortuna-s-grace.png) | Sagittarius Golden Bow | Pending |  |
| [`shortbow`](public/assets/items/shortbow.png) | Saigu-Yumi | Pending |  |
| [`crossbow`](public/assets/items/crossbow.png) | Saint's Arbalest | Pending |  |
| [`manathirst`](public/assets/items/manathirst.png) | Samehada | Pending |  |
| [`akuma-oni-cleaver`](public/assets/items/akuma-oni-cleaver.png) | Sandai Kitetsu | Pending |  |
| [`scissorswords`](public/assets/items/scissorswords.png) | Scissor Blade | Pending |  |
| [`searing-pan`](public/assets/items/searing-pan.png) | Searing Pan | Pending |  |
| [`prismatic-sword`](public/assets/items/prismatic-sword.png) | Senbonzakura | Pending |  |
| [`ripsaw-blade`](public/assets/items/ripsaw-blade.png) | Serrated Nichirin Blades | Pending |  |
| [`spiked-staff`](public/assets/items/spiked-staff.png) | Shakujo | Pending |  |
| [`dancing-dragon`](public/assets/items/dancing-dragon.png) | Shenron | Pending |  |
| [`stuff-throwinator`](public/assets/items/stuff-throwinator.png) | Shibuki | Pending |  |
| [`artifact-stone-cold`](public/assets/items/artifact-stone-cold.png) | Shikon Jewel | Pending |  |
| [`poison-spear`](public/assets/items/poison-spear.png) | Shinso | Pending |  |
| [`amethyst-whelp`](public/assets/items/amethyst-whelp.png) | Skiadrum | Pending |  |
| [`sling`](public/assets/items/sling.png) | Sling of David | Pending |  |
| [`frostbite`](public/assets/items/frostbite.png) | Sode no Shirayuki | Pending |  |
| [`artifact-stone-death`](public/assets/items/artifact-stone-death.png) | Soul Gem | Pending |  |
| [`death-scythe`](public/assets/items/death-scythe.png) | Soul Scythe | Pending |  |
| [`phoenix`](public/assets/items/phoenix.png) | Suzaku | Pending |  |
| [`belladonna-s-whisper`](public/assets/items/belladonna-s-whisper.png) | Suzumushi | Pending |  |
| [`spectral-dagger`](public/assets/items/spectral-dagger.png) | Tensa Zangetsu | Pending |  |
| [`tusk-poker`](public/assets/items/tusk-poker.png) | Tenseiga | Pending |  |
| [`tusk-piercer`](public/assets/items/tusk-piercer.png) | Tessaiga | Pending |  |
| [`thor-s-hammer`](public/assets/items/thor-s-hammer.png) | Thor's Hammer | Pending |  |
| [`thornbloom`](public/assets/items/thornbloom.png) | Thornbloom Scepter | Pending |  |
| [`burning-sword`](public/assets/items/burning-sword.png) | Tobiume | Pending |  |
| [`wrench`](public/assets/items/wrench.png) | Torque Wrench | Pending |  |
| [`busted-blade`](public/assets/items/busted-blade.png) | Toyako Bokuto | Pending |  |
| [`serpent-staff`](public/assets/items/serpent-staff.png) | Uroboros Staff | Pending |  |
| [`lightning-staff`](public/assets/items/lightning-staff.png) | Vajra | Pending |  |
| [`sword`](public/assets/items/sword.png) | Wado Ichimonji | Pending |  |
| [`ice-dragon`](public/assets/items/ice-dragon.png) | Weisslogia | Pending |  |
| [`broom`](public/assets/items/broom.png) | Witch's Broom | Pending |  |
| [`double-axe`](public/assets/items/double-axe.png) | Yamabiko | Pending |  |
| [`villain-sword`](public/assets/items/villain-sword.png) | Yoru | Pending |  |
| [`falcon-blade`](public/assets/items/falcon-blade.png) | Yubashiri | Pending |  |
| [`impractically-large-greatsword`](public/assets/items/impractically-large-greatsword.png) | Zangetsu | Pending |  |
| [`emerald-whelp`](public/assets/items/emerald-whelp.png) | Zirconis | Pending |  |

## Bags

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`box-of-prosperity`](public/assets/items/box-of-prosperity.png) | Box of Prosperity | Pending |  |
| [`bag-of-giving`](public/assets/items/bag-of-giving.png) | Doraemon Pocket | Pending |  |
| [`duffle-bag`](public/assets/items/duffle-bag.png) | Duffle Bag | Pending |  |
| [`fanny-pack`](public/assets/items/fanny-pack.png) | Fanny Pack | Pending |  |
| [`fire-pit`](public/assets/items/fire-pit.png) | Fire Pit | Pending |  |
| [`holdall`](public/assets/items/holdall.png) | Holdall | Pending |  |
| [`leather-bag`](public/assets/items/leather-bag.png) | Leather Bag / Starter Backpack | Pending |  |
| [`offering-bowl`](public/assets/items/offering-bowl.png) | Offering Bowl | Pending |  |
| [`port-o-charger`](public/assets/items/port-o-charger.png) | Port-O-Charger | Pending |  |
| [`potion-belt`](public/assets/items/potion-belt.png) | Potion Belt | Pending |  |
| [`protective-purse`](public/assets/items/protective-purse.png) | Protective Purse | Pending |  |
| [`puzzlebag-of-endurance`](public/assets/items/puzzlebag-of-endurance.png) | Puzzlebag of Endurance | Pending |  |
| [`puzzlebag-of-energy`](public/assets/items/puzzlebag-of-energy.png) | Puzzlebag of Energy | Pending |  |
| [`puzzlebag-of-improvement`](public/assets/items/puzzlebag-of-improvement.png) | Puzzlebag of Improvement | Pending |  |
| [`puzzlebag-of-love`](public/assets/items/puzzlebag-of-love.png) | Puzzlebag of Love | Pending |  |
| [`puzzlebag-of-ruin`](public/assets/items/puzzlebag-of-ruin.png) | Puzzlebag of Ruin | Pending |  |
| [`puzzlebox`](public/assets/items/puzzlebox.png) | Puzzlebox | Pending |  |
| [`ranger-bag`](public/assets/items/ranger-bag.png) | Ranger Bag | Pending |  |
| [`sack-of-surprises`](public/assets/items/sack-of-surprises.png) | Sack of Surprises | Pending |  |
| [`scholar-bag`](public/assets/items/scholar-bag.png) | Scholar Bag | Pending |  |
| [`sewing-case`](public/assets/items/sewing-case.png) | Sewing Case | Pending |  |
| [`stamina-sack`](public/assets/items/stamina-sack.png) | Stamina Sack | Pending |  |
| [`storage-coffin`](public/assets/items/storage-coffin.png) | Storage Coffin | Pending |  |
| [`utility-pouch`](public/assets/items/utility-pouch.png) | Utility Pouch | Pending |  |
| [`vineweave-basket`](public/assets/items/vineweave-basket.png) | Vineweave Basket | Pending |  |

## Pets

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`amethyst-egg`](public/assets/items/amethyst-egg.png) | Amethyst Egg | Pending |  |
| [`armored-power-puppy`](public/assets/items/armored-power-puppy.png) | Armored Power Puppy | Pending |  |
| [`armored-wisdom-puppy`](public/assets/items/armored-wisdom-puppy.png) | Armored Wisdom Puppy | Pending |  |
| [`badger-spirit-companion`](public/assets/items/badger-spirit-companion.png) | Badger Spirit Companion | Pending |  |
| [`cat-spirit-companion`](public/assets/items/cat-spirit-companion.png) | Bakeneko Miko | Pending |  |
| [`blood-goobert`](public/assets/items/blood-goobert.png) | Blood Goobert | Pending |  |
| [`broccoli-goobert`](public/assets/items/broccoli-goobert.png) | Broccoli Goobert | Pending |  |
| [`carrot-goobert`](public/assets/items/carrot-goobert.png) | Carrot Goobert | Pending |  |
| [`cheese-goobert`](public/assets/items/cheese-goobert.png) | Cheese Goobert | Pending |  |
| [`chili-goobert`](public/assets/items/chili-goobert.png) | Chili Goobert | Pending |  |
| [`chtulhu`](public/assets/items/chtulhu.png) | Cthulhu | Pending |  |
| [`cubert`](public/assets/items/cubert.png) | Cubert | Pending |  |
| [`cupcake-goobert`](public/assets/items/cupcake-goobert.png) | Cupcake Goobert | Pending |  |
| [`emerald-egg`](public/assets/items/emerald-egg.png) | Emerald Egg | Pending |  |
| [`frog-prince`](public/assets/items/frog-prince.png) | Frog Prince | Pending |  |
| [`toad`](public/assets/items/toad.png) | Gamabunta | Pending |  |
| [`goobling`](public/assets/items/goobling.png) | Goobling | Pending |  |
| [`snake`](public/assets/items/snake.png) | Hebiko | Pending |  |
| [`hedgehog`](public/assets/items/hedgehog.png) | Hedgehog | Pending |  |
| [`hyper-hedgehog`](public/assets/items/hyper-hedgehog.png) | Hyper Hedgehog | Pending |  |
| [`jynx-torquilla`](public/assets/items/jynx-torquilla.png) | Jynx torquilla | Pending |  |
| [`turtle`](public/assets/items/turtle.png) | Kame-kichi | Pending |  |
| [`king-goobert`](public/assets/items/king-goobert.png) | King Slime | Pending |  |
| [`sloth`](public/assets/items/sloth.png) | Kuuya the Sloth | Pending |  |
| [`light-goobert`](public/assets/items/light-goobert.png) | Light Goobert | Pending |  |
| [`mecha-bat`](public/assets/items/mecha-bat.png) | Mecha Bat | Pending |  |
| [`mercury-elemental`](public/assets/items/mercury-elemental.png) | Mercury Elemental | Pending |  |
| [`crow`](public/assets/items/crow.png) | Midnight Karasu | Pending |  |
| [`owl-spirit-companion`](public/assets/items/owl-spirit-companion.png) | Mori no Fukuro | Pending |  |
| [`rat`](public/assets/items/rat.png) | Nezumi | Pending |  |
| [`paradise-birb`](public/assets/items/paradise-birb.png) | Paradise Birb | Pending |  |
| [`poison-goobert`](public/assets/items/poison-goobert.png) | Poison Goobert | Pending |  |
| [`power-puppy`](public/assets/items/power-puppy.png) | Power Puppy | Pending |  |
| [`rainbow-goobert-deathslushy-mansquisher`](public/assets/items/rainbow-goobert-deathslushy-mansquisher.png) | Rainbow Goobert Deathslushy Mansquisher | Pending |  |
| [`rainbow-goobert-epicglob-uberviscous`](public/assets/items/rainbow-goobert-epicglob-uberviscous.png) | Rainbow Goobert Epicglob Uberviscous | Pending |  |
| [`rainbow-goobert-fluffyloaf-prismacrust`](public/assets/items/rainbow-goobert-fluffyloaf-prismacrust.png) | Rainbow Goobert Fluffyloaf Prismacrust | Pending |  |
| [`rainbow-goobert-gigabrocolomega`](public/assets/items/rainbow-goobert-gigabrocolomega.png) | Rainbow Goobert Gigabrocolomega | Pending |  |
| [`rainbow-goobert-megasludge-alphapuddle`](public/assets/items/rainbow-goobert-megasludge-alphapuddle.png) | Rainbow Goobert Megasludge Alphapuddle | Pending |  |
| [`rainbow-goobert-omegaooze-primeslime`](public/assets/items/rainbow-goobert-omegaooze-primeslime.png) | Rainbow Goobert Omegaooze Primeslime | Pending |  |
| [`rainbow-goobert-omnicolor-sugargoo`](public/assets/items/rainbow-goobert-omnicolor-sugargoo.png) | Rainbow Goobert Omnicolor Sugargoo | Pending |  |
| [`rat-chef`](public/assets/items/rat-chef.png) | Rat Chef | Pending |  |
| [`goobert`](public/assets/items/goobert.png) | Rimuru Tempest | Pending |  |
| [`squirrel`](public/assets/items/squirrel.png) | Risuko / Li'l Chestnut | Pending |  |
| [`ruby-egg`](public/assets/items/ruby-egg.png) | Ruby Egg | Pending |  |
| [`sapphire-egg`](public/assets/items/sapphire-egg.png) | Sapphire Egg | Pending |  |
| [`shelly`](public/assets/items/shelly.png) | Shelly | Pending |  |
| [`shovel-b01-3000`](public/assets/items/shovel-b01-3000.png) | Shovel-B01 3000 | Pending |  |
| [`steel-goobert`](public/assets/items/steel-goobert.png) | Steel Goobert | Pending |  |
| [`toast-goobert`](public/assets/items/toast-goobert.png) | Toast Goobert | Pending |  |
| [`turbo-shelly`](public/assets/items/turbo-shelly.png) | Turbo-Shelly | Pending |  |
| [`unsettling-presence`](public/assets/items/unsettling-presence.png) | Unsettling Presence | Pending |  |
| [`wisdom-puppy`](public/assets/items/wisdom-puppy.png) | Wisdom Puppy | Pending |  |
| [`wolpertinger`](public/assets/items/wolpertinger.png) | Wolpertinger | Pending |  |
| [`snowmaster`](public/assets/items/snowmaster.png) | Yukihime Cub | Pending |  |

## Gems

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`ruby`](public/assets/items/ruby.png) | Akuma Ruby | Pending |  |
| [`amethyst`](public/assets/items/amethyst.png) | Amethyst | Pending |  |
| [`badger-rune`](public/assets/items/badger-rune.png) | Badger Rune | Pending |  |
| [`burning-coal`](public/assets/items/burning-coal.png) | Burning Coal | Pending |  |
| [`chipped-amethyst`](public/assets/items/chipped-amethyst.png) | Chipped Amethyst | Pending |  |
| [`chipped-emerald`](public/assets/items/chipped-emerald.png) | Chipped Emerald | Pending |  |
| [`chipped-ruby`](public/assets/items/chipped-ruby.png) | Chipped Ruby | Pending |  |
| [`chipped-sapphire`](public/assets/items/chipped-sapphire.png) | Chipped Sapphire | Pending |  |
| [`chipped-topaz`](public/assets/items/chipped-topaz.png) | Chipped Topaz | Pending |  |
| [`corrupted-crystal`](public/assets/items/corrupted-crystal.png) | Corrupted Crystal | Pending |  |
| [`elephant-rune`](public/assets/items/elephant-rune.png) | Elephant Rune | Pending |  |
| [`emerald`](public/assets/items/emerald.png) | Emerald | Pending |  |
| [`flawed-amethyst`](public/assets/items/flawed-amethyst.png) | Flawed Amethyst | Pending |  |
| [`flawed-emerald`](public/assets/items/flawed-emerald.png) | Flawed Emerald | Pending |  |
| [`flawed-ruby`](public/assets/items/flawed-ruby.png) | Flawed Ruby | Pending |  |
| [`flawed-sapphire`](public/assets/items/flawed-sapphire.png) | Flawed Sapphire | Pending |  |
| [`flawed-topaz`](public/assets/items/flawed-topaz.png) | Flawed Topaz | Pending |  |
| [`flawless-amethyst`](public/assets/items/flawless-amethyst.png) | Flawless Amethyst | Pending |  |
| [`flawless-emerald`](public/assets/items/flawless-emerald.png) | Flawless Emerald | Pending |  |
| [`flawless-ruby`](public/assets/items/flawless-ruby.png) | Flawless Ruby | Pending |  |
| [`flawless-sapphire`](public/assets/items/flawless-sapphire.png) | Flawless Sapphire | Pending |  |
| [`flawless-topaz`](public/assets/items/flawless-topaz.png) | Flawless Topaz | Pending |  |
| [`sapphire`](public/assets/items/sapphire.png) | Frost Sapphire | Pending |  |
| [`hawk-rune`](public/assets/items/hawk-rune.png) | Hawk Rune | Pending |  |
| [`lump-of-coal`](public/assets/items/lump-of-coal.png) | Lump of Coal | Pending |  |
| [`perfect-amethyst`](public/assets/items/perfect-amethyst.png) | Perfect Amethyst | Pending |  |
| [`perfect-emerald`](public/assets/items/perfect-emerald.png) | Perfect Emerald | Pending |  |
| [`perfect-ruby`](public/assets/items/perfect-ruby.png) | Perfect Ruby | Pending |  |
| [`perfect-sapphire`](public/assets/items/perfect-sapphire.png) | Perfect Sapphire | Pending |  |
| [`perfect-topaz`](public/assets/items/perfect-topaz.png) | Perfect Topaz | Pending |  |
| [`topaz`](public/assets/items/topaz.png) | Raiden Topaz | Pending |  |
| [`gemshield`](public/assets/items/gemshield.png) | Seirei Gem Aegis | Pending |  |
| [`tiger-rune`](public/assets/items/tiger-rune.png) | Tiger Rune | Pending |  |
| [`tim`](public/assets/items/tim.png) | Tim | Pending |  |
| [`wisp`](public/assets/items/wisp.png) | Wisp | Pending |  |

## Food

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`big-bowl-of-treats`](public/assets/items/big-bowl-of-treats.png) | Big Bowl of Treats | Pending |  |
| [`broccoli`](public/assets/items/broccoli.png) | Broccoli | Pending |  |
| [`broccotree`](public/assets/items/broccotree.png) | Broccotree | Pending |  |
| [`cheese`](public/assets/items/cheese.png) | Cheese | Pending |  |
| [`chili-pepper`](public/assets/items/chili-pepper.png) | Chili Pepper | Pending |  |
| [`doom-cap`](public/assets/items/doom-cap.png) | Doom Cap | Pending |  |
| [`fly-agaric`](public/assets/items/fly-agaric.png) | Fly Agaric | Pending |  |
| [`fruitplatter`](public/assets/items/fruitplatter.png) | Fruit Platter | Pending |  |
| [`garlic`](public/assets/items/garlic.png) | Garlic | Pending |  |
| [`gingerbread-jerry`](public/assets/items/gingerbread-jerry.png) | Gingerbread Jerry | Pending |  |
| [`banana`](public/assets/items/banana.png) | Golden Banana | Pending |  |
| [`lantern-berry`](public/assets/items/lantern-berry.png) | Lantern Berry | Pending |  |
| [`mananana`](public/assets/items/mananana.png) | Mananana | Pending |  |
| [`blueberries`](public/assets/items/blueberries.png) | Midnight Berries | Pending |  |
| [`cupcake`](public/assets/items/cupcake.png) | Moonberry Cupcake | Pending |  |
| [`pineapple`](public/assets/items/pineapple.png) | Pineapple | Pending |  |
| [`slice-of-bread`](public/assets/items/slice-of-bread.png) | Slice of Bread | Pending |  |
| [`slice-of-toast`](public/assets/items/slice-of-toast.png) | Slice of Toast | Pending |  |
| [`snowcake`](public/assets/items/snowcake.png) | Snowcake | Pending |  |
| [`carrot`](public/assets/items/carrot.png) | Sweet Mikan Carrot | Pending |  |

## Chess

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`black-bishop`](public/assets/items/black-bishop.png) | Black Bishop | Pending |  |
| [`black-king`](public/assets/items/black-king.png) | Black King | Pending |  |
| [`black-knight`](public/assets/items/black-knight.png) | Black Knight | Pending |  |
| [`black-pawn`](public/assets/items/black-pawn.png) | Black Pawn | Pending |  |
| [`black-queen`](public/assets/items/black-queen.png) | Black Queen | Pending |  |
| [`black-rook`](public/assets/items/black-rook.png) | Black Rook | Pending |  |
| [`white-bishop`](public/assets/items/white-bishop.png) | White Bishop | Pending |  |
| [`white-knight`](public/assets/items/white-knight.png) | White Knight | Pending |  |
| [`white-pawn`](public/assets/items/white-pawn.png) | White Pawn | Pending |  |
| [`white-queen`](public/assets/items/white-queen.png) | White Queen | Pending |  |
| [`white-rook`](public/assets/items/white-rook.png) | White Rook | Pending |  |

## Cards

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`ace-of-spades`](public/assets/items/ace-of-spades.png) | Ace of Spades | Pending |  |
| [`white-eyes-blue-dragon`](public/assets/items/white-eyes-blue-dragon.png) | Blue-Eyes White Dragon | Pending |  |
| [`darkest-lotus`](public/assets/items/darkest-lotus.png) | Darkest Lotus | Pending |  |
| [`holo-fire-lizard`](public/assets/items/holo-fire-lizard.png) | Holo Fire Lizard | Pending |  |
| [`jimbo`](public/assets/items/jimbo.png) | Jimbo | Pending |  |
| [`the-fool`](public/assets/items/the-fool.png) | The Fool | Pending |  |
| [`the-lovers`](public/assets/items/the-lovers.png) | The Lovers | Pending |  |

## Defence

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`shield`](public/assets/items/shield.png) | Aegis Tower Shield | Pending |  |
| [`arcane-boots`](public/assets/items/arcane-boots.png) | Arcane Boots | Pending |  |
| [`cap-of-brilliance`](public/assets/items/cap-of-brilliance.png) | Cap of Brilliance | Pending |  |
| [`cap-of-discomfort`](public/assets/items/cap-of-discomfort.png) | Cap of Discomfort | Pending |  |
| [`cap-of-resilience`](public/assets/items/cap-of-resilience.png) | Cap of Resilience | Pending |  |
| [`corrupted-armor`](public/assets/items/corrupted-armor.png) | Corrupted Armor | Pending |  |
| [`dragon-claws`](public/assets/items/dragon-claws.png) | Dragon Claws | Pending |  |
| [`dragonscale-armor`](public/assets/items/dragonscale-armor.png) | Dragonscale Armor | Pending |  |
| [`dragonskin-boots`](public/assets/items/dragonskin-boots.png) | Dragonskin Boots | Pending |  |
| [`employee-uniform`](public/assets/items/employee-uniform.png) | Employee Uniform | Pending |  |
| [`fedora`](public/assets/items/fedora.png) | Fedora | Pending |  |
| [`frozen-buckler`](public/assets/items/frozen-buckler.png) | Frozen Buckler | Pending |  |
| [`gloves-of-haste`](public/assets/items/gloves-of-haste.png) | Gloves of Haste | Pending |  |
| [`gloves-of-power`](public/assets/items/gloves-of-power.png) | Gloves of Power | Pending |  |
| [`glowing-crown`](public/assets/items/glowing-crown.png) | Glowing Crown | Pending |  |
| [`harold-the-hateful-hat`](public/assets/items/harold-the-hateful-hat.png) | Harold, the Hateful Hat | Pending |  |
| [`heart-shield`](public/assets/items/heart-shield.png) | Heart Shield | Pending |  |
| [`holy-armor`](public/assets/items/holy-armor.png) | Holy Armor | Pending |  |
| [`ice-armor`](public/assets/items/ice-armor.png) | Ice Armor | Pending |  |
| [`king-crown`](public/assets/items/king-crown.png) | King Crown | Pending |  |
| [`leather-armor`](public/assets/items/leather-armor.png) | Leather Armor | Pending |  |
| [`leather-boots`](public/assets/items/leather-boots.png) | Leather Boots | Pending |  |
| [`mage-hat`](public/assets/items/mage-hat.png) | Mage Hat | Pending |  |
| [`magitecc-armor`](public/assets/items/magitecc-armor.png) | Magitecc Armor | Pending |  |
| [`mecha-armor`](public/assets/items/mecha-armor.png) | Mecha Armor | Pending |  |
| [`moon-armor`](public/assets/items/moon-armor.png) | Moon Armor | Pending |  |
| [`moon-shield`](public/assets/items/moon-shield.png) | Moon Shield | Pending |  |
| [`pine-protector`](public/assets/items/pine-protector.png) | Pine Protector | Pending |  |
| [`hero-shield`](public/assets/items/hero-shield.png) | Rho Aias | Pending |  |
| [`shadow-cloak`](public/assets/items/shadow-cloak.png) | Shadow Cloak | Pending |  |
| [`shiny-mantle`](public/assets/items/shiny-mantle.png) | Shiny Mantle | Pending |  |
| [`spiked-shield`](public/assets/items/spiked-shield.png) | Spiked Shield | Pending |  |
| [`spiked-wall`](public/assets/items/spiked-wall.png) | Spiked Wall | Pending |  |
| [`stone-armor`](public/assets/items/stone-armor.png) | Stone Armor | Pending |  |
| [`stone-helm`](public/assets/items/stone-helm.png) | Stone Helm | Pending |  |
| [`stone-shoes`](public/assets/items/stone-shoes.png) | Stone Shoes | Pending |  |
| [`sun-armor`](public/assets/items/sun-armor.png) | Sun Armor | Pending |  |
| [`sun-shield`](public/assets/items/sun-shield.png) | Sun Shield | Pending |  |
| [`vampiric-armor`](public/assets/items/vampiric-armor.png) | Vampiric Armor | Pending |  |
| [`vampiric-gloves`](public/assets/items/vampiric-gloves.png) | Vampiric Gloves | Pending |  |
| [`winged-boots`](public/assets/items/winged-boots.png) | Winged Boots | Pending |  |
| [`winged-helm`](public/assets/items/winged-helm.png) | Winged Helm | Pending |  |
| [`wooden-buckler`](public/assets/items/wooden-buckler.png) | Wooden Buckler | Pending |  |

## Consumables

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`strong-mana-potion`](public/assets/items/strong-mana-potion.png) | Archmage Draught | Pending |  |
| [`demonic-flask`](public/assets/items/demonic-flask.png) | Demonic Flask | Pending |  |
| [`divine-potion`](public/assets/items/divine-potion.png) | Divine Potion | Pending |  |
| [`lightning-in-a-bottle`](public/assets/items/lightning-in-a-bottle.png) | Lightning in a Bottle | Pending |  |
| [`mana-potion`](public/assets/items/mana-potion.png) | Mana Potion | Pending |  |
| [`potion`](public/assets/items/potion.png) | Moonlight Elixir | Pending |  |
| [`pestilence-flask`](public/assets/items/pestilence-flask.png) | Pestilence Flask | Pending |  |
| [`rainbow-potion`](public/assets/items/rainbow-potion.png) | Prismal Elixir | Pending |  |
| [`stone-skin-potion`](public/assets/items/stone-skin-potion.png) | Stone Skin Potion | Pending |  |
| [`strong-demonic-flask`](public/assets/items/strong-demonic-flask.png) | Strong Demonic Flask | Pending |  |
| [`strong-divine-potion`](public/assets/items/strong-divine-potion.png) | Strong Divine Potion | Pending |  |
| [`strong-health-potion`](public/assets/items/strong-health-potion.png) | Strong Health Potion | Pending |  |
| [`strong-heroic-potion`](public/assets/items/strong-heroic-potion.png) | Strong Heroic Potion | Pending |  |
| [`strong-pestilence-flask`](public/assets/items/strong-pestilence-flask.png) | Strong Pestilence Flask | Pending |  |
| [`strong-stone-skin-potion`](public/assets/items/strong-stone-skin-potion.png) | Strong Stone Skin Potion | Pending |  |
| [`strong-vampiric-potion`](public/assets/items/strong-vampiric-potion.png) | Strong Vampiric Potion | Pending |  |
| [`vampiric-potion`](public/assets/items/vampiric-potion.png) | Vampiric Potion | Pending |  |

## Tools

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`whetstone`](public/assets/items/whetstone.png) | Kami Sharpening Stone | Pending |  |

## Magic

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`amulet-of-darkness`](public/assets/items/amulet-of-darkness.png) | Amulet of Darkness | Pending |  |
| [`amulet-of-life`](public/assets/items/amulet-of-life.png) | Amulet of Life | Pending |  |
| [`angel-crystal`](public/assets/items/angel-crystal.png) | Angel Crystal | Pending |  |
| [`bismuth-cube`](public/assets/items/bismuth-cube.png) | Bismuth Cube | Pending |  |
| [`encyclopspedia-of-darkness`](public/assets/items/encyclopspedia-of-darkness.png) | Book of Darkness | Pending |  |
| [`book-of-ice`](public/assets/items/book-of-ice.png) | Book of Ice | Pending |  |
| [`cauldron`](public/assets/items/cauldron.png) | Cauldron | Pending |  |
| [`cog`](public/assets/items/cog.png) | Cog | Pending |  |
| [`cold-mirror`](public/assets/items/cold-mirror.png) | Cold Mirror | Pending |  |
| [`death-lotus`](public/assets/items/death-lotus.png) | Death Lotus | Pending |  |
| [`devouring-sphere`](public/assets/items/devouring-sphere.png) | Devouring Sphere | Pending |  |
| [`djinn-lamp`](public/assets/items/djinn-lamp.png) | Djinn Lamp | Pending |  |
| [`electric-torch`](public/assets/items/electric-torch.png) | Electric Torch | Pending |  |
| [`flame-badge`](public/assets/items/flame-badge.png) | Flame Badge | Pending |  |
| [`frieren-s-guide-to-ice`](public/assets/items/frieren-s-guide-to-ice.png) | Frieren's Guide to Ice | Pending |  |
| [`furcifer-prime-subscription`](public/assets/items/furcifer-prime-subscription.png) | Furcifer Prime Subscription | Pending |  |
| [`heart-container`](public/assets/items/heart-container.png) | Heart Container | Pending |  |
| [`ice-flower`](public/assets/items/ice-flower.png) | Ice Flower | Pending |  |
| [`spell-scroll-frostbolt`](public/assets/items/spell-scroll-frostbolt.png) | Ice-Make: Lance | Pending |  |
| [`laboratory`](public/assets/items/laboratory.png) | Laboratory | Pending |  |
| [`magic-for-dummies`](public/assets/items/magic-for-dummies.png) | Magic For Dummies | Pending |  |
| [`magic-ring`](public/assets/items/magic-ring.png) | Magic Ring | Pending |  |
| [`crystal`](public/assets/items/crystal.png) | Mana Crystal | Pending |  |
| [`miss-fortune`](public/assets/items/miss-fortune.png) | Miss Fortune | Pending |  |
| [`spell-scroll-blessing-of-purity`](public/assets/items/spell-scroll-blessing-of-purity.png) | Moon Healing Escalation | Pending |  |
| [`nature-chronicles-trees`](public/assets/items/nature-chronicles-trees.png) | Nature Chronicles: Trees | Pending |  |
| [`oil-lamp`](public/assets/items/oil-lamp.png) | Oil Lamp | Pending |  |
| [`plastic-cube`](public/assets/items/plastic-cube.png) | Plastic Cube | Pending |  |
| [`poison-ivy`](public/assets/items/poison-ivy.png) | Poison Ivy | Pending |  |
| [`puzzle-badge`](public/assets/items/puzzle-badge.png) | Puzzle Badge | Pending |  |
| [`resistor`](public/assets/items/resistor.png) | Resistor | Pending |  |
| [`scripture-of-light`](public/assets/items/scripture-of-light.png) | Scripture of Light | Pending |  |
| [`spellbook`](public/assets/items/spellbook.png) | Seirei Spellbook | Pending |  |
| [`shepherd-s-crook`](public/assets/items/shepherd-s-crook.png) | Shepherd's Crook | Pending |  |
| [`snowball`](public/assets/items/snowball.png) | Snowball | Pending |  |
| [`spell-scroll-dark-frenzy`](public/assets/items/spell-scroll-dark-frenzy.png) | Spell Scroll: Dark Frenzy | Pending |  |
| [`spell-scroll-ice-block`](public/assets/items/spell-scroll-ice-block.png) | Spell Scroll: Ice Block | Pending |  |
| [`spell-scroll-regrowth`](public/assets/items/spell-scroll-regrowth.png) | Spell Scroll: Regrowth | Pending |  |
| [`stable-recombobulator`](public/assets/items/stable-recombobulator.png) | Stable Recombobulator | Pending |  |
| [`superior-ring`](public/assets/items/superior-ring.png) | Superior Ring | Pending |  |

## Other support

| Sprite | In-game name | Status | Notes |
|---|---|---|---|
| [`acorn-collar`](public/assets/items/acorn-collar.png) | Acorn Collar | Pending |  |
| [`amulet-of-alchemy`](public/assets/items/amulet-of-alchemy.png) | Amulet of Alchemy | Pending |  |
| [`amulet-of-energy`](public/assets/items/amulet-of-energy.png) | Amulet of Energy | Pending |  |
| [`amulet-of-feasting`](public/assets/items/amulet-of-feasting.png) | Amulet of Feasting | Pending |  |
| [`amulet-of-fortune`](public/assets/items/amulet-of-fortune.png) | Amulet of Fortune | Pending |  |
| [`amulet-of-light`](public/assets/items/amulet-of-light.png) | Amulet of Light | Pending |  |
| [`amulet-of-steel`](public/assets/items/amulet-of-steel.png) | Amulet of Steel | Pending |  |
| [`amulet-of-the-wild`](public/assets/items/amulet-of-the-wild.png) | Amulet of the Wild | Pending |  |
| [`anvil`](public/assets/items/anvil.png) | Anvil | Pending |  |
| [`bag-of-stones`](public/assets/items/bag-of-stones.png) | Bag of Stones | Pending |  |
| [`battery`](public/assets/items/battery.png) | Battery | Pending |  |
| [`blood-amulet`](public/assets/items/blood-amulet.png) | Blood Amulet | Pending |  |
| [`blue-sage-collar`](public/assets/items/blue-sage-collar.png) | Blue Sage Collar | Pending |  |
| [`bunch-of-coins`](public/assets/items/bunch-of-coins.png) | Bunch of Coins | Pending |  |
| [`burning-banner`](public/assets/items/burning-banner.png) | Burning Banner | Pending |  |
| [`charge-splitter`](public/assets/items/charge-splitter.png) | Charge Splitter | Pending |  |
| [`chess-board`](public/assets/items/chess-board.png) | Chess Board | Pending |  |
| [`chromium-cube`](public/assets/items/chromium-cube.png) | Chromium Cube | Pending |  |
| [`cog-badge`](public/assets/items/cog-badge.png) | Cog Badge | Pending |  |
| [`coil`](public/assets/items/coil.png) | Coil | Pending |  |
| [`con-trap-tron`](public/assets/items/con-trap-tron.png) | Con-Trap-Tron | Pending |  |
| [`customer-card`](public/assets/items/customer-card.png) | Customer Card | Pending |  |
| [`dark-lantern`](public/assets/items/dark-lantern.png) | Dark Lantern | Pending |  |
| [`deck-of-cards`](public/assets/items/deck-of-cards.png) | Deck of Cards | Pending |  |
| [`deerwood-guardian`](public/assets/items/deerwood-guardian.png) | Deerwood Guardian | Pending |  |
| [`draconic-orb`](public/assets/items/draconic-orb.png) | Draconic Orb | Pending |  |
| [`dragon-nest`](public/assets/items/dragon-nest.png) | Dragon Nest | Pending |  |
| [`eat-o-matic`](public/assets/items/eat-o-matic.png) | Eat-o-matic | Pending |  |
| [`essence-of-steel`](public/assets/items/essence-of-steel.png) | Essence of Steel | Pending |  |
| [`fanfare`](public/assets/items/fanfare.png) | Fanfare | Pending |  |
| [`flame`](public/assets/items/flame.png) | Flame | Pending |  |
| [`flute`](public/assets/items/flute.png) | Flute | Pending |  |
| [`friendly-fire`](public/assets/items/friendly-fire.png) | Friendly Fire | Pending |  |
| [`frozen-flame`](public/assets/items/frozen-flame.png) | Frozen Flame | Pending |  |
| [`generator`](public/assets/items/generator.png) | Generator | Pending |  |
| [`gold-cube`](public/assets/items/gold-cube.png) | Gold Cube | Pending |  |
| [`healing-herbs`](public/assets/items/healing-herbs.png) | Healing Herbs | Pending |  |
| [`heart-of-darkness`](public/assets/items/heart-of-darkness.png) | Heart of Darkness | Pending |  |
| [`hypercube`](public/assets/items/hypercube.png) | Hypercube | Pending |  |
| [`improved-whetstone`](public/assets/items/improved-whetstone.png) | Improved Whetstone | Pending |  |
| [`leaf-badge`](public/assets/items/leaf-badge.png) | Leaf Badge | Pending |  |
| [`lucky-clover`](public/assets/items/lucky-clover.png) | Lucky Clover | Pending |  |
| [`lucky-piggy`](public/assets/items/lucky-piggy.png) | Lucky Piggy | Pending |  |
| [`mana-orb`](public/assets/items/mana-orb.png) | Mana Orb | Pending |  |
| [`maneki-neko`](public/assets/items/maneki-neko.png) | Maneki-neko | Pending |  |
| [`mega-clover`](public/assets/items/mega-clover.png) | Mega Clover | Pending |  |
| [`mr-struggles`](public/assets/items/mr-struggles.png) | Mr. Struggles | Pending |  |
| [`mrs-struggles`](public/assets/items/mrs-struggles.png) | Mrs. Struggles | Pending |  |
| [`nocturnal-lock-lifter`](public/assets/items/nocturnal-lock-lifter.png) | Nocturnal Lock Lifter | Pending |  |
| [`piercing-arrow`](public/assets/items/piercing-arrow.png) | Piercing Arrow | Pending |  |
| [`piggy-of-riches`](public/assets/items/piggy-of-riches.png) | Piggy of Riches | Pending |  |
| [`piggybank`](public/assets/items/piggybank.png) | Piggybank | Pending |  |
| [`platinum-customer-card`](public/assets/items/platinum-customer-card.png) | Platinum Customer Card | Pending |  |
| [`pocket-sand`](public/assets/items/pocket-sand.png) | Pocket Sand | Pending |  |
| [`poison-grenade`](public/assets/items/poison-grenade.png) | Poison Grenade | Pending |  |
| [`prismatic-orb`](public/assets/items/prismatic-orb.png) | Prismatic Orb | Pending |  |
| [`prismatic-wand`](public/assets/items/prismatic-wand.png) | Prismatic Wand | Pending |  |
| [`rainbow-badge`](public/assets/items/rainbow-badge.png) | Rainbow Badge | Pending |  |
| [`red-orchid-collar`](public/assets/items/red-orchid-collar.png) | Red Orchid Collar | Pending |  |
| [`repeater`](public/assets/items/repeater.png) | Repeater | Pending |  |
| [`rope`](public/assets/items/rope.png) | Rope | Pending |  |
| [`scale`](public/assets/items/scale.png) | Scale | Pending |  |
| [`shaman-mask`](public/assets/items/shaman-mask.png) | Shaman Mask | Pending |  |
| [`shiny-shell`](public/assets/items/shiny-shell.png) | Shiny Shell | Pending |  |
| [`sir-sand`](public/assets/items/sir-sand.png) | Sir Sand | Pending |  |
| [`skull-badge`](public/assets/items/skull-badge.png) | Skull Badge | Pending |  |
| [`spiked-collar`](public/assets/items/spiked-collar.png) | Spiked Collar | Pending |  |
| [`spirit-bells`](public/assets/items/spirit-bells.png) | Spirit Bells | Pending |  |
| [`spring-loader`](public/assets/items/spring-loader.png) | Spring Loader | Pending |  |
| [`twine`](public/assets/items/twine.png) | Twine | Pending |  |
