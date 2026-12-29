import type { SrdItem } from '../types/quartermaster';

/**
 * Things past adventurers say about their gear, as "quote|name|race and trade|age".
 * Keep the voices apart: rambles, one word, half a sentence, an argument, a letter, a sad one. Not setup, beat, joke every time.
 * An item uses the first group with a word (or run of words) from its index, singular or plural, so order matters.
 */
const GROUPS: [words: string, quotes: string][] = [
  // Particular items
  ['bag-of-holding handy-haversack portable-hole', `
so I reached in for the lantern and I'm up to my shoulder, right, and something in there very politely handed it to me|Pim Tosscobble|halfling scout|24
One bag inside the other, he says, what's the worst that could—|Orla Stonehand's brother|dwarf quarryman|161
Forty years of field notes, two chairs and a kettle.|Fennimar Quill|gnome archivist|311
Is it still stealing if they climbed in themselves?|Sura Vane|tiefling duelist|29
I kept his letters in it. I like to think they're somewhere warm.|Ilthariel|elf wanderer|604
Found my hat!|Dob Winterbarrel|halfling peddler|44
We don't put the cat in the bag. We've discussed this.|Marrit Oakes|human innkeeper|39
Somewhere in there is a sandwich from my first campaign.|Hrodi Slatebeard|dwarf mercenary|148
Say what you want clearly. I asked for "a light" and got a feather.|Vennic|elf surveyor|266
in bag: 1 ladder, 2 ladder, goose (??)|Nib|goblin clerk|15
I moved house with it. One trip.|Ottoline Fizzwick|gnome tinker|91
It never gets heavier. I do, though.|Kargan Dole|half-orc courier|48
"Which pocket's it in?" "There's only the one pocket." "Then we'll be here till spring."|Sorcha Bline|human guide|33
Everything I own is in there, and it still looks empty. Bit close to home, that.|Malachai|tiefling drifter|37
Breathe out, reach in, don't panic.|Uthra|goliath packmaster|40`],
  ['bag-of-devouring dust-of-sneezing potion-of-poison armor-of-vulnerability berserker-axe', `
Oh, that old thing? Yes, very good, very safe, no refunds, goodbye!|Dorn Halfmast|human trader|46
We do not talk about what happened to Bertram.|Nyx Emberfall|tiefling thief|22
Everyone kept asking was I all right, and I kept saying I was fine, I was fine, and the whole time I was not even slightly fine|Kethra|half-orc guard|35
Hmm. No. Put it back.|Wizzle Fennick|gnome appraiser|203
If you're reading this, son, I hope you listened to your mother about buying things from strangers.|Hald Greybeard|dwarf priest|291
I'd like to speak to whoever labelled this.|Prudence Alder|human merchant|53
It gets hungry around dusk.|Fizzen Copperthumb|gnome caretaker|177
Yes, I had ten fingers when I bought it.|Harsk Undermantle|dwarf locksmith|139
Lovely workmanship. Terrible intentions.|Ysolde Farrow|half-elf appraiser|72
Never again. Well, not before lunch.|Tolly Burrfoot|halfling taster|38
my cousin say try it. i say you first. now i have no cousin|Zikk|kobold miner|12
The trick is to give it to someone you owe money.|Remiel Dusk|tiefling moneylender|44
Don't. Whatever you're about to do, don't.|Sergeant Maud Brack|human guard|50
On the bright side, it was on sale.|Dunstan Reedy|human pilgrim|28
Three healers looked at me, and all three laughed.|Vorash|dragonborn duelist|32`],
  ['deck-of-many mysterious-deck wand-of-wonder', `
JUST ONE MORE|Corrin Ash|human gambler|38
I was a duke once, you know. Lovely curtains. It was a Tuesday, I think, sometime between breakfast and the fire...|Tobble Nackle|gnome trickster|96
"Don't you dare." "I'm only looking at it." "Jessa. Jessa, no."|Tilda Underbough|halfling cook|51
My clan has a song about it. It has eleven verses and nobody in it survives past the fourth.|Arjhan Kerrhylon|dragonborn veteran|62
No.|Saelihn|elf sage|655
Best day of my life. Also the last four worst ones.|Hetty Marrow|human farmhand|26
One more and I'm done. I mean it this time.|Bix Copperpot|halfling cardsharp|47
My wife kept the castle. I kept the curse.|Orsk Greyvein|dwarf widower|201
Do you feel lucky? Why? Did it tell you something?|Phaedra|tiefling oracle|36
We lost Edwin on a Tuesday and got him back on a Friday, and he won't say where he was.|Lisbet Crowe|human scout|31
Wasn't me.|Snaggle|goblin apprentice|13
Statistically, someone has to be fine.|Quenby Sprocketwell|gnome mathematician|128
I shuffled for an hour. It didn't help.|Aurelith|elf gambler|340
They named a tavern after what I did. It's called The Smoking Crater.|Throk|half-orc brewer|41
Put it down gently and back away with me. Slowly. Good.|Father Cuthwin|human priest|64`],
  ['deck-of-illusions', `
Turns out you can hold a bridge with a kobold, a playing card and an awful lot of shouting.|Milo Brushgather|halfling swindler|33
I proposed to her, all right? She was very convincing.|Durgan Coalvein|dwarf miner|120
Which one of these ogres is the real...|Shava Reed|half-elf ranger|44
The brushwork is astonishing. Do look, before it looks at you.|Lirael|elf painter|230
boss said guard the dragon so I guarded the dragon. three days. nobody told me|Grub|goblin porter|14
Watch this. No, don't watch me, watch that.|Fenwick Lully|gnome conjurer|75
The bandits ran for a mile. I had to sit down, I was laughing so hard.|Dessa Pike|human outlaw|29
I waved at it for a while. It was rude not to.|Hobart Greenhill|halfling shepherd|61
"Is that one real?" "Poke it." "You poke it."|Garn Holloway|human soldier|24
Fooled my own mother. She's still proud.|Zephyra|tiefling actress|33
i hit it. fell through. hit wall|Mugg|half-orc brawler|20
He looked just like my brother, before the war.|Caelwyn|elf archer|290
Twelve ogres on the hill, and every one of them was me.|Skarde|goliath trickster|35
Lovely. Now do a big one.|Princess Annika Voll|human heir|9
Keep one back. You'll need the applause later.|Marchetto Finn|half-elf showman|58`],
  ['decanter bowl-of-commanding', `
Dear Innkeeper, regarding the cellar, and also the kitchen, and the road outside: I can explain.|Bram Tealeaf|halfling traveler|67
How do you make it stop? No, truly, how do you make it stop?|Vessa Morn|human wizard|58
We crossed the Anvil in nineteen days, and nobody died. In my grandfather's time that was a miracle.|Tariq Sunhollow|human guide|41
Listen closely and you can hear the tide in it.|Naeris|elf sailor|318
Whoosh.|Gorrun Flint|goliath porter|27
Say when. Say when! SAY WHEN!|Ollie Thatch|human barkeep|27
Never argue with it near paperwork.|Bernwick Tollgate|gnome clerk|162
I only wanted a cup of tea.|Agatha Mossbank|halfling widow|79
We had a cellar. Now we have a lake, and Papa charges for boats.|Jonet Rill|human ferry girl|13
Clean feet, every day, across a whole desert. Kings don't live so well.|Hadiya Sunspear|human caravaner|46
fish came out. one fish. good fish|Glorp|goblin cook|17
Mind the pressure. It has opinions.|Korvane|dragonborn firefighter|39
Is it supposed to gurgle like that?|Ned Ashby|human novice|18
Forty barrels of ale we lost, watered down in a heartbeat. We held a funeral.|Bolgar Deepkeg|dwarf brewmaster|217
In the drought we stood in line with buckets, and nobody pushed.|Ellowen|half-elf healer|88`],
  ['bag-of-beans bag-of-tricks', `
Go on, little one, go on, get him, get the big nasty... oh. Oh, well done!|Tansy Goodbarrel|halfling druid|28
There's a method to it. Nobody has ever found the method, but I'm told there is one.|Rurik Oddbeard|dwarf brewer|154
Day 3: it has eaten the tent. Day 4: it is wearing the tent.|Maelis Thorn|half-elf scribe|37
All of them are called Gerald and I won't be taking questions.|Boddynock|gnome shepherd|88
My daughter still asks when the big one's coming back.|Osric Pell|human farmer|49
Whatever comes out, act like you meant it.|Marl Featherstone|human showman|45
I asked for a rabbit. Technically, that had ears.|Dilly Burrows|halfling hunter|30
DOWN! Bad! Bad, whatever you are!|Grimna Holt|dwarf gamekeeper|122
We don't garden any more.|Alder Nightbloom|elf farmer|415
My brother planted the tree. We visit it, when it lets us.|Suri Hask|human orphan|14
It licked me and then it tried to eat Gordon. Mixed feelings.|Thessaly|tiefling scout|25
Have you a bigger leash?|Pompey Wickett|gnome handler|118
can we keep it can we keep it can we keep it|Tig|goblin squire|10
Two of them, back to back, in a very small tent. Learn from me.|Urzog|half-orc trapper|36
Lucky dip, my grandmother called it. She had a wooden leg.|Bess Tully|human fishwife|52`],
  ['figurine feather-token', `
You say the word, and you throw it, and you do NOT stand where you threw it.|Ellywick Dapple|gnome explorer|77
Come out. Come forth? Arise! Um. Please?|Harl Benton|human squire|19
She sleeps on my windowsill between jobs. I dust her on feast days.|Torgga|dwarf courier|141
I've known kings who were worse company, and most of them smelled worse too, though I'll grant you kings eat less.|Aramil|elf bard|402
Small rock. Big friend.|Vaunea|goliath hunter|31
It fits in my pocket and it frightens the tax man.|Humphrey Coll|human landlord|57
Small enough to lose, important enough to cry about.|Mirabel Thimble|gnome toymaker|143
You wouldn't think it to look at it, would you? Neither did he.|Shadrin|half-elf smuggler|49
I said the word in my sleep. We're replacing the ceiling.|Doran Pitch|human sailor|34
Good evening. Yes, I'm talking to it. It listens better than you do.|Eirlys|elf hermit|530
ate it by accident. waiting|Grokk|half-orc guard|22
Wrap it in wool. It sulks otherwise.|Hilde Runecutter|dwarf curator|186
"It's a toy." "It is now."|Jem Sparrow|halfling pickpocket|21
My daughter played with it for a year before anyone thought to mention it.|Rhesk|dragonborn father|42
Carved by someone who really, truly loved the subject.|Vael Ammerly|elf sculptor|311`],
  ['broom carpet flying levitation winged-boots', `
WHEEEEEEEE|Zook Timbers|gnome messenger|64
Somebody take my hand. I don't care who. I'm not opening my eyes until somebody takes my hand.|Mirka Stonefoot|dwarf envoy|177
Gran's banned from the market square, the temple roof, and all airspace over the duck pond.|Peregrin Hilltopple|halfling miller|26
Did you know geese hold grudges?|Ciro Blackwater|human thief|30
From up there the war looked like ants arguing over a crumb. I came down and hung up my sword.|Damaia|tiefling captain|45
I can see my house. I can see everyone's house.|Trudy Fenn|human laundress|41
What goes up is my concern. What comes down is yours.|Skyla Windrow|gnome courier|69
Bugs. In the teeth. Every time.|Rorik Halfhelm|dwarf scout|94
Nobody mentions the cold.|Isaveth|elf messenger|207
DUCK! Not you. The duck. Never mind.|Percy Lightheel|halfling racer|23
i am bird now|Skrell|kobold lookout|11
My knees have never been happier.|Gammer Willa Strand|human midwife|77
I dropped a boot over the capital. If anyone finds it, it's a nine.|Tharn|goliath rider|33
I used to be afraid of falling. Now I'm just good at it.|Calanthe|tiefling acrobat|27
Quiet up there. You forget people can be unkind.|Joss Merrin|human exile|38`],
  ['instant-fortress folding-boat apparatus', `
Stand back! Further. Further than that. Oh dear.|Kava Brightscale|dragonborn captain|45
I've paid rent on worse.|Hobb Marsh|human sellsword|52
So the wolves are howling, the rain's coming in sideways, and there's Lidda, cool as you like, asking who wants the top bunk.|Bram Thorngage|halfling trapper|39
But where does the rest of it GO?|Dimble Gearlock|gnome engineer|266
The treaty was signed inside it. History has recorded this as "a neutral hall," which I suppose it was, eventually.|Berrian|elf diplomat|350
Is everyone out from underneath? Count again.|Captain Wynn Darrow|human engineer|51
The neighbours have complained, and there aren't any neighbours.|Mossley Tunk|gnome recluse|224
I proposed on the roof. She said yes, so I'm keeping it.|Edda Stonewright|dwarf mason|119
Does it come with a kettle?|Primrose Undertow|halfling traveler|56
Nobody told me which way was front.|Kazrik|dragonborn sapper|29
We slept dry for the first time in a month, and not one of us said a word.|Anselma Reeve|human scout|32
big in, small out. do not mix up|Dagg|half-orc porter|24
You haven't lived until you've seen a troll knock politely.|Oriel|elf scholar|389
Watch the lamp. WATCH the... it was an ugly lamp anyway.|Corbin Slate|human butler|60
Folds away beautifully. Unlike my aunt.|Lucan Verrault|half-elf nobleman|45`],
  // Worn and wielded magic, matched before the kinds of thing their names mention
  ['ring-of signet-ring', `
It was my mother's, and her mother's, and before that it belonged to a gentleman who has asked us several times to give it back.|Isolde Marr|human noble|32
Third finger, left hand. Trust me on the finger.|Alberich Loderr|dwarf jeweler|279
What's it do? Couldn't tell you. What's it worth? Now you're asking.|Osborn Highhill|halfling gambler|49
I wore it to bury my friends, and I wore it to dance at their children's weddings.|Quelenna|elf oathkeeper|388
won't. come. off.|Criella|tiefling smuggler|26
Lost it in the bread. Found it in the baker.|Dulcie Oatfield|halfling baker|39
It's not jewellery. It's a decision.|Ferrant Vole|human assassin|42
Turn it once. Not twice. I had eyebrows, once.|Snorri Coalhand|dwarf jeweler|155
She said yes to the ring. I came as part of the bargain.|Tobias Quillon|human clerk|30
Mm. Pretty. Whose finger is this?|Nerissa|tiefling collector|34
fits on toe. better on toe|Bagrat|goblin lookout|16
Three hundred years, and it still catches the light the way she did.|Orophel|elf widower|647
I tell people it's glass. You should tell people it's glass too.|Winnow Teasdale|gnome courier|83
Can I wear two? What's the worst... all right, no, I'll read the note.|Dirk Ansel|human squire|19
He took everything else from me. He never thought to look at my hand.|Vashti|dragonborn refugee|40`],
  ['wand', `
Which end is the...|Master Eldrin Roe|human wizard|76
Wave it, flick it, say the word with feeling. No, more feeling. You're asking it for rice.|Zanna Murnig|gnome tutor|119
found it. mine now. the scorch marks were there before|Skerrit|goblin scavenger|19
I have a sword, a shield, teeth and fiery breath, and still they only ever ask me about the little stick.|Rhogar|dragonborn adventurer|27
The birch remembers being a birch. I apologize to it each morning, and we get on.|Keyleth Ashgrove|half-elf druid|52
Pointed it at a spider. We don't have a kitchen now.|Elspeth Crane|human housewife|35
It tickles just before. That's when you should worry.|Odo Glimmerkin|gnome enchanter|171
Not a toothpick. I cannot stress this enough.|Magister Corvin Hale|human lecturer|66
Bang! Ha. Your face.|Rizzo Underleaf|halfling prankster|20
My old master snapped his in half the day the war ended, and wept.|Ithilwe|elf battle-mage|433
me wizard now. you all in trouble|Yark|goblin wizard|14
Swords are so much carrying.|Lysander Vey|tiefling dandy|28
"Is it loaded?" "They don't... actually, I don't know."|Brunhild Ore|dwarf bodyguard|98
I keep it up my sleeve. The sleeve is new. The last three sleeves were not so lucky.|Zinnia Sparks|gnome duelist|52
It's the little sigh it makes afterwards that I like.|Morwen Ashgrove|half-elf hexer|61`],
  ['staff rod-of immovable-rod rod', `
"It's a walking stick, love, I'm eighty-four." And that, dear, is how I got into the duke's vault.|Old Mother Hesk|human hedge witch|84
Six centuries I have carried this. It has lately begun finishing my sentences, which is—|Heian|elf archmage|617
Taller than me and knows it.|Glim Turen|gnome illusionist|158
Do you hear humming?|Balasar|dragonborn mage-hunter|40
He asked me to hand it over or face my doom, and I said which, and he laughed, and well, the wedding's in spring.|Mordai|tiefling warlock|45
It's a stick until it isn't.|Haldor Pine|human hermit|71
Mind the end. No, the other end. Mind both ends.|Pipkin Rootwell|gnome gardener|104
I've leaned on it through six kings. The kings were less reliable.|Celebwen|elf advisor|702
Hold this for a moment. Don't grip it. Don't look at it. Thank you.|Archmage Tillia Voss|human archmage|68
Took root when I wasn't looking. Lovely shade, though.|Fern Hollybrook|halfling druid|57
hit man with magic stick. magic not needed|Urgha|half-orc hedge witch|31
The top came off once. We rebuilt the chapel.|Brother Osmund|dwarf monk|182
Father walked to war with it and walked home with it. That's magic enough.|Rilla Thane|human shepherd|26
Yes, I'm compensating. For being thirty feet away from you.|Zariel Quince|tiefling battle-mage|30
You'll know it likes you when it stops buzzing.|Nophret|dragonborn sage|74`],
  ['belt gauntlets gloves bracers', `
Sorry about the door. And the other door.|Dench|half-orc dockhand|29
Lifted a cow. Didn't need to. Just wanted to know.|Nedda Hilltopple|halfling carter|46
My old da could bend a horseshoe in his bare hands, and he'd have called this cheating, and then he'd have asked to borrow it.|Rardreth Balderk|dwarf wrestler|128
One does not wear this with blue.|Aelar|elf duelist|247
AGAIN! Throw me AGAIN!|Nissa Folkor|gnome acrobat|59
I shook his hand. He's asked for it back.|Bertram Oxley|human farmer|36
Pickles. All of them. Every jar in the village.|Hamo Brandywell|halfling handyman|43
It came with a warning about hugging.|Gerta Ironbraid|dwarf nursemaid|165
Snug, aren't they? Now pick up the horse.|Orlo Finnick|gnome tailor|89
I held the gate. That's all. I held the gate until they were all through.|Tamsin Ward|human guard|23
clap. now no more window|Hurg|half-orc handyman|25
They're a little big on me, but nobody has mentioned it twice.|Perrin Twigg|halfling boxer|33
Ladies first, said the ogre. So I went first.|Astrid Volk|human champion|40
Still can't open jam. There's a lesson there.|Kelvhan|goliath porter|39
I miss being asked for help.|Seraphel|elf blacksmith|318`],
  ['boots slippers horseshoes', `
Left, right, left, right, over the wall, left, right, sorry madam, left, right...|Lindal Tealeaf|halfling messenger|29
There is a hill above Silverfall where the whole valley opens up beneath you at dawn. These took me there. That is all I ask of footwear.|Mialee|elf wayfarer|271
They walk to his grave if you don't tie them up at night. It's fine. It's a nice walk.|Brottor Rumnaheim|dwarf grave digger|210
you can't catch me|Pog|goblin runaway|12
Have you ever, in your life, had dry socks in a swamp?|Hollin Reeve|human scout|37
My feet have been places the rest of me regrets.|Jorah Finch|human smuggler|46
Quiet as snow. Smell like a stable.|Willa Thornfoot|halfling scout|31
Always knock out the scorpions first. Plural.|Zahir Dunewalker|human guide|55
I danced all night. I don't know how. I don't dance.|Durnhelda Pike|dwarf accountant|173
two left. still faster than you|Vik|goblin courier|13
They pinch when I lie. It's been a long week.|Belisar|tiefling lawyer|49
"Nice boots." "Thanks, I stole them." "I know. They're mine."|Rook Maddern|human thief|22
Four hundred miles, one blister. I named the blister.|Tauriel Venn|half-elf courier|65
Run first. Admire them later.|Bryndle Cogwhistle|gnome explorer|58
They were hers. I had them made smaller, so I could follow.|Iolanthe|elf pilgrim|251`],
  ['cloak robe mantle cape', `
Who said that? Nobody's here.|Vani Shade|half-elf spy|34
The trick is in the shoulder: turn, pause, let it settle, and then you say the line. Ideally from the top of some stairs.|Pelaios|tiefling actor|30
...and in this pocket, more pockets.|Seebo Garrick|gnome conjurer|167
It smells faintly of rain, and of somebody else's adventures.|Willow Tosscobble|halfling diviner|43
Aye, it's a dress. A dress that's stopped two crossbow bolts and a lightning strike. Any more questions?|Artin|dwarf smuggler|183
Flap, flap, flap. Whole mission. Flap.|Durst|goliath scout|28
You look taller. You also look like a villain, but taller.|Mina Copperleaf|halfling tailor|52
It keeps the rain off, and most of the arrows.|Edric Fallow|human ranger|47
Caught it in a door. Caught it in a carriage. Caught it in a dragon.|Lucette Marchand|human swashbuckler|29
Is it me, or is it watching you?|Ormund Shade|gnome detective|136
I wrapped the baby in it, and we walked straight past them.|Neve Harrow|human mother|27
swish. nobody see me swish|Snik|kobold sneak|18
Dry clean only. I learned that the wet way.|Percival Knott|half-elf courtier|54
Mine's got moth holes. The moths have vanished. Literally.|Ragna Emberhold|dwarf wanderer|129
One size fits all, and suits almost nobody.|Isilme|elf seamstress|376`],
  ['helm hat headband circlet cap mask goggles', `
You're thinking about soup.|Warryn Daergel|gnome inquisitor|144
They never make them with horns in mind. Not once. I've written letters.|Orianna|tiefling scholar|33
DONG, it went, and I said "is that the dinner bell?" and lay down for two days.|Audhild Fireforge|dwarf veteran|221
For one bright moment I understood it all, the stars, the tides, the baker's prices, and then I took it off to scratch.|Rollo Finch|human jester|40
A crown is only a hat that lets the rain in.|Donaar|dragonborn exile|51
Everyone sounds like they're underwater, and frankly it's an improvement.|Baldric Stump|human captain|58
My thoughts are much louder in here.|Tansel Whirr|gnome philosopher|199
Hat hair. For the rest of my life.|Livia Goldmane|half-elf herald|24
Knock twice if you can hear me.|Hodge Barleycorn|halfling medic|45
see good. see too good. put back|Gnarl|goblin night watchman|21
The dent on the left is from Marsh Hill. The one on the right is from my husband.|Gudrun Hammerfall|dwarf general|208
Does this make my head look enchanted?|Coraline Vex|tiefling socialite|26
It hides my ears. Some towns, that matters.|Aeric Thorne|half-elf laborer|32
Forgot I was wearing it. Slept in it. Was a genius by morning.|Tobin Marsh|human student|20
He never took it off, so I never knew he was crying.|Zorah|dragonborn squire|18`],
  ['spell-scroll', `
Ignis... ignis something. Ignoramus? No. It's smudged, just give me a—|Quarion|elf apprentice|112
STEP ONE, it says, in enormous letters, DO NOT READ ALOUD. Well, how was I to know that until—|Alston Raulnor|gnome wizard|140
Guaranteed genuine! Mostly spelled right! Two for the price of three!|Dagny Tunnelspar|dwarf peddler|93
Six years I carried it for the right moment, and when the moment came my hands were shaking so hard I could barely hold the page.|Ilyana Frost|human cleric|34
Is the ink supposed to be moving?|Therai|tiefling scholar|61
Read it once. Read it twice. Then get someone else to read it.|Edwina Pell|human archivist|62
I sneezed halfway through. That's Gregor over there, the newt.|Nackle Tumbledown|gnome apprentice|46
How do you pronounce this bit? The bit that's smoking?|Rufus Grange|human mercenary|37
kept it dry. kept it safe. used it to light pipe|Dorn Ashbeard|dwarf miner|142
Handwriting like that ought to be a crime.|Sister Clemence|human scribe|59
Now you see why I failed the exam.|Melisende|elf dropout|101
Single use. Like my last three business partners.|Vex Harrowgate|tiefling merchant|41
"It says 'fire'." "Fire what?" "It just says 'fire'."|Otho Brisk|halfling adventurer|28
My teacher wrote it for me the night before she left. I can't bring myself to read it.|Ruya Ferren|human mage|25
Upside down! You had it upside down!|Wrenna Tock|gnome tutor|117`],
  ['manual tome book spellbook', `
Chapter nine made me cry. It's about load-bearing walls.|Baern Holderhek|dwarf scholar|205
It is ninety years overdue. Tell them the library sent you. Tell them the library remembers.|Enna Silverfrond|elf librarian|480
good pictures. tasty cover. two stars|Tock|goblin critic|11
Somebody's written "NO IT DOESN'T" in the margin of nearly every page, in the same hand, getting angrier.|Roywyn Scheppen|gnome scribe|73
Read a little every night, children, and never the last page first.|Marta Vell|human teacher|66
I skipped to the end. The end skipped me back.|Barnaby Loam|halfling reader|49
Heavier than it looks, and it looks heavy.|Torvald Grimstone|dwarf librarian|230
Page forty is stuck together. Leave it that way.|Sable Wren|human bookbinder|44
Fell asleep on it. Woke up fluent.|Jocasta Pym|human student|21
The author is clearly lying, but so beautifully.|Aerendyl|elf critic|498
book say no. i say yes. book was right|Blunk|half-orc scholar|30
Who folds the corners? WHO FOLDS THE CORNERS?|Eustace Marrowby|gnome librarian|286
It's propped up my table for years. Best table in town.|Nan Applegarth|human cook|63
There's a pressed flower at chapter two. Someone was happy once.|Lorelei|half-elf poet|70
Shh. I'm at the good part.|Sithrax|kobold scholar|24`],
  ['horn pipes bagpipes drum dulcimer flute lute lyre shawm viol', `
Know any others?|Finnan Lightfoot's father|human baker|58
Oh, the ogre was hungry, the ogre was tall, and I played him to sleep at the foot of the wall...|Seraphina Dell|human bard|23
BOOM ba-da BOOM ba-da BOOM|Ront|half-orc drummer|28
I have nearly got the second movement. Another decade, perhaps.|Theren|elf musician|289
He'd ask me for the same tune every night, the one about the river, and I still can't get through it without stopping.|Nim Foxglove|halfling piper|45
One note and the whole valley hates you.|Griselda Fogg|human herder|48
That's not a tune, that's a cry for help.|Maestro Ferrando Lisk|half-elf conductor|82
I practised in the barn. The cow moved out.|Dickon Barrow|halfling beginner|16
Louder! They're still enjoying themselves!|Hroth Kettledrum|dwarf bandleader|151
Every inn has one song that shuts it up. I found mine by accident.|Rosalind Tew|human minstrel|34
i play. they pay me to stop. good business|Fizgig|goblin busker|19
Ah, a wrong note. Lovely. Now do it again and call it style.|Tindomiel|elf teacher|407
"Do you take requests?" "Yes." "Go away."|Lark Henning|human bard|27
It was my sister's. I only know the one she wrote.|Quill Darkhollow|tiefling musician|31
Play it to the baby. Play it to the bear. Same tune, works on both.|Oona Greyfeather|goliath storyteller|45`],
  // Potions and mixtures
  ['potion-of-healing potions-of-healing healers-kit antitoxin restorative-ointment', `
Cherry! No, wait. Pennies. Cherry and pennies.|Lavinia Goodbarrel|halfling scout|25
Bones go crunch, drink goes glug, bones go crunch the other way. Lovely.|Grenn Bloodaxe|half-orc pit fighter|42
Hold on. Look at me. Look at me, lad. Swallow. There you are... there you are.|Brother Anselm|human monk|71
Do I have to be bleeding, or can I just have one?|Kethis Vael|tiefling gambler|36
My usual advice is don't get stabbed. Nobody takes it, and so I have a house by the lake.|Gunnloda Strakeln|dwarf healer|261
Tastes like regret, works like a miracle.|Cass Underhay|human brawler|29
Down the hatch. Good lad. Now, which arm was it?|Hilma Brewer|dwarf medic|112
I drink one before a fight. Saves time.|Rask|half-orc duelist|27
Do you have it in raspberry?|Pippa Merriweather|halfling patient|10
Sip. I said SIP.|Nurse Adela Finch|human nurse|55
We had one left between two of us. He said he wasn't thirsty.|Corwin Hale|human soldier|33
Fixed the leg. Did nothing for my pride.|Ellanor|elf cavalier|220
spilled on boot. boot feel great|Drub|goblin porter|15
Best before the battle of Marsh Hill, it says. Should be all right.|Tock Wimble|gnome peddler|87
It stings because it's working. Or because I dropped it. Hold still.|Vannoth|dragonborn field medic|36`],
  ['potion philter oil-of elixir', `
Side effects may include the effect.|Namfoodle Ozz|gnome alchemist|182
it was blue so I thought it'd be berries|Tam Wickett|human stable hand|17
Again! Again! Same again, and one for the parrot!|Imsh|half-orc sailor|34
There were four of us on the ledge and three bottles between us, and what Sariel did next we have never once spoken of.|Aelith|elf storyteller|294
Down in one, eyes shut, think of... no, that's come back up. Give me a moment.|Harbek Balderk|dwarf prospector|118
Shake well. Not that well.|Brindle Fopwell|gnome brewer|154
It went down like honey and came back like thunder.|Old Jessop Hale|human sailor|70
The label fell off. Life is an adventure.|Merrin Vale|half-elf wanderer|43
Smells of feet. Whose feet, I couldn't say.|Hulda Cragborn|dwarf taster|133
I gave mine to the dog. You should see the dog.|Wilf Tanner|human farmer|38
bubbles go up nose. i am changed|Pokk|kobold taster|13
My great-aunt's recipe. She's been invisible since spring, or possibly dead.|Dimity Foxglove|halfling herbalist|67
How long does it last? Because I'm quite high up.|Raffin|tiefling burglar|24
Pretty color. That's how it gets you.|Selwyn Ash|elf apothecary|355
"What's this one do?" "Drink it and I'll write it down."|Professor Lettice Orme|human alchemist|61`],
  ['ioun-stone stone-of gem pearl crystal-ball crystal orb eyes-of elemental-gem scarab talisman periapt amulet necklace medallion brooch cube cubic-gate sphere-of', `
Oh, you beauty. Oh, you absolute... look at that clarity! Hold the lamp. HOLD THE LAMP.|Ulla Thunderstone|gnome gem cutter|305
I put it back. First time in my life I ever put one back.|Jax Fairweather|human pickpocket|18
Why is it warm?|Harann|dragonborn treasure hunter|38
A farm, he offered me. Fourteen acres, a good well, an orchard. And I stood there holding this little thing and I thought, what would I do with apples?|Rosie Thorngage|halfling merchant|55
When I hold it to the light I can almost see...|Thamior|elf historian|503
It winked at me.|Gribble Nettlewick|gnome miner|96
I had it valued twice. The second man wept.|Leopold Strand|human collector|64
Don't lick it. I know you want to. Don't.|Dagna Quartzeye|dwarf jeweler|190
Dropped it down a well. It climbed out.|Tess Marlin|human milkmaid|23
Everyone sees something different in it. I see lunch.|Hob Puddifoot|halfling cook|51
shiny. mine. shiny. mine. shiny.|Krik|kobold hoarder|21
She wore it on the day we met, and I didn't notice, because I was looking at her.|Faelivrin|elf widow|588
Worth a kingdom. I took the horse instead.|Ghazra|half-orc rider|35
You can feel it thinking.|Azarion|tiefling medium|50
Careful, that's my retirement you're juggling.|Silas Penhallow|human fence|56`],
  ['acid alchemists-fire poison poison-basic holy-water oil dust glue solvent', `
Do not sniff the bottle to check if it is the bottle you are not supposed to sniff.|Orryn Beren|gnome apothecary|247
Lock? What lock?|Akta|tiefling burglar|28
Paela, I'm only going to ask this once. Which jar did you put in the stew?|Captain Ros Underbough|halfling mercenary|60
You throw, and then you run, and if you've got those the wrong way round, may the gods be kind to you.|Wat Sorrel|human deserter|21
A single drop, on the rim of the glass, while he laughed at his own joke. But that was long ago, and I am told I imagined it.|Ivellios|elf courtier|199
Gloves. GLOVES!|Tilly Sprocket|gnome chemist|79
That used to be a door.|Marek Stole|human burglar|31
Keep it away from the honey jar. I'm begging you.|Bramble Hayward|halfling cook|46
It's not the smell I mind, it's the hissing.|Oskar Flintlock|dwarf sapper|163
Wrong pocket. Oh, wrong pocket, wrong pocket, wrong POCKET!|Fennel Dash|human thief|19
If the bottle's empty, don't ask where it went.|Lilith Marsh|tiefling apothecary|40
i put it on toast|Gug|goblin cook|12
One bottle, one bridge, one very long walk round for the enemy.|Sergeant Pell Roderick|human sapper|44
My teacher had seven fingers and excellent advice.|Yavanne|elf alchemist|274
Uncork it, count to three, and be somewhere else by two.|Brakka|half-orc bombardier|33`],
  // Protection
  ['shield', `
Mum says come home with it or on it, but mostly she'd like the shield back.|Runa Holt|human recruit|17
CLANG. Ha! CLANG. Ha! CLA—|Tordek Orehammer|dwarf defender|196
As a bed: hard. As a plate: large. As a boat: briefly.|Merric Goodbarrel|halfling veteran|73
Behind me.|Gauthak|goliath guardian|25
She painted a rose on it the morning I left. I've had it hammered flat eleven times, and every time I make the smith work around the rose.|Erdan|half-elf knight|68
It's got a dent for every time I was right.|Hester Vane|human guard|42
Hide first. Heroics later.|Podrick Smallburrow|halfling squire|22
I ate soup out of it once. No regrets.|Brok Anvilson|dwarf soldier|124
"Stay behind me." "I'm taller than you." "Then crouch!"|Kip Lanyard|gnome bodyguard|61
The arrow stopped an inch from my nose. We looked at each other.|Lorcan Reed|human recruit|18
Sledging. You'd be amazed.|Eyja Snowmantle|goliath scout|26
There were two of us behind it that night, strangers. I'm godfather to his son now.|Marius Tolland|human veteran|59
i am turtle|Vrak|kobold guard|14
The paint is wet. If you must block, block politely.|Thalendir|elf knight|302
Go on, hit it. Harder. My grandmother hits harder.|Zherak|dragonborn trainer|47`],
  ['mail armor breastplate plate barding chain-shirt elven-chain glamoured', `
Squeak squeak squeak squeak. Forty miles of it. Squeak squeak squeak.|Hild Copperkettle|dwarf caravan guard|159
And how, exactly, does one pee?|Torvin Ashe|human squire|16
It used to fit. The armor's shrunk. Armor does that.|Eldon Tealeaf|halfling watchman|82
You feel the thump, and you wait for the pain, and it doesn't come, and you've never loved anything so much in your life.|Shedinn|dragonborn hunter|29
A touch heavy for the second course, but the ambassador did try to stab me during the third.|Lady Vaeloria|elf courtier|438
Itchy.|Gord Maltby|human guard|35
I can't sit, I can't bend, and I've never felt safer.|Theodora Lisle|human knight|28
Whoever invented the buckle at the back had a servant.|Nyssa Thornwick|halfling warrior|37
Rust is just armor giving up. Don't let it see you give up first.|Kettil Ironmantle|dwarf armorer|243
Did you swim in it? Then why would you ASK me if you can swim in it?|Boatswain Tarrow|human sailor|52
two men fit inside. we tried|Grud|half-orc guard|23
It still has his name scratched inside the collar. I left it there.|Alarice Venn|elf sentinel|196
Clank. Shh. Clank. Shh. Clank.|Wink Tiddlebrook|gnome infiltrator|66
It keeps the claws out and the smell in.|Rhovan|dragonborn mercenary|34
Ladies and gentlemen, I am a very expensive kettle.|Bastien Croft|half-elf knight|39`],
  // Weapons
  ['dagger knife dart', `
This one's for apples. THIS one's for apples. That one? Don't touch that one.|Vex Morrow|tiefling spy|31
Boot, sleeve, belt, hat, other boot...|Cora Leagallow|halfling locksmith|58
It's not the size of it, it's how surprised they are.|Ander Holt|human rogue|27
small. sharp. like me|Skrizz|kobold trapper|16
She pressed it into my hand and said I'd know when. I'm still not sure that I did.|Immeral|elf scout|131
Small talk.|Yevka Strand|human assassin|36
I had it in my teeth for the drama. Now I lisp.|Rafferty Bloom|halfling pirate|25
Cuts cheese, cuts rope, cuts conversations short.|Magda Stout|dwarf cook|147
Which boot did I... ow. That boot.|Nico Farthing|human cutpurse|20
You throw it, and then you're a man with no knife. Think it through.|Old Harl Dent|human brawler|68
poke|Tizz|goblin duelist|11
Beautiful balance. It was a wedding gift. I'm no longer married.|Desdemona Crull|tiefling widow|38
I sleep with it under the pillow. The pillow's in ribbons.|Fernway Tuck|gnome guard|85
He taught me to hold it, and then he taught me when not to.|Saeryn|elf bladesman|167
Bigger isn't better. Closer is better.|Hesk|half-orc scout|30`],
  ['arrow bolt bullet needle ammunition quiver', `
Nock! Draw! Loose! No, Perkins, TOWARD them!|Sergeant Oda Kell|human archer|48
I've got eleven. No, ten. Nine. Hang on, stop moving, you great scaly—|Wren Tealeaf|halfling hunter|36
Goose for distance, swan for show, and owl if you'd rather they never knew.|Soveliss|elf ranger|377
Can we go and pick them up again after? They're four coppers each.|Kildrak|dwarf fletcher|72
Funny how quiet a road gets.|Arannis|half-elf highwayman|40
Where'd it go? Did anyone see where it... oh. Sorry, Martin.|Dilys Fletcher|human archer|21
Count them before. Count them after. Worry about the difference.|Brannoch Yew|elf quartermaster|259
Last one. It's always the last one that matters.|Tamlin Roe|halfling hunter|34
It whistles on the way. I find that polite.|Yrsa Longstride|goliath hunter|29
Pointy end goes in the other fellow.|Drill Sergeant Kemp|human instructor|50
sat on it|Moog|half-orc guard|19
I pulled three out of the door and hung my coats on the rest.|Wenna Holloway|human innkeeper|57
Fletched it myself. The chicken has forgiven me.|Pim Larkspur|gnome fletcher|73
Never shoot the first one angry.|Orsik Farsight|dwarf sentry|158
We put his in the river, one for each year, and watched them float away.|Mirelle|half-elf ranger|77`],
  ['bow shortbow longbow oathbow crossbow sling blowgun musket pistol', `
Breathe in with the wind, out with the wood, and let go of everything you were angry about. Then let go of the string.|Adrie|elf archer|154
Hit what I was aiming at? Course I did. I was aiming at the barn.|Jory Fenn|human poacher|35
Thwip.|Portia Highhill|halfling guard|22
Yes, a dwarf. Yes, with a bow. Yes, I've heard the one about the ladder.|Vistra Battlehammer|dwarf sharpshooter|188
You see that apple on his head? Good, so you see how far away it is, so you'll understand why I need you to stop talking to me.|Kallista|tiefling mercenary|29
Missed.|Alwin Tate|human archer|23
There's a moment when everything goes quiet. I'd live there if I could.|Nimriel|elf huntress|362
String's wet. String's wet! Plan B!|Cobb Tealford|halfling poacher|32
From here? With this wind? Hold my drink.|Gaius Merrow|human sharpshooter|41
Never point it at anything you'd have to apologize to.|Astra Pell|half-elf instructor|53
too far for club. now i have opinion about far|Rugga|half-orc hunter|24
My arm's sore, my fingers bleed, and I've never slept better.|Ingrid Falk|human recruit|17
"Did you get him?" "I got his hat." "Good hat?" "Great hat."|Bodkin Marsh|gnome guard|92
Father said patience. Mother said aim for the big one. I aim for the big one.|Thavra|goliath huntress|22
You never hear the good ones coming.|Sylas Crowe|tiefling bounty hunter|46`],
  ['sword longsword shortsword greatsword blade rapier scimitar flame-tongue frost-brand defender nine-lives-stealer holy-avenger slayer sickle', `
They always ask how many I killed with it. No one's ever asked how many I didn't.|Ser Aldous Crane|human knight|63
Oil it. Every night. I don't care if you're tired, I don't care if you're bleeding, I don't care if you're on fire. Oil it.|Dain Rockseeker|dwarf sergeant|147
Swish. Ooh. Swish swish. Oh, I like that. Swi... sorry about your lamp.|Petra Lowe|human adventurer|20
There was a girl at the ford who held it better than I did. I think about her when it rains.|Varis Moonwhisper|elf blademaster|512
It's called Kevin.|Nadarr Fireborn|dragonborn gladiator|33
Too long for me, is it? Come down here and say that.|Callie Brushgather|halfling fighter|41
Wrong end. Ow. Wrong end.|Tibb Hollis|human beginner|15
It pulls a little to the left. So did I, once.|Commander Isra Vane|human officer|66
Rusty? That's character.|Balgrim Oakenfist|dwarf peddler|179
Oh, you meant fight fight.|Florian Desmarais|half-elf fencer|28
If it's out of the scabbard, I've already failed.|Maethor|elf bodyguard|451
is long knife. why you all make big deal|Horg|half-orc butcher|32
Mother hung it over the fire and told us it was for show. We believed her for years.|Annick Shaw|human weaver|40
En garde! No? Nobody? Well, I'm on guard, anyway.|Ferris Nimblewick|gnome duelist|64
I beat a man with it once, fairly, and we've had dinner every winter since.|Zoratha|dragonborn champion|51
The handle's worn to someone else's hand. I'm growing into it.|Kit Barrowby|halfling squire|19`],
  ['handaxe battleaxe greataxe axe', `
Knock knock.|Helga Ironfist|dwarf woodcutter|134
Step one, lift. Step two, there isn't really a step two.|Krusk|half-orc raider|26
Now, the bear and I had an understanding, and the understanding was that I'd stay up the tree and she'd keep the axe...|Lars Pinewick|human forester|44
We cut the first beam of my mother's house with it, and the last branch for her pyre.|Thalai|goliath builder|38
Quietly, you said. You did say quietly. I remember that now.|Carric|half-elf burglar|55
Firewood, trolls, wedding cake. One tool.|Hallbera Birch|dwarf cook|138
That tree had it coming.|Rowan Stubbs|human woodcutter|47
Stuck. Give me a moment. It's just... stuck.|Vigga|goliath raider|24
I only shave with it on special occasions.|Magnar Redbraid|dwarf champion|167
"Subtle," he said. I looked it up afterwards. It wasn't a compliment.|Drusk|half-orc mercenary|29
chop first. ask after. ask is boring anyway|Rikrik|goblin woodcutter|17
The old handle broke on the day the old man did. I carved the new one.|Sten Alderman|human forester|36
Duck when I say duck.|Perla Quickstep|halfling axe-thrower|33
It isn't elegant. Neither is winter.|Aelindra|elf homesteader|283
Splendid. Now we have two small tables.|Archibald Crumb|gnome butler|188`],
  ['hammer warhammer mace club greatclub maul flail morningstar war-pick thrower', `
Bonk.|Holg|half-orc bouncer|31
May the light guide you home, and if it doesn't, stay where you are and I'll do it myself.|Sister Ylva Crane|human cleric|39
Ahh, hear that ring? That's an honest strike, that is. A bad one goes "clunk." You go "clunk," lad.|Thoradin Forgehand|dwarf smith|233
I took an oath to do no harm, and I've read it very, very carefully.|Leucis|tiefling field medic|47
Has anyone tried just hitting it?|Biri Myastan|dragonborn paladin|24
Everything looks like a nail, and I'm in a wonderful mood.|Torunn Beamwright|dwarf builder|116
Sorry! Sorry. Is that your good foot?|Lunt Cobbler|human laborer|22
No edge to sharpen. No technique to learn. No complaints.|Agna Bruk|human militiawoman|45
THUD. Listen to that. That's music.|Vorgath|dragonborn smith|54
I knocked. It opened.|Peregrine Moss|halfling burglar|38
hit it again. it still looking at me|Oog|half-orc pest catcher|18
My master let me ring the anvil once a year. I was the happiest child alive.|Dolgrin Sparkforge|dwarf smith|261
You don't swing it. You let go of stopping it.|Tamsk|goliath champion|37
Violence? No, no. Percussion.|Lirien Vale|half-elf bard|42
It took both hands and all my courage to lift it, and then the ghoul simply left.|Sister Winifred Oak|human nun|71`],
  ['spear javelin trident pike halberd glaive lance whip quarterstaff net', `
Halt! Who goes... oh, hello, Dave.|Corporal Joss Wick|human guard|28
Excellent for wolves, bandits, high shelves, and my brother-in-law.|Bree Greenbottle|halfling farmer|47
We stood in the pass from first light until the snow came, shoulder to shoulder, and I can tell you the name of every one of them.|Medrash|dragonborn soldier|36
Lean on it long enough and you start to hear the road.|Galinndan|elf pilgrim|561
Pointy bit forward! FORWARD! That's my FOOT!|Eberk Holderhek|dwarf drillmaster|102
Long enough to stay friends.|Corporal Ada Finch|human guard|31
Turned round to answer a question. Took out the whole front rank.|Dewey Hobble|halfling recruit|20
You catch supper with it, and dry your socks on it after.|Maro Tidewalker|human fisher|48
Is this a door or a doorway? Either way, it doesn't fit.|Helja|goliath guard|27
"Hold the line." "Which line?" "The one you're in, Wilkins."|Captain Roland Birk|human officer|53
Everyone laughs at the pointy stick until the horses come.|Thrain Broadback|dwarf veteran|199
poke from here. poke from here. safe!|Dizz|kobold guard|16
My grandmother stood here with this same one. I checked. The notch fits my thumb.|Ithari|elf sentry|128
Can I put it down yet?|Fitz Larkin|human recruit|16
Reach, darling. It's all about reach.|Carmine Vesper|tiefling gladiator|35`],
  // Mounts and travel
  ['horse pony mule donkey camel elephant mastiff warhorse', `
Who's a good girl? Who's a good... ow! Ow. She's a good girl, really.|Lyle Underbough|halfling carter|63
You talk to them low and slow, all night if you have to, and by morning they've decided whether you're worth the bother.|Maren Hayward|human drover|57
I say left, it says right. We go right.|Rangrim Dankil|dwarf merchant|176
SHE SAVED MY LIFE AND I WILL FIGHT ANYONE WHO CALLS HER UGLY|Mev|half-orc outrider|23
I have loved eleven of them, and outlived eleven of them, and here I am at the paddock fence with an apple in my hand.|Shanairra|elf rider|426
He bites. He's sorry. He bites again.|Annie Trask|human stablehand|18
Smarter than my last two captains.|Borin Hollowbeard|dwarf scout|144
Whoa. Whoa! What's the other word for whoa?|Lionel Peake|human noble|24
She knows the way home. I just hold on and think about supper.|Dollop Finnegan|halfling farmer|59
we do not eat this one. i asked|Grish|goblin groom|13
He stopped at the bridge and wouldn't budge, and that night the bridge came down.|Marguerite Holt|human trader|46
One carrot buys you a mile. Two buys you a friend.|Elrohad|elf breeder|394
It's looking at me again.|Zindle Peck|gnome tinker|107
I walked the last ten miles, so she wouldn't have to.|Torva|half-orc messenger|28
Large, warm, and utterly without ambition. We suit each other.|Ambrose Kell|half-elf scholar|68`],
  ['cart carriage chariot wagon sled saddle saddlebag bit-and-bridle feed stabling rowboat galley keelboat longship ship warship', `
Are we there yet? Are we there yet? Are we—|Fonkin Beren|gnome passenger|11
That squeak? That's how you know it's working.|Cade Goodbarrel|halfling peddler|70
It's nine days to Harrowgate by the high road, or five by the low road, or never, if you take Eldeth's shortcut.|Marga Torunn|dwarf teamster|192
sold saddle. kept horse. have made mistake|Shump|half-orc scout|22
Best view in the world, that, the backs of two ears and an open road.|Kerra Voss|human courier|31
Left a bit. Left. LEFT. Never mind, we'll buy them a new fence.|Clem Harkaway|human driver|39
Is that wheel meant to be overtaking us?|Biddy Sorrell|halfling merchant|54
I was sick over one side, then the other. I'm nothing if not fair.|Dagmar Flint|dwarf passenger|103
You get to know a person, sharing a seat for nine hundred miles. I don't recommend it.|Sunniva Hale|human trader|37
fast going down. no going up|Bonk|goblin driver|20
She creaks, she leaks, she's never once let me down.|Marisol Tarn|half-elf skipper|62
Everything we owned fitted in the back, with room for the dog.|Hannah Weald|human settler|29
Brakes? You didn't say you wanted brakes.|Cog Fizzlebang|gnome wheelwright|131
Room for one more. There's always room for one more.|Olin Farrow|goliath carter|44
Whose idea was it to let the bard steer?|Vashara|dragonborn guard|38`],
  // Everyday gear
  ['rope chain climbers-kit piton grappling-hook pole ladder block-and-tackle ram crowbar spike', `
"Have we got rope?" "You said YOU had rope." "I said we SHOULD have rope."|Andry Hollow|human delver|36
Over, under, round the tree and back down the rabbit hole. Or is it round the rabbit?|Lorilla Brushgather|halfling explorer|34
Tied one end to me and the other end to Kuori, which was a fine idea right up until Kuori jumped.|Ravinn Tunnelspar|dwarf spelunker|149
Don't look down. I looked down. Don't look down.|Imsa|goliath climber|30
Take it. You'll laugh at me now, and then one day, at the bottom of something...|Erevan|elf pathfinder|333
Trust the knot. Check the knot. Then trust the knot.|Signy Cragfast|goliath guide|42
Too short. By about one Kevin.|Bartle Sump|human delver|35
Never leave home without it. Never come home with all of it.|Hazel Tumbleweed|halfling explorer|63
Who cut it? No, really, who cut it? I only want to talk.|Yorick Vane|half-elf climber|47
It held. That's my whole story. It held.|Nella Birch|human miner|26
tie goblin to goblin. now all goblin fall|Wort|goblin climber|15
"Is it secure?" "It's secured to something."|Fargrim Tunnelwise|dwarf delver|184
Up is a choice. Down is a certainty.|Ashwyn|elf mountaineer|236
It's amazing how brave you are with a good grip.|Clover Pip|gnome spelunker|58
I lowered him gently, and I didn't let go until long after.|Rurika Stone|goliath mourner|51`],
  ['torch lamp lantern candle tinderbox', `
Who's there?|Pip Ferrow|human torchbearer|16
Down in the deep galleries we'd leave one burning for whoever was still coming home. Some nights we left it burning quite a while.|Mardred Torunn|dwarf tunnel guard|137
I can see perfectly well in the dark, thank you, I just want to know what's touching my leg.|Bryseis|tiefling tomb robber|39
On your left, some bones. On your right, more bones. Mind the bones.|Erky Timbers|gnome guide|212
Moths, moths, moths, moths, moths.|Seraphina Tealeaf|halfling watchwoman|50
Oh, good, light. Oh, no, spiders.|Ellis Tarn|human delver|22
Hold it higher. Now lower. Now put it out, put it out, put it OUT.|Sefa Quick|halfling burglar|29
My nose itched. That's how I lost the beard.|Gromm Sootbeard|dwarf miner|126
The dark isn't empty, you know. It's just shy.|Umbriel|tiefling hermit|73
One hour each. So stop telling stories and walk.|Joan Harrick|human guide|49
warm! warm! warm! HOT|Fip|kobold torchbearer|10
Mother left one in the window. I saw it from the ridge, and I ran.|Eamon Rush|human soldier|20
Smells of fish. It's the oil. Mostly it's the oil.|Bettina Marl|gnome lampmaker|94
Moonlight is free, but it never comes when it's called.|Laurelith|elf wanderer|480
Three left. Two if we want to see the exit.|Garrim|half-orc scout|34`],
  ['pack backpack kit', `
It's at the bottom. It's always at the bottom. Hold these. And this. And could you hold...|Hector Lowe|human adventurer|26
I packed for my grandson the morning he left, and I put a honey cake down at the very bottom, where he'd find it when it mattered.|Vondal Lutgehr|dwarf outfitter|203
What do you mean, "you were supposed to bring the food"?|Therastor|tiefling rogue|28
A list! I made a list! Where did I pack the list?|Verna Highhill|halfling adventurer|32
bear took mine. bear is now better equipped than I am|Carlin Nackle|gnome trapper|85
The strap broke. The strap always breaks. It waits for the river.|Ivo Marsh|human porter|38
Who packed four spoons and no water?|Hanneke Dell|human guide|44
Heavy in the morning, empty by night. Like my uncle.|Nob Tanglefoot|halfling hiker|27
Pack it, unpack half, then leave a third of what's left. Now you're ready.|Yngvar Snowpeak|goliath mountaineer|57
i carry snacks. snacks carry me|Grizz|goblin porter|18
"What have you got in there?" "Just the essentials." "Is that a trombone?"|Lute Corrigan|half-elf traveler|36
It still smells of her campfires.|Thorfinna Ashvale|dwarf widow|211
There's a spare one of everything, except common sense.|Matron Edie Purl|human outfitter|65
I've crossed the world with less. I complained more.|Galathil|elf vagabond|520
Sat on the pie.|Tuppence Gearhart|gnome courier|40`],
  ['tent bedroll blanket ration waterskin mess-kit soap fishing-tackle cooks-utensils', `
Best stew I ever ate was in a ditch, in the rain, with half the company singing and the other half too tired to stop them.|Old Tam Brack|human ranger|69
Chew. Keep chewing. No, you're not done.|Bell Greenbottle|halfling cook|56
Feather beds, silk sheets, a fountain in the room, and I lay awake all night missing the crickets.|Peren|half-elf envoy|91
Is that a root? There's a root. There is always, ALWAYS a root.|Ostrik|goliath nomad|44
you're supposed to take the wrapper OFF?|Snib|kobold camp guard|9
It leaks in one place. The place is wherever I am.|Morris Dunnock|human scout|33
Home is wherever I've stopped swearing at the poles.|Hildegund Tarn|dwarf ranger|140
Who snores like that? WHO?|Elowen|elf ranger|188
Still warm on her side when I woke. She'd gone to put the kettle on.|Benedict Alloway|human traveler|58
Leather, or supper? Both. The answer is both.|Molly Hearthstone|halfling cook|48
bear also like tent. we share|Throg|half-orc camper|26
I've slept in palaces. You can't hear the owls.|Prince Emeric Vaul|human runaway|17
Don't touch the sides! Don't touch the... there. Now it's raining indoors.|Tinker Moffat|gnome camper|99
Two days of rain, one deck of cards, and we came out sworn enemies.|Sorrel Vane|tiefling scout|30
The stars were better, but the stars don't keep out weasels.|Kaleth|dragonborn wanderer|45`],
  ['tool supplie dice dragonchess card three-dragon-ante abacus scale magnifying-glass spyglass hourglass sealing-wax mirror bell whistle whetstone shovel pick', `
Measure twice, cut once, swear, go and buy more wood.|Flint Ungart|dwarf carpenter|244
It's for oysters, officer.|Quick Nell|human thief|24
Tick, tick, tick. There! Did you hear it? No? Come back tomorrow and listen again.|Gimble Raulnor|gnome clockmaker|356
made a chair!!! do not sit on chair|Ovak|half-orc apprentice|19
My father's hands wore a groove in the handle, and lately I've noticed that mine fit it.|Mindartis|half-elf artisan|63
Righty tighty. Your other righty.|Sprig Cogsworth|gnome mechanic|112
I borrowed it in spring. Which spring? That's not important.|Dale Furrow|human neighbor|41
A poor workman blames these. So do I.|Hamish Thole|dwarf carpenter|152
You wouldn't believe what people will do to win a pig.|Dot Barleyfoot|halfling gambler|60
Don't touch it, I've got it just how I like it.|Orsolya Reed|human artisan|54
what it do? ...what ELSE it do?|Spanner|goblin tinker|17
Click, whirr, ping. The ping is new.|Fidget Brassbottom|gnome clockmaker|203
Slow hands, good work. Fast hands, long apology.|Ilmarin|elf craftsman|366
She left me the shop, the debts, and this. I'd have taken just this.|Rolf Kestrel|human craftsman|28
"Is it broken?" "It's resting."|Mikka|half-orc repairer|31`],
  ['ink paper parchment pen map case-map', `
Here be... what does that say? Dragons? Drains? It matters rather a lot.|Duvamil Ningel|gnome cartographer|94
Dear Mother, the food is bad, the boots are worse, and I am quite well. Please don't sell my bed.|Davin Sable|human soldier|19
I, the undersigned, being of sound mind and mostly sound body, do hereby leave everything to the cat.|Corrin Tosscobble|halfling notary|78
Whole cities are gone now, but for a line or two I happened to write down because the evening was dull.|Enialis|elf chronicler|688
How many S's in "assassinated"?|Surina|dragonborn herald|35
Blot. Blot! Oh, that's the treaty.|Ambrosius Fleck|gnome clerk|145
North is up. Unless you're lost, and then it's anyone's guess.|Freya Moorland|human pathfinder|36
I wrote her a poem. She corrected it.|Hugo Vantreight|half-elf romantic|24
It says "here." Here where? HERE WHERE?|Bosk Hammertoe|dwarf treasure hunter|168
Never sign anything longer than your arm.|Lorenz Fitch|tiefling lawyer|52
i draw horse. everyone say nice dog|Pib|kobold artist|12
All the letters came back unopened. I keep them in order.|Emmeline Shore|human widow|69
My spelling is creative, and my creditors are confused.|Taggart Moss|halfling bookkeeper|43
That smudge? That's a mountain range. We think.|Celenion|elf cartographer|329
If I don't come back, burn the third drawer.|Agent Roe Carver|human spy|40`],
  ['clothe costume vestment', `
Darling, if they're looking at the coat, they're not looking at the hands.|Ekemon|tiefling dandy|27
Four weddings, two trials and a goat.|Fitch Ambrose|human bard|38
Stand up straight. Tuck that in. Where's your knife? There's a good boy. Now go and make your grandmother proud.|Lavinia Leagallow|halfling matriarch|98
In my day sleeves were longer, summers were warmer, and people had the decency to challenge you to a duel in writing.|Bethrynna|elf dressmaker|580
Got it in goliath?|Lo-Kag|goliath bodyguard|29
Does it come in "not bloodstained"?|Lysette Fairweather|human noble|25
I've been thrown out of better places in worse outfits.|Dashiell Crook|half-elf gambler|37
Pockets! It's got POCKETS!|Marigold Bramblewick|halfling adventurer|31
It itches in the one place you can't scratch in front of a queen.|Sir Osbert Lyle|human knight|48
This was my fighting shirt. This was my dancing shirt. It's been a long life.|Hjalmar Goldbeard|dwarf retiree|294
big hat = important. i have biggest hat|Zog|goblin chief|22
Blend in, they said. In a village of six people.|Nyxara|tiefling spy|28
My mother sewed every stitch, and she hid a coin in the hem.|Tolliver Reed|human traveler|19
Tuck, pin, smile, lie.|Fabrizia Lunt|gnome actress|74
Black hides everything except the crumbs.|Vesryn|elf undertaker|417`],
  ['caltrop ball-bearing trap hunting-trap manacle lock', `
Nobody move. I dropped some. I don't know how many.|Garret Thorngage|halfling trapper|38
He came round the corner at a dead sprint, cloak billowing, laughing at us, and I will treasure the next four seconds until I die.|Captain Ives Marlow|human road warden|45
Click. That was a click. Was that you or was that—|Rieta|tiefling outlaw|32
Seven, eight... watch closely now, ladies and gentlemen... eight... nearly... has anyone got the key?|Lamlis|half-elf escape artist|59
I never liked using them. I liked what was following us a good deal less.|Darrak Gorunn|dwarf sapper|125
Shoes. Always wear shoes. Ask me how I know.|Fulk Pepperidge|human night watchman|45
That'll slow him down. That's... that's slowed me down.|Tippy Underbrook|halfling thief|26
It was open when I got here, officer.|Sly Merrick|human burglar|39
Snap! Got my own hat. Again.|Ulf Beartrap|dwarf hunter|131
Nobody ever thanks you for the trap they didn't step in.|Greta Holm|human warden|56
is for foot? i thought is candy|Chik|kobold trapper|9
Any lock is just a riddle with a short temper.|Vesper Nyle|gnome locksmith|115
They held me for a year. I wear one on my belt now, open.|Rhaska|half-orc freedwoman|34
"Where did you leave them?" "On the floor." "WHERE on the floor?"|Imogen Vance|half-elf rogue|32
Patience, and a bit of cheese.|Aldwin Moor|human trapper|67`],
  ['sprig totem emblem reliquary censer incense alms-box', `
I don't know if anyone was listening. I only know I stopped being afraid.|Mother Alys Thorne|human priest|74
BEGONE! Begone? Oh, it's working, it's actually working, BEGONE!|Nala|dragonborn acolyte|18
Moss, moonlight, a little patience.|Laucian|elf druid|419
Technically I'm not religious, but technically neither was the skeleton, and one of us had to start.|Jebeddo Scheppen|gnome conjurer|82
All through the siege she kept it lit, and when they asked her how, she said she'd simply never got round to letting it go out.|Kristryd Dankil|dwarf cleric|228
Smells like my grandmother's house, if she'd also hunted vampires.|Tabitha Rowe|human acolyte|21
I shook it at him. He said, "Is that supposed to do something?" Then it did something.|Brother Hamlin|halfling friar|50
It isn't the thing itself. It's the hand that holds it.|Mother Ragnhild|dwarf priestess|247
You're holding it upside down. The gods will manage.|Deacon Fulbert Ames|human priest|61
A-CHOO! Amen.|Novice Crispin|human novice|14
god live in here? hello god|Mup|goblin convert|11
I asked for a sign. It rolled off the table and hit my foot.|Zinnara|tiefling pilgrim|29
Carved from the tree I was named under. It fell the year I left.|Oakheart Fenn|elf druid|333
We sang until the candles gave out, and then we sang in the dark.|Sorveth|dragonborn chorister|42
One copper for the poor. Two if you've sinned. You look like a two.|Sister Bridget Coyle|human almoner|58`],
  ['barrel basket bottle bucket chest flask jug pot pouch sack vial tankard bag case', `
Is it empty? Shake it. Is it... it growled. Put it down.|Ellyjobell Turen|gnome peddler|131
Day and a half in there, with a wheel of cheese and a very chatty rat. I've had worse holidays.|Kithri Goodbarrel|halfling stowaway|21
There's a thumbprint in the clay near the base. That's hers. She was four.|Thia|elf potter|345
What's in it? Nothing. Why are you sweating? I'm not.|Bruenna Hollis|human smuggler|42
Fill it to the top. That's not the top. That's STILL not the top.|Adrik Frostbeard|dwarf brewer|167
Don't stand downhill of it.|Jock Millhouse|human drayman|46
Holds twelve apples or one determined halfling.|Bodo Sackville|halfling smuggler|28
Finders, keepers. Openers, weepers.|Maeve Rusk|human scavenger|35
There was a note in the bottom. "Good luck," it said. That's all.|Tarquin Vale|half-elf traveler|50
Mine's the one with the dent. They've all got dents? Then they're all mine.|Hogarth Deepcellar|dwarf brewer|178
i live here now. knock first|Skub|goblin squatter|14
It's got a false bottom. So has my story.|Inez Calloway|human smuggler|33
We buried ours under the apple tree, with one toy each.|Lindle Brightwater|gnome grandmother|302
Waterproof! Well, water-shy.|Pascoe Trill|halfling peddler|40
"What's rattling?" "Nothing you'd miss." "Is it my teeth?"|Vorla|half-orc sailor|44`],
];

// Anything the words miss
const MAGIC = `
Fascinating! It bit me. Fascinating!|Kellen Daergel|gnome researcher|190
There was a note with it, but the note only said "sorry."|Edric Vane|human explorer|43
It belonged to a queen, then a thief, then a queen who'd been a thief, and then my cousin won it at dice, and now it's yours, if you like.|Diesa Strakeln|dwarf antiquarian|254
What does this button do—|Zevran|tiefling treasure hunter|31
I dreamed of it for thirty years before I found it. It was smaller in the dream.|Nelaerin|elf seer|572
Shh. It's sleeping.|Dee Greenbottle|halfling tomb robber|27
It hums when it's happy. It hasn't hummed since Tuesday.|Petronella Wisp|gnome collector|138
Nobody's told it the war is over.|Ferdinand Aske|human veteran|72
I paid too much, and it was worth it, and I'd never tell the seller.|Hollis Greenbriar|halfling collector|47
Hot. Cold. Hot. Make up your mind.|Skaldi Runebeard|dwarf tester|164
It chose me. I was the only one in the room, but still.|Leander Cross|human adventurer|23
glow = good. glow and scream = less good|Zazz|goblin researcher|19
Ask it nicely.|Elenwen|elf enchanter|509
"Is it cursed?" "Define cursed." "That's a yes."|Mordecai Finch|tiefling dealer|39
It got me home. I never learned how, and I never asked.|Brunna Skarn|goliath explorer|30
Leave it covered at night. It's kinder for both of you.|Hesper Lyle|human caretaker|60`;
const GEAR = `
Can't talk now, holding up the ceiling with it.|Brocc Garrick|gnome handyman|108
You'll want two of those.|Wilhelm Stroud|human quartermaster|59
Same one my grandfather carried, apart from the handle, and the other bit, and I suppose the middle...|Morgran Ironfist|dwarf trader|171
Everyone dreams about the sword. Nobody dreams about this, and yet who do they come crying to?|Jillian Highhill|halfling shopkeeper|65
Hm? Oh, that. I couldn't possibly part with that.|Anastrianna|elf steward|305
good thing. hit wasp with it|Feng|half-orc laborer|33
You'll laugh, until you need it.|Constance Bray|human outfitter|54
Mine has outlived two marriages.|Durgin Clay|dwarf traveler|187
It broke the day after I praised it. Say nothing.|Milo Turnberry|halfling farmer|42
Lend it out and you'll never see it again. That's how I got this one.|Rosco Pratt|human laborer|37
Not much to look at. Nor am I. We get the job done.|Bertha Krull|half-orc cook|49
i have two. you have none. we negotiate|Jib|goblin trader|16
Buy the good one once, or the cheap one every spring.|Emeric Stone|human peddler|63
Legends never mention who carried the supplies.|Celorfin|elf porter|275
Oh, THAT'S what it's for.|Wizzby Tock|gnome scholar|120
Plain things last. I've buried a lot of fancy ones.|Hrafna|goliath elder|78`;

export interface Quote { text: string; by: string }
const parse = (block: string): Quote[] =>
  block.trim().split('\n').map((line) => {
    const [words, name, who, age] = line.split('|');
    return { text: `“${words}”`, by: `— ${name}, ${who}, aged ${age}` };
  });

export const ALL_QUOTES = [...GROUPS.map(([, block]) => block), MAGIC, GEAR].map(parse);

/** Everything someone might say about this item. */
export function quotesFor(item: Pick<SrdItem, 'key' | 'source'>): Quote[] {
  const index = item.key.slice(item.key.indexOf(':') + 1);
  const named = (words: string) => new RegExp(`(^|-)(${words.replaceAll(' ', '|')})s?(-|$)`).test(index);
  return parse(GROUPS.find(([words]) => named(words))?.[1] ?? (item.source === 'magic-items' ? MAGIC : GEAR));
}
const SAID = 'quartermaster-said';
/** One this browser hasn't used lately, so cards for the same item don't repeat until they have to. */
export function randomQuote(item: Pick<SrdItem, 'key' | 'source'>): Quote {
  let said: string[] = [];
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SAID) ?? '[]');
    if (Array.isArray(saved)) said = saved;
  } catch { /* Private browsing: quotes may repeat sooner */ }
  const all = quotesFor(item);
  const lastSaid = (q: Quote) => said.lastIndexOf(q.text);
  const oldest = Math.min(...all.map(lastSaid));
  const fresh = all.filter((q) => lastSaid(q) === oldest);
  const quote = fresh[Math.floor(Math.random() * fresh.length)];
  try {
    localStorage.setItem(SAID, JSON.stringify([...said.filter((t) => t !== quote.text), quote.text].slice(-400)));
  } catch { /* As above */ }
  return quote;
}
