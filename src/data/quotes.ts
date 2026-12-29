import type { SrdItem } from '../types/quartermaster';

/**
 * Things past adventurers say about their gear, as "quote|name|race and trade|age".
 * Keep the voices apart: rambles, one word, half a sentence, an argument, a letter, a sad one. Not setup, beat, joke every time.
 * An item uses the first group with a word (or run of words) from its index, singular or plural, so order matters.
 */
export const GROUPS: [words: string, quotes: string][] = [
  // Particular items
  ['bag-of-holding handy-haversack portable-hole', `
so I reached in for the lantern and I'm up to my shoulder, right, and something in there very politely handed it to me|Pim Tosscobble|halfling scout|24
One bag inside the other, he says, what's the worst that could—|Orla Stonehand's brother|dwarf quarryman|161
Forty years of field notes, two chairs and a kettle.|Fennimar Quill|gnome archivist|311
Is it still stealing if they climbed in themselves?|Sura Vane|tiefling duelist|29
I kept his letters in it. I like to think they're somewhere warm.|Ilthariel|elf wanderer|604`],
  ['bag-of-devouring dust-of-sneezing potion-of-poison armor-of-vulnerability berserker-axe', `
Oh, that old thing? Yes, very good, very safe, no refunds, goodbye!|Dorn Halfmast|human trader|46
We do not talk about what happened to Bertram.|Nyx Emberfall|tiefling thief|22
Everyone kept asking was I all right, and I kept saying I was fine, I was fine, and the whole time I was not even slightly fine|Kethra|half-orc guard|35
Hmm. No. Put it back.|Wizzle Fennick|gnome appraiser|203
If you're reading this, son, I hope you listened to your mother about buying things from strangers.|Hald Greybeard|dwarf priest|291`],
  ['deck-of-many mysterious-deck wand-of-wonder', `
JUST ONE MORE|Corrin Ash|human gambler|38
I was a duke once, you know. Lovely curtains. It was a Tuesday, I think, sometime between breakfast and the fire...|Tobble Nackle|gnome trickster|96
"Don't you dare." "I'm only looking at it." "Jessa. Jessa, no."|Tilda Underbough|halfling cook|51
My clan has a song about it. It has eleven verses and nobody in it survives past the fourth.|Arjhan Kerrhylon|dragonborn veteran|62
No.|Saelihn|elf sage|655`],
  ['deck-of-illusions', `
Turns out you can hold a bridge with a kobold, a playing card and an awful lot of shouting.|Milo Brushgather|halfling swindler|33
I proposed to her, all right? She was very convincing.|Durgan Coalvein|dwarf miner|120
Which one of these ogres is the real...|Shava Reed|half-elf ranger|44
The brushwork is astonishing. Do look, before it looks at you.|Lirael|elf painter|230
boss said guard the dragon so I guarded the dragon. three days. nobody told me|Grub|goblin porter|14`],
  ['decanter bowl-of-commanding', `
Dear Innkeeper, regarding the cellar, and also the kitchen, and the road outside: I can explain.|Bram Tealeaf|halfling traveler|67
How do you make it stop? No, truly, how do you make it stop?|Vessa Morn|human wizard|58
We crossed the Anvil in nineteen days, and nobody died. In my grandfather's time that was a miracle.|Tariq Sunhollow|human guide|41
Listen closely and you can hear the tide in it.|Naeris|elf sailor|318
Whoosh.|Gorrun Flint|goliath porter|27`],
  ['bag-of-beans bag-of-tricks', `
Go on, little one, go on, get him, get the big nasty... oh. Oh, well done!|Tansy Goodbarrel|halfling druid|28
There's a method to it. Nobody has ever found the method, but I'm told there is one.|Rurik Oddbeard|dwarf brewer|154
Day 3: it has eaten the tent. Day 4: it is wearing the tent.|Maelis Thorn|half-elf scribe|37
All of them are called Gerald and I won't be taking questions.|Boddynock|gnome shepherd|88
My daughter still asks when the big one's coming back.|Osric Pell|human farmer|49`],
  ['figurine feather-token', `
You say the word, and you throw it, and you do NOT stand where you threw it.|Ellywick Dapple|gnome explorer|77
Come out. Come forth? Arise! Um. Please?|Harl Benton|human squire|19
She sleeps on my windowsill between jobs. I dust her on feast days.|Torgga|dwarf courier|141
I've known kings who were worse company, and most of them smelled worse too, though I'll grant you kings eat less.|Aramil|elf bard|402
Small rock. Big friend.|Vaunea|goliath hunter|31`],
  ['broom carpet flying levitation winged-boots', `
WHEEEEEEEE|Zook Timbers|gnome messenger|64
Somebody take my hand. I don't care who. I'm not opening my eyes until somebody takes my hand.|Mirka Stonefoot|dwarf envoy|177
Gran's banned from the market square, the temple roof, and all airspace over the duck pond.|Peregrin Hilltopple|halfling miller|26
Did you know geese hold grudges?|Ciro Blackwater|human thief|30
From up there the war looked like ants arguing over a crumb. I came down and hung up my sword.|Damaia|tiefling captain|45`],
  ['instant-fortress folding-boat apparatus', `
Stand back! Further. Further than that. Oh dear.|Kava Brightscale|dragonborn captain|45
I've paid rent on worse.|Hobb Marsh|human sellsword|52
So the wolves are howling, the rain's coming in sideways, and there's Lidda, cool as you like, asking who wants the top bunk.|Bram Thorngage|halfling trapper|39
But where does the rest of it GO?|Dimble Gearlock|gnome engineer|266
The treaty was signed inside it. History has recorded this as "a neutral hall," which I suppose it was, eventually.|Berrian|elf diplomat|350`],
  // Worn and wielded magic, matched before the kinds of thing their names mention
  ['ring-of signet-ring', `
It was my mother's, and her mother's, and before that it belonged to a gentleman who has asked us several times to give it back.|Isolde Marr|human noble|32
Third finger, left hand. Trust me on the finger.|Alberich Loderr|dwarf jeweler|279
What's it do? Couldn't tell you. What's it worth? Now you're asking.|Osborn Highhill|halfling gambler|49
I wore it to bury my friends, and I wore it to dance at their children's weddings.|Quelenna|elf oathkeeper|388
won't. come. off.|Criella|tiefling smuggler|26`],
  ['wand', `
Which end is the...|Master Eldrin Roe|human wizard|76
Wave it, flick it, say the word with feeling. No, more feeling. You're asking it for rice.|Zanna Murnig|gnome tutor|119
found it. mine now. the scorch marks were there before|Skerrit|goblin scavenger|19
I have a sword, a shield, teeth and fiery breath, and still they only ever ask me about the little stick.|Rhogar|dragonborn adventurer|27
The birch remembers being a birch. I apologize to it each morning, and we get on.|Keyleth Ashgrove|half-elf druid|52`],
  ['staff rod-of immovable-rod rod', `
"It's a walking stick, love, I'm eighty-four." And that, dear, is how I got into the duke's vault.|Old Mother Hesk|human hedge witch|84
Six centuries I have carried this. It has lately begun finishing my sentences, which is—|Heian|elf archmage|617
Taller than me and knows it.|Glim Turen|gnome illusionist|158
Do you hear humming?|Balasar|dragonborn mage-hunter|40
He asked me to hand it over or face my doom, and I said which, and he laughed, and well, the wedding's in spring.|Mordai|tiefling warlock|45`],
  ['belt gauntlets gloves bracers', `
Sorry about the door. And the other door.|Dench|half-orc dockhand|29
Lifted a cow. Didn't need to. Just wanted to know.|Nedda Hilltopple|halfling carter|46
My old da could bend a horseshoe in his bare hands, and he'd have called this cheating, and then he'd have asked to borrow it.|Rardreth Balderk|dwarf wrestler|128
One does not wear this with blue.|Aelar|elf duelist|247
AGAIN! Throw me AGAIN!|Nissa Folkor|gnome acrobat|59`],
  ['boots slippers horseshoes', `
Left, right, left, right, over the wall, left, right, sorry madam, left, right...|Lindal Tealeaf|halfling messenger|29
There is a hill above Silverfall where the whole valley opens up beneath you at dawn. These took me there. That is all I ask of footwear.|Mialee|elf wayfarer|271
They walk to his grave if you don't tie them up at night. It's fine. It's a nice walk.|Brottor Rumnaheim|dwarf grave digger|210
you can't catch me|Pog|goblin runaway|12
Have you ever, in your life, had dry socks in a swamp?|Hollin Reeve|human scout|37`],
  ['cloak robe mantle cape', `
Who said that? Nobody's here.|Vani Shade|half-elf spy|34
The trick is in the shoulder: turn, pause, let it settle, and then you say the line. Ideally from the top of some stairs.|Pelaios|tiefling actor|30
...and in this pocket, more pockets.|Seebo Garrick|gnome conjurer|167
It smells faintly of rain, and of somebody else's adventures.|Willow Tosscobble|halfling diviner|43
Aye, it's a dress. A dress that's stopped two crossbow bolts and a lightning strike. Any more questions?|Artin|dwarf smuggler|183`],
  ['helm hat headband circlet cap mask goggles', `
You're thinking about soup.|Warryn Daergel|gnome inquisitor|144
They never make them with horns in mind. Not once. I've written letters.|Orianna|tiefling scholar|33
DONG, it went, and I said "is that the dinner bell?" and lay down for two days.|Audhild Fireforge|dwarf veteran|221
For one bright moment I understood it all, the stars, the tides, the baker's prices, and then I took it off to scratch.|Rollo Finch|human jester|40
A crown is only a hat that lets the rain in.|Donaar|dragonborn exile|51`],
  ['spell-scroll', `
Ignis... ignis something. Ignoramus? No. It's smudged, just give me a—|Quarion|elf apprentice|112
STEP ONE, it says, in enormous letters, DO NOT READ ALOUD. Well, how was I to know that until—|Alston Raulnor|gnome wizard|140
Guaranteed genuine! Mostly spelled right! Two for the price of three!|Dagny Tunnelspar|dwarf peddler|93
Six years I carried it for the right moment, and when the moment came my hands were shaking so hard I could barely hold the page.|Ilyana Frost|human cleric|34
Is the ink supposed to be moving?|Therai|tiefling scholar|61`],
  ['manual tome book spellbook', `
Chapter nine made me cry. It's about load-bearing walls.|Baern Holderhek|dwarf scholar|205
It is ninety years overdue. Tell them the library sent you. Tell them the library remembers.|Enna Silverfrond|elf librarian|480
good pictures. tasty cover. two stars|Tock|goblin critic|11
Somebody's written "NO IT DOESN'T" in the margin of nearly every page, in the same hand, getting angrier.|Roywyn Scheppen|gnome scribe|73
Read a little every night, children, and never the last page first.|Marta Vell|human teacher|66`],
  ['horn pipes bagpipes drum dulcimer flute lute lyre shawm viol', `
Know any others?|Finnan Lightfoot's father|human baker|58
Oh, the ogre was hungry, the ogre was tall, and I played him to sleep at the foot of the wall...|Seraphina Dell|human bard|23
BOOM ba-da BOOM ba-da BOOM|Ront|half-orc drummer|28
I have nearly got the second movement. Another decade, perhaps.|Theren|elf musician|289
He'd ask me for the same tune every night, the one about the river, and I still can't get through it without stopping.|Nim Foxglove|halfling piper|45`],
  // Potions and mixtures
  ['potion-of-healing potions-of-healing healers-kit antitoxin restorative-ointment', `
Cherry! No, wait. Pennies. Cherry and pennies.|Lavinia Goodbarrel|halfling scout|25
Bones go crunch, drink goes glug, bones go crunch the other way. Lovely.|Grenn Bloodaxe|half-orc pit fighter|42
Hold on. Look at me. Look at me, lad. Swallow. There you are... there you are.|Brother Anselm|human monk|71
Do I have to be bleeding, or can I just have one?|Kethis Vael|tiefling gambler|36
My usual advice is don't get stabbed. Nobody takes it, and so I have a house by the lake.|Gunnloda Strakeln|dwarf healer|261`],
  ['potion philter oil-of elixir', `
Side effects may include the effect.|Namfoodle Ozz|gnome alchemist|182
it was blue so I thought it'd be berries|Tam Wickett|human stable hand|17
Again! Again! Same again, and one for the parrot!|Imsh|half-orc sailor|34
There were four of us on the ledge and three bottles between us, and what Sariel did next we have never once spoken of.|Aelith|elf storyteller|294
Down in one, eyes shut, think of... no, that's come back up. Give me a moment.|Harbek Balderk|dwarf prospector|118`],
  ['ioun-stone stone-of gem pearl crystal-ball crystal orb eyes-of elemental-gem scarab talisman periapt amulet necklace medallion brooch cube cubic-gate sphere-of', `
Oh, you beauty. Oh, you absolute... look at that clarity! Hold the lamp. HOLD THE LAMP.|Ulla Thunderstone|gnome gem cutter|305
I put it back. First time in my life I ever put one back.|Jax Fairweather|human pickpocket|18
Why is it warm?|Harann|dragonborn treasure hunter|38
A farm, he offered me. Fourteen acres, a good well, an orchard. And I stood there holding this little thing and I thought, what would I do with apples?|Rosie Thorngage|halfling merchant|55
When I hold it to the light I can almost see...|Thamior|elf historian|503`],
  ['acid alchemists-fire poison poison-basic holy-water oil dust glue solvent', `
Do not sniff the bottle to check if it is the bottle you are not supposed to sniff.|Orryn Beren|gnome apothecary|247
Lock? What lock?|Akta|tiefling burglar|28
Paela, I'm only going to ask this once. Which jar did you put in the stew?|Captain Ros Underbough|halfling mercenary|60
You throw, and then you run, and if you've got those the wrong way round, may the gods be kind to you.|Wat Sorrel|human deserter|21
A single drop, on the rim of the glass, while he laughed at his own joke. But that was long ago, and I am told I imagined it.|Ivellios|elf courtier|199`],
  // Protection
  ['shield', `
Mum says come home with it or on it, but mostly she'd like the shield back.|Runa Holt|human recruit|17
CLANG. Ha! CLANG. Ha! CLA—|Tordek Orehammer|dwarf defender|196
As a bed: hard. As a plate: large. As a boat: briefly.|Merric Goodbarrel|halfling veteran|73
Behind me.|Gauthak|goliath guardian|25
She painted a rose on it the morning I left. I've had it hammered flat eleven times, and every time I make the smith work around the rose.|Erdan|half-elf knight|68`],
  ['mail armor breastplate plate barding chain-shirt elven-chain glamoured', `
Squeak squeak squeak squeak. Forty miles of it. Squeak squeak squeak.|Hild Copperkettle|dwarf caravan guard|159
And how, exactly, does one pee?|Torvin Ashe|human squire|16
It used to fit. The armor's shrunk. Armor does that.|Eldon Tealeaf|halfling watchman|82
You feel the thump, and you wait for the pain, and it doesn't come, and you've never loved anything so much in your life.|Shedinn|dragonborn hunter|29
A touch heavy for the second course, but the ambassador did try to stab me during the third.|Lady Vaeloria|elf courtier|438`],
  // Weapons
  ['dagger knife dart', `
This one's for apples. THIS one's for apples. That one? Don't touch that one.|Vex Morrow|tiefling spy|31
Boot, sleeve, belt, hat, other boot...|Cora Leagallow|halfling locksmith|58
It's not the size of it, it's how surprised they are.|Ander Holt|human rogue|27
small. sharp. like me|Skrizz|kobold trapper|16
She pressed it into my hand and said I'd know when. I'm still not sure that I did.|Immeral|elf scout|131`],
  ['arrow bolt bullet needle ammunition quiver', `
Nock! Draw! Loose! No, Perkins, TOWARD them!|Sergeant Oda Kell|human archer|48
I've got eleven. No, ten. Nine. Hang on, stop moving, you great scaly—|Wren Tealeaf|halfling hunter|36
Goose for distance, swan for show, and owl if you'd rather they never knew.|Soveliss|elf ranger|377
Can we go and pick them up again after? They're four coppers each.|Kildrak|dwarf fletcher|72
Funny how quiet a road gets.|Arannis|half-elf highwayman|40`],
  ['bow shortbow longbow oathbow crossbow sling blowgun musket pistol', `
Breathe in with the wind, out with the wood, and let go of everything you were angry about. Then let go of the string.|Adrie|elf archer|154
Hit what I was aiming at? Course I did. I was aiming at the barn.|Jory Fenn|human poacher|35
Thwip.|Portia Highhill|halfling guard|22
Yes, a dwarf. Yes, with a bow. Yes, I've heard the one about the ladder.|Vistra Battlehammer|dwarf sharpshooter|188
You see that apple on his head? Good, so you see how far away it is, so you'll understand why I need you to stop talking to me.|Kallista|tiefling mercenary|29`],
  ['sword longsword shortsword greatsword blade rapier scimitar flame-tongue frost-brand defender nine-lives-stealer holy-avenger slayer sickle', `
They always ask how many I killed with it. No one's ever asked how many I didn't.|Ser Aldous Crane|human knight|63
Oil it. Every night. I don't care if you're tired, I don't care if you're bleeding, I don't care if you're on fire. Oil it.|Dain Rockseeker|dwarf sergeant|147
Swish. Ooh. Swish swish. Oh, I like that. Swi... sorry about your lamp.|Petra Lowe|human adventurer|20
There was a girl at the ford who held it better than I did. I think about her when it rains.|Varis Moonwhisper|elf blademaster|512
It's called Kevin.|Nadarr Fireborn|dragonborn gladiator|33
Too long for me, is it? Come down here and say that.|Callie Brushgather|halfling fighter|41`],
  ['handaxe battleaxe greataxe axe', `
Knock knock.|Helga Ironfist|dwarf woodcutter|134
Step one, lift. Step two, there isn't really a step two.|Krusk|half-orc raider|26
Now, the bear and I had an understanding, and the understanding was that I'd stay up the tree and she'd keep the axe...|Lars Pinewick|human forester|44
We cut the first beam of my mother's house with it, and the last branch for her pyre.|Thalai|goliath builder|38
Quietly, you said. You did say quietly. I remember that now.|Carric|half-elf burglar|55`],
  ['hammer warhammer mace club greatclub maul flail morningstar war-pick thrower', `
Bonk.|Holg|half-orc bouncer|31
May the light guide you home, and if it doesn't, stay where you are and I'll do it myself.|Sister Ylva Crane|human cleric|39
Ahh, hear that ring? That's an honest strike, that is. A bad one goes "clunk." You go "clunk," lad.|Thoradin Forgehand|dwarf smith|233
I took an oath to do no harm, and I've read it very, very carefully.|Leucis|tiefling field medic|47
Has anyone tried just hitting it?|Biri Myastan|dragonborn paladin|24`],
  ['spear javelin trident pike halberd glaive lance whip quarterstaff net', `
Halt! Who goes... oh, hello, Dave.|Corporal Joss Wick|human guard|28
Excellent for wolves, bandits, high shelves, and my brother-in-law.|Bree Greenbottle|halfling farmer|47
We stood in the pass from first light until the snow came, shoulder to shoulder, and I can tell you the name of every one of them.|Medrash|dragonborn soldier|36
Lean on it long enough and you start to hear the road.|Galinndan|elf pilgrim|561
Pointy bit forward! FORWARD! That's my FOOT!|Eberk Holderhek|dwarf drillmaster|102`],
  // Mounts and travel
  ['horse pony mule donkey camel elephant mastiff warhorse', `
Who's a good girl? Who's a good... ow! Ow. She's a good girl, really.|Lyle Underbough|halfling carter|63
You talk to them low and slow, all night if you have to, and by morning they've decided whether you're worth the bother.|Maren Hayward|human drover|57
I say left, it says right. We go right.|Rangrim Dankil|dwarf merchant|176
SHE SAVED MY LIFE AND I WILL FIGHT ANYONE WHO CALLS HER UGLY|Mev|half-orc outrider|23
I have loved eleven of them, and outlived eleven of them, and here I am at the paddock fence with an apple in my hand.|Shanairra|elf rider|426`],
  ['cart carriage chariot wagon sled saddle saddlebag bit-and-bridle feed stabling rowboat galley keelboat longship ship warship', `
Are we there yet? Are we there yet? Are we—|Fonkin Beren|gnome passenger|11
That squeak? That's how you know it's working.|Cade Goodbarrel|halfling peddler|70
It's nine days to Harrowgate by the high road, or five by the low road, or never, if you take Eldeth's shortcut.|Marga Torunn|dwarf teamster|192
sold saddle. kept horse. have made mistake|Shump|half-orc scout|22
Best view in the world, that, the backs of two ears and an open road.|Kerra Voss|human courier|31`],
  // Everyday gear
  ['rope chain climbers-kit piton grappling-hook pole ladder block-and-tackle ram crowbar spike', `
"Have we got rope?" "You said YOU had rope." "I said we SHOULD have rope."|Andry Hollow|human delver|36
Over, under, round the tree and back down the rabbit hole. Or is it round the rabbit?|Lorilla Brushgather|halfling explorer|34
Tied one end to me and the other end to Kuori, which was a fine idea right up until Kuori jumped.|Ravinn Tunnelspar|dwarf spelunker|149
Don't look down. I looked down. Don't look down.|Imsa|goliath climber|30
Take it. You'll laugh at me now, and then one day, at the bottom of something...|Erevan|elf pathfinder|333`],
  ['torch lamp lantern candle tinderbox', `
Who's there?|Pip Ferrow|human torchbearer|16
Down in the deep galleries we'd leave one burning for whoever was still coming home. Some nights we left it burning quite a while.|Mardred Torunn|dwarf tunnel guard|137
I can see perfectly well in the dark, thank you, I just want to know what's touching my leg.|Bryseis|tiefling tomb robber|39
On your left, some bones. On your right, more bones. Mind the bones.|Erky Timbers|gnome guide|212
Moths, moths, moths, moths, moths.|Seraphina Tealeaf|halfling watchwoman|50`],
  ['pack backpack kit', `
It's at the bottom. It's always at the bottom. Hold these. And this. And could you hold...|Hector Lowe|human adventurer|26
I packed for my grandson the morning he left, and I put a honey cake down at the very bottom, where he'd find it when it mattered.|Vondal Lutgehr|dwarf outfitter|203
What do you mean, "you were supposed to bring the food"?|Therastor|tiefling rogue|28
A list! I made a list! Where did I pack the list?|Verna Highhill|halfling adventurer|32
bear took mine. bear is now better equipped than I am|Carlin Nackle|gnome trapper|85`],
  ['tent bedroll blanket ration waterskin mess-kit soap fishing-tackle cooks-utensils', `
Best stew I ever ate was in a ditch, in the rain, with half the company singing and the other half too tired to stop them.|Old Tam Brack|human ranger|69
Chew. Keep chewing. No, you're not done.|Bell Greenbottle|halfling cook|56
Feather beds, silk sheets, a fountain in the room, and I lay awake all night missing the crickets.|Peren|half-elf envoy|91
Is that a root? There's a root. There is always, ALWAYS a root.|Ostrik|goliath nomad|44
you're supposed to take the wrapper OFF?|Snib|kobold camp guard|9`],
  ['tool supplie dice dragonchess card three-dragon-ante abacus scale magnifying-glass spyglass hourglass sealing-wax mirror bell whistle whetstone shovel pick', `
Measure twice, cut once, swear, go and buy more wood.|Flint Ungart|dwarf carpenter|244
It's for oysters, officer.|Quick Nell|human thief|24
Tick, tick, tick. There! Did you hear it? No? Come back tomorrow and listen again.|Gimble Raulnor|gnome clockmaker|356
made a chair!!! do not sit on chair|Ovak|half-orc apprentice|19
My father's hands wore a groove in the handle, and lately I've noticed that mine fit it.|Mindartis|half-elf artisan|63`],
  ['ink paper parchment pen map case-map', `
Here be... what does that say? Dragons? Drains? It matters rather a lot.|Duvamil Ningel|gnome cartographer|94
Dear Mother, the food is bad, the boots are worse, and I am quite well. Please don't sell my bed.|Davin Sable|human soldier|19
I, the undersigned, being of sound mind and mostly sound body, do hereby leave everything to the cat.|Corrin Tosscobble|halfling notary|78
Whole cities are gone now, but for a line or two I happened to write down because the evening was dull.|Enialis|elf chronicler|688
How many S's in "assassinated"?|Surina|dragonborn herald|35`],
  ['clothe costume vestment', `
Darling, if they're looking at the coat, they're not looking at the hands.|Ekemon|tiefling dandy|27
Four weddings, two trials and a goat.|Fitch Ambrose|human bard|38
Stand up straight. Tuck that in. Where's your knife? There's a good boy. Now go and make your grandmother proud.|Lavinia Leagallow|halfling matriarch|98
In my day sleeves were longer, summers were warmer, and people had the decency to challenge you to a duel in writing.|Bethrynna|elf dressmaker|580
Got it in goliath?|Lo-Kag|goliath bodyguard|29`],
  ['caltrop ball-bearing trap hunting-trap manacle lock', `
Nobody move. I dropped some. I don't know how many.|Garret Thorngage|halfling trapper|38
He came round the corner at a dead sprint, cloak billowing, laughing at us, and I will treasure the next four seconds until I die.|Captain Ives Marlow|human road warden|45
Click. That was a click. Was that you or was that—|Rieta|tiefling outlaw|32
Seven, eight... watch closely now, ladies and gentlemen... eight... nearly... has anyone got the key?|Lamlis|half-elf escape artist|59
I never liked using them. I liked what was following us a good deal less.|Darrak Gorunn|dwarf sapper|125`],
  ['sprig totem emblem reliquary censer incense alms-box', `
I don't know if anyone was listening. I only know I stopped being afraid.|Mother Alys Thorne|human priest|74
BEGONE! Begone? Oh, it's working, it's actually working, BEGONE!|Nala|dragonborn acolyte|18
Moss, moonlight, a little patience.|Laucian|elf druid|419
Technically I'm not religious, but technically neither was the skeleton, and one of us had to start.|Jebeddo Scheppen|gnome conjurer|82
All through the siege she kept it lit, and when they asked her how, she said she'd simply never got round to letting it go out.|Kristryd Dankil|dwarf cleric|228`],
  ['barrel basket bottle bucket chest flask jug pot pouch sack vial tankard bag case', `
Is it empty? Shake it. Is it... it growled. Put it down.|Ellyjobell Turen|gnome peddler|131
Day and a half in there, with a wheel of cheese and a very chatty rat. I've had worse holidays.|Kithri Goodbarrel|halfling stowaway|21
There's a thumbprint in the clay near the base. That's hers. She was four.|Thia|elf potter|345
What's in it? Nothing. Why are you sweating? I'm not.|Bruenna Hollis|human smuggler|42
Fill it to the top. That's not the top. That's STILL not the top.|Adrik Frostbeard|dwarf brewer|167`],
];

// Anything the words miss
export const MAGIC = `
Fascinating! It bit me. Fascinating!|Kellen Daergel|gnome researcher|190
There was a note with it, but the note only said "sorry."|Edric Vane|human explorer|43
It belonged to a queen, then a thief, then a queen who'd been a thief, and then my cousin won it at dice, and now it's yours, if you like.|Diesa Strakeln|dwarf antiquarian|254
What does this button do—|Zevran|tiefling treasure hunter|31
I dreamed of it for thirty years before I found it. It was smaller in the dream.|Nelaerin|elf seer|572
Shh. It's sleeping.|Dee Greenbottle|halfling tomb robber|27`;
export const GEAR = `
Can't talk now, holding up the ceiling with it.|Brocc Garrick|gnome handyman|108
You'll want two of those.|Wilhelm Stroud|human quartermaster|59
Same one my grandfather carried, apart from the handle, and the other bit, and I suppose the middle...|Morgran Ironfist|dwarf trader|171
Everyone dreams about the sword. Nobody dreams about this, and yet who do they come crying to?|Jillian Highhill|halfling shopkeeper|65
Hm? Oh, that. I couldn't possibly part with that.|Anastrianna|elf steward|305
good thing. hit wasp with it|Feng|half-orc laborer|33`;

export interface Quote { text: string; by: string }
const parse = (block: string): Quote[] =>
  block.trim().split('\n').map((line) => {
    const [words, name, who, age] = line.split('|');
    return { text: `“${words}”`, by: `— ${name}, ${who}, aged ${age}` };
  });

export const ALL_QUOTES = [...GROUPS.map(([, block]) => block), MAGIC, GEAR].map(parse);

/** Everything someone might say about this item. */
export function quotesFor(item: Pick<SrdItem, 'key' | 'source'>): Quote[] {
  const index = item.key.slice(4);
  const named = (words: string) => new RegExp(`(^|-)(${words.replaceAll(' ', '|')})s?(-|$)`).test(index);
  return parse(GROUPS.find(([words]) => named(words))?.[1] ?? (item.source === 'magic-items' ? MAGIC : GEAR));
}
export function randomQuote(item: Pick<SrdItem, 'key' | 'source'>): Quote {
  const all = quotesFor(item);
  return all[Math.floor(Math.random() * all.length)];
}
