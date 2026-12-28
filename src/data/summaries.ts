/**
 * Short versions of the item descriptions that run over 100 words, for the cards.
 * The shop's item details always show the full rules.
 * `BOTH` holds wording that is true in both rulesets; E14 and E24 win where the rules differ.
 */
const GATE = 'Never put it inside a Bag of Holding, Portable Hole or similar space: both items are destroyed and everyone within 10 feet is pulled into the Astral Plane.';
const WAND = 'Regains 1d6 + 1 charges at dawn. If you spend the last charge, roll a d20: on a 1 the wand is destroyed.';

const figurine = (what: string) =>
  `Speak the command word as an action and throw this statuette within 60 feet to bring it to life. The creature is friendly, understands you and obeys your spoken commands. It turns back when its time is up, at 0 hit points, or when you touch it and repeat the word.\n${what}`;
const ioun = (what: string) =>
  `Toss this stone into the air as an action and it orbits your head. Taking it from you needs a hit against AC 24 or a DC 24 Dexterity (Acrobatics) check. You can seize and stow it as an action.\n${what}`;
const scaleMail = (color: string, type: string) =>
  `Armor made from the scales of a ${color} dragon. You gain +1 to AC, resistance to ${type} damage, and advantage on saves against dragons' Frightful Presence and breath weapons.\nOnce per dawn, as an action, you can sense the distance and direction to the closest ${color} dragon within 30 miles.`;
const golem = (type: string, days: number, cost: string) =>
  `A tome for building ${type} golem. You need at least two 5th-level spell slots to use it; anyone else who tries to read it takes 6d6 psychic damage.\nThe work takes ${days} days with no interruption and ${cost} gp in supplies. The book then burns up, and its ashes bring the golem to life under your command.`;
const tricks = (color: string, beasts: string) =>
  `As an action, pull a fuzzy object from this ${color} bag and throw it up to 20 feet. It becomes a random beast (d8): ${beasts}.\nThe beast is friendly, and you command it as a bonus action. It vanishes at dawn or at 0 hit points. Three pulls per dawn.`;
const scroll = (level: string, dc: number, attack: number, copy: number) =>
  `Holds one spell of ${level} level (save DC ${dc}, attack +${attack}). If the spell is on your class's list you can cast it with no material components, and the scroll then crumbles to dust. If it is of a higher level than you can cast, first pass a DC ${copy} check with your spellcasting ability or the spell is lost.\nA wizard can try to copy a wizard spell from it: DC ${copy} Intelligence (Arcana). The scroll is destroyed either way.`;
const valhalla = (metal: string) =>
  `Blow this ${metal} horn as a Magic action to call warrior spirits from Ysgard within 60 feet of you. They use the Berserker stat block, can't be charmed or frightened, and stay for 1 hour or until they drop to 0 Hit Points.\nMeet the horn's requirement and they follow your commands. Otherwise they attack you. Usable once every 7 days.`;
const element = (name: string, now: string, later: string) =>
  `You have advantage on attacks against ${name} elementals, and they have disadvantage against you. You ${now}.\nThe ring has 5 charges and regains 1d4 + 1 at dawn. Spend 2 to cast dominate monster on ${name === 'air' || name === 'earth' ? 'an' : 'a'} ${name} elemental (save DC 17).\nHelp slay ${name === 'air' || name === 'earth' ? 'an' : 'a'} ${name} elemental while attuned and you also gain ${later}.`;

const BOTH: Record<string, string> = {
  'armor-of-vulnerability':
    'You have resistance to one of bludgeoning, piercing or slashing damage, chosen by the GM or at random.\nCursed: attuning to this armor curses you, and taking it off does not help. Until remove curse or similar magic frees you, you are vulnerable to the other two damage types. Only identify or attunement reveals the curse.',
  'bag-of-devouring':
    'This looks like a Bag of Holding but is the mouth of a giant creature from another dimension. Animal or plant matter placed inside is eaten. Anyone reaching in has a 50% chance of being pulled in, and is devoured if they start a turn inside. Escaping takes a DC 15 Strength check; being pulled out by a friend takes DC 20.\nIt can hold a cubic foot of objects, but once a day it spits them out on another plane.',
  'bead-of-force':
    'Throw this bead up to 60 feet as an action. It explodes in a 10-foot radius: DC 15 Dexterity save or take 5d4 force damage. A sphere of force then encloses the area for 1 minute. Creatures fully inside that failed are trapped; the rest are pushed out.\nOnly air passes through the wall. Those inside can roll it at half their speed, and it weighs just 1 pound to carry.',
  'broom-of-flying':
    'Stand astride this broom, command it, and it flies at 50 feet. It carries up to 400 pounds, but slows to 30 feet above 200 pounds. It stops hovering when you land.\nYou can also send it alone to a place you know within 1 mile, and call it back while it is within 1 mile of you.',
  'cloak-of-arachnida':
    "While wearing this black silk cloak you have resistance to poison damage and a climbing speed equal to your walking speed, even across ceilings with your hands free. Webs can't catch you and only slow you like difficult terrain.\nOnce per dawn you can cast web (save DC 13), filling twice its normal area.",
  'cloak-of-the-bat':
    'You have advantage on Dexterity (Stealth) checks. In dim light or darkness you can grip the edges of the cloak and fly at 40 feet; let go or enter bright light and you lose that speed.\nOnce per dawn, in dim light or darkness, you can cast polymorph on yourself to become a bat, keeping your Intelligence, Wisdom and Charisma.',
  'cubic-gate':
    'Each side of this 3-inch cube is keyed to a different plane, one of them the Material Plane. It has 3 charges and regains 1d3 at dawn.\nAs an action, spend 1 charge: press a side once to cast gate to its plane, or twice to cast plane shift and send the targets there.',
  'dancing-sword':
    'As a bonus action, toss this sword into the air. It flies up to 30 feet and attacks a creature within 5 feet of it, using your attack roll and ability modifier. On later turns, a bonus action moves it up to 30 feet and attacks again.\nAfter its fourth attack it returns to your hand. It drops if you move more than 30 feet away.',
  'dimensional-shackles':
    'As an action, place these on an incapacitated creature of Small to Large size. While bound, it cannot teleport or travel to another plane, though it can still walk through a portal.\nYou and anyone you name can remove them as an action. Once every 30 days the prisoner can try a DC 30 Strength (Athletics) check to break free, which destroys the shackles.',
  'iron-flask':
    'As an action, target a creature within 60 feet that is native to another plane. It must succeed on a DC 17 Wisdom save or be trapped in the flask. A creature trapped before has advantage. The flask holds one creature, which does not age or need food or air.\nOpen it as an action to release the creature, which obeys you for 1 hour and then acts as it pleases. A newly found flask may already be occupied.',
  'mirror-of-life-trapping':
    'Hang this 4-foot mirror and speak its command word within 5 feet to activate it. Any other creature within 30 feet that sees its reflection must succeed on a DC 15 Charisma save or be trapped, with its gear, in one of twelve foggy cells. Knowing what the mirror does gives advantage.\nYou can talk with a prisoner or release one as an action. A thirteenth prisoner frees one at random. Breaking the mirror (AC 11, 10 hit points) frees them all.',
  'necklace-of-prayer-beads':
    "This necklace has 1d4 + 2 magic beads. While wearing it, you can cast a bead's spell as a bonus action, using your spell save DC. Each bead works once per dawn, and loses its magic if removed from the necklace.\nThe GM picks or rolls each bead's type: blessing, curing, favor, smiting, summons or wind walking.",
  oathbow:
    'Nock an arrow and it whispers, "Swift defeat to my enemies." Say "Swift death to you who have wronged me" as you shoot, and your target becomes your sworn enemy until it dies or for 7 days.\nAgainst that enemy you have advantage, ignore cover short of total cover and long range, and deal an extra 3d6 piercing damage. Until it dies, you have disadvantage with all other weapons. After it dies, choose a new one from the next dawn.',
  'ring-of-djinni-summoning':
    'As an action, summon a particular djinni within 120 feet. It is friendly and obeys your commands for as long as you concentrate, up to 1 hour. Without orders it only defends itself.\nOnce it leaves, you cannot summon it again for 24 hours. If the djinni dies, the ring loses its magic.',
  'ring-of-mind-shielding':
    'Magic cannot read your thoughts, tell whether you are lying, or learn your alignment or creature type. Others can reach you by telepathy only if you allow it. As an action you can make the ring invisible.\nIf you die wearing it, your soul may move into the ring, where you can speak telepathically with whoever wears it next. They cannot make you stop.',
  'ring-of-spell-storing':
    'Stores up to 5 levels of spells. Any creature can cast a spell of 1st through 5th level into it by touching the ring as they cast. If there is no room, the spell is wasted.\nWhile wearing it you can cast any stored spell, using the original caster\'s slot level, save DC, attack bonus and ability. That frees the space. A newly found ring holds 1d6 − 1 levels.',
  'ring-of-the-ram':
    "Has 3 charges and regains 1d3 at dawn. As an action, spend 1 to 3 charges to send a ghostly ram's head at a creature within 60 feet (+7 to hit). Each charge deals 2d10 force damage and pushes the target 5 feet.\nOr use the charges to break an unattended object within 60 feet, with a Strength check at +5 per charge.",
  'robe-of-scintillating-colors':
    'Has 3 charges and regains 1d3 at dawn. As an action, spend 1 charge to blaze with shifting colors until the end of your next turn. You shed bright light for 30 feet, and creatures that can see you have disadvantage on attacks against you.\nCreatures in the bright light that can see you must succeed on a DC 15 Wisdom save or be stunned until it ends.',
  'robe-of-stars':
    'You gain +1 to saving throws. As an action, pull off one of the six large stars to cast magic missile at 5th level. 1d6 used stars return each dusk.\nYou can also use an action to enter the Astral Plane with everything you carry, and another to return to where you were.',
  'robe-of-useful-items':
    'As an action, pull a cloth patch from this robe and it becomes the real thing. There are two each of dagger, lit bullseye lantern, mirror, pole, rope and sack.\nIt also has 4d4 other patches chosen by the GM or at random, such as a bag of 100 gp, a ladder, a rowboat, a riding horse, two mastiffs, healing potions or a window. With no patches left it is an ordinary garment.',
  'rod-of-absorption':
    'As a reaction, absorb a spell that targets only you. It has no effect, and its levels are stored in the rod.\nIf you are a spellcaster, you can spend stored levels in place of a spell slot, up to 5th level and no higher than your own slots. The rod can absorb 50 levels in its lifetime; once those are used up it is no longer magical. A new rod usually holds 1d10 levels.',
  'rod-of-security':
    'As an action, take yourself and up to 199 willing creatures you can see to a paradise you imagine, with food and water for all. Each hour there heals you as if you had spent a Hit Die, and nobody ages.\nYou can stay for 200 days divided by the number of visitors. Then everyone returns to where they were. Nothing from the paradise can leave it. Usable again after 10 days.',
  'rope-of-climbing':
    'This 60-foot rope holds 3,000 pounds. On your command, the far end moves 10 feet a turn toward wherever you choose. It can also fasten, unfasten, knot, unknot or coil itself.\nKnotted, it is 50 feet long and gives advantage on checks to climb it. It has AC 20 and 20 hit points, and regains 1 every 5 minutes unless it is destroyed.',
  'rope-of-entanglement':
    'Hold one end of this 30-foot rope and command it as an action: the other end darts at a creature within 20 feet, which must succeed on a DC 15 Dexterity save or be restrained. You can release it as a bonus action.\nThe target can use an action to escape with a DC 15 Strength or Dexterity check. The rope has AC 20 and 20 hit points, and regains 1 every 5 minutes.',
  'staff-of-charming':
    'While holding this staff, spend 1 of its 10 charges to cast charm person, command or comprehend languages.\nOnce per dawn, turn a failed save against an enchantment that targets only you into a success. When you succeed on such a save, you can use your reaction and 1 charge to turn the spell back on its caster. Regains 1d8 + 2 charges at dawn; spending the last one risks the staff on a d20 roll of 1.',
  'sun-blade':
    'This hilt grows a blade of pure radiance as a bonus action. It works as a longsword with finesse, and proficiency with shortswords or longswords is enough. You gain +2 to attack and damage, it deals radiant damage, and undead take an extra 1d8.\nThe blade sheds sunlight: bright for 15 feet and dim for 15 more. As an action you can change each by 5 feet, between 10 and 30.',
  'wand-of-enemy-detection': `Has 7 charges. As an action, spend 1 and for the next minute you know the direction, but not the distance, of the nearest hostile creature within 60 feet. It senses enemies that are ethereal, invisible, disguised or hidden. The effect ends if you stop holding the wand.\n${WAND}`,
  'wand-of-paralysis': `Has 7 charges. As an action, spend 1 to fire a thin blue ray at a creature within 60 feet. It must succeed on a DC 15 Constitution save or be paralyzed for 1 minute, repeating the save at the end of each of its turns.\n${WAND}`,
  'well-of-many-worlds':
    'Unfold this silky black cloth on a solid surface as an action and it becomes a 6-foot, two-way portal to another world or plane. The GM decides where it leads each time.\nFold it up as an action to close it. After opening a portal, it cannot open another for 1d8 hours.',
};

const E14: Record<string, string> = {
  'apparatus-of-the-crab':
    'A sealed iron barrel weighing 500 pounds, until someone finds the hidden catch (DC 20 Investigation). Two Medium creatures fit inside, and ten levers turn it into a giant mechanical lobster.\nAC 20, 200 hit points, walks and swims at 30 feet. Two claws attack at +8 for 2d6 damage, or grapple (escape DC 15). It is watertight, holds 10 hours of air shared between those inside, and is safe to a depth of 900 feet. An action moves up to two levers.',
  'arrow-of-slaying':
    'Made to slay one kind of creature. If a creature of that kind takes damage from the arrow, it must make a DC 17 Constitution save, taking an extra 6d10 piercing damage on a failure or half as much on a success. The arrow then loses its magic.\nSome arrows are narrower than others: dragon slaying, say, or blue dragon slaying.',
  'bag-of-beans':
    'Holds 3d4 dry beans. Dump them out and they explode in a 10-foot radius: 5d4 fire damage, or half with a DC 15 Dexterity save.\nPlant and water a single bean and something strange grows a minute later. It could be a fruit tree of potions, a geyser of beer, a treant, a hungry bulette, a rude statue of you, a mummy lord\'s pyramid or a giant beanstalk.',
  'bag-of-holding': `Much bigger inside: it holds 500 pounds or 64 cubic feet, yet always weighs 15 pounds. Taking an item out is an action. Turned inside out, it spills everything unharmed. Overloaded or torn, it is destroyed and its contents are lost in the Astral Plane.\nIt has 10 minutes of air, shared between those inside. Never put it inside a Handy Haversack, Portable Hole or similar space: both are destroyed and everyone within 10 feet is pulled into the Astral Plane.`,
  'bag-of-tricks-gray': tricks('gray', 'weasel, giant rat, badger, boar, panther, giant badger, dire wolf or giant elk'),
  'bag-of-tricks-rust': tricks('rust', 'rat, owl, mastiff, goat, giant goat, giant boar, lion or brown bear'),
  'bag-of-tricks-tan': tricks('tan', 'jackal, ape, baboon, axe beak, black bear, giant weasel, giant hyena or tiger'),
  'belt-of-dwarvenkind':
    'Your Constitution increases by 2, to a maximum of 20, and you have advantage on Charisma (Persuasion) checks with dwarves.\nIf you are not a dwarf, you also have advantage on saves against poison, resistance to poison damage, and can speak, read and write Dwarvish.\nEach dawn there is a 50% chance you grow a full beard, or a thicker one.',
  'berserker-axe':
    'You gain +1 to attack and damage rolls, and while attuned your hit point maximum rises by 1 per level.\nCursed: you refuse to part with the axe, and have disadvantage with other weapons unless no foe is within 60 feet. When a hostile creature damages you, succeed on a DC 15 Wisdom save or go berserk, attacking whoever is nearest until you can see or hear nobody within 60 feet.',
  'candle-of-invocation':
    'Dedicated to a god and sharing that god\'s alignment. It burns for 4 hours in all, and you can snuff it out and save the rest.\nWithin its 30 feet of dim light, creatures of the same alignment have advantage on attacks, saves and ability checks, and matching clerics and druids can cast prepared 1st-level spells without using slots.\nOr use it up on first lighting to cast gate.',
  'crystal-ball-of-telepathy':
    'While touching this 6-inch crystal ball you can cast scrying (save DC 17).\nWhile scrying, you can speak telepathically with creatures you can see within 30 feet of the sensor. Once per dawn, as an action, you can cast suggestion (save DC 17) on one of them. You need not concentrate on it, but it ends when the scrying does.',
  'cube-of-force':
    'Has 36 charges and regains 1d20 at dawn. As an action, press a face to raise a 15-foot cube of force around you for 1 minute. It moves with you.\nThe face sets what it blocks: gas and fog (1 charge), nonliving matter (2), living matter (3), spells (4) or everything (5). The sixth face switches it off.\nSpells such as disintegrate and wall of fire drain extra charges.',
  'decanter-of-endless-water':
    'As an action, unstop this flask and name how much fresh or salt water pours out: Stream (1 gallon), Fountain (5 gallons) or Geyser (30 gallons, 30 feet long).\nAs a bonus action you can aim the geyser at a creature within 30 feet: DC 13 Strength save or take 1d4 bludgeoning damage and fall prone. It can also knock over or push an object of up to 200 pounds.',
  'deck-of-illusions':
    'A full deck has 34 cards; found decks are often missing some. As an action, throw a random card within 30 feet and a lifelike illusion rises from it, from a goblin to a red dragon. The joker shows you.\nIt can do no harm, and lasts until dispelled or its card is moved. You can move it as an action. Touch reveals the trick, as does a DC 15 Investigation check. Each card works once.',
  'deck-of-many-things':
    'Say how many cards you will draw, then draw them. Each takes effect at once, and any you leave undrawn after an hour fly out by themselves.\nFortune may bring wishes, a level, jewels, a magic weapon or a loyal knight. Ruin may bring a devil\'s hatred, the loss of all your wealth, a duel with death, or your soul locked away far from here. Most decks have 13 cards, some 22.\nAsk your GM before you draw.',
  defender:
    'You gain +3 to attack and damage rolls with this sword.\nThe first time you attack with it on each of your turns, you can move some or all of that bonus to your Armor Class instead: +1 to attacks and +2 to AC, for example. It stays that way until the start of your next turn, as long as you hold the sword.',
  'dragon-scale-mail-black': scaleMail('black', 'acid'),
  'dragon-scale-mail-blue': scaleMail('blue', 'lightning'),
  'dragon-scale-mail-brass': scaleMail('brass', 'fire'),
  'dragon-scale-mail-bronze': scaleMail('bronze', 'lightning'),
  'dragon-scale-mail-copper': scaleMail('copper', 'acid'),
  'dragon-scale-mail-gold': scaleMail('gold', 'fire'),
  'dragon-scale-mail-green': scaleMail('green', 'poison'),
  'dragon-scale-mail-red': scaleMail('red', 'fire'),
  'dragon-scale-mail-silver': scaleMail('silver', 'cold'),
  'dragon-scale-mail-white': scaleMail('white', 'cold'),
  'dust-of-dryness':
    'A packet of 1d6 + 4 pinches. As an action, sprinkle a pinch on water to turn a 15-foot cube of it into a marble-sized pellet that weighs almost nothing. Smash the pellet as an action to let the water out again.\nAn elemental made mostly of water that is exposed to a pinch takes 10d6 necrotic damage, or half with a DC 13 Constitution save.',
  'dust-of-sneezing-and-choking':
    'This looks like dust of disappearance, and even identify says so. There is enough for one use.\nThrow it as an action and you, along with every breathing creature within 30 feet, must succeed on a DC 15 Constitution save or be incapacitated and suffocating while sneezing uncontrollably. Repeat the save at the end of each turn. Lesser restoration also ends it.',
  'efreeti-bottle':
    'Open this brass bottle as an action and an efreeti appears within 30 feet. The first time, the GM rolls to see what happens.\nMost often it serves you for 1 hour and returns to the bottle, up to three times, with a day between openings. A fourth opening sets it free. A tenth of the time it attacks for 5 rounds instead, and a tenth of the time it grants you three wishes.',
  'eversmoking-bottle':
    'As an action, unstop this bottle and thick smoke fills a 60-foot radius, making it heavily obscured. The cloud grows 10 feet a minute, up to 120 feet, for as long as the bottle is open.\nSpeak the command word as an action to close it. The smoke clears after 10 minutes, or sooner in a wind.',
  'feather-token-bird':
    'Toss this token as an action and an enormous, multicolored bird takes its place. It has the statistics of a roc and obeys simple commands, but cannot attack.\nIt carries 500 pounds at 16 miles an hour, up to 144 miles in a day, or 1,000 pounds at half speed. It vanishes after its longest day of flight, at 0 hit points, or when you dismiss it.',
  'feather-token-swan-boat':
    'Touch this token to a body of water at least 60 feet across, as an action, and it becomes a swan-shaped boat 50 feet long and 20 feet wide.\nIt moves by itself at 6 miles an hour on your command and carries up to thirty-two Medium creatures. It lasts 24 hours, or until you dismiss it.',
  'feather-token-whip':
    'Throw this token within 10 feet as an action and it becomes a floating whip. As a bonus action, it attacks a creature within 10 feet of it at +9, dealing 1d6 + 5 force damage. On later turns, a bonus action moves it up to 20 feet and repeats the attack.\nIt lasts 1 hour, or until you dismiss it, are incapacitated or die.',
  'figurine-of-wondrous-power-bronze-griffon': figurine('Bronze griffon: a griffon for up to 6 hours. Usable again after 5 days.'),
  'figurine-of-wondrous-power-ebony-fly': figurine('Ebony fly: a Large giant fly you can ride (AC 11, 19 hit points, flies 60 feet) for up to 12 hours. Usable again after 2 days.'),
  'figurine-of-wondrous-power-golden-lions': figurine('Golden lions: a pair, used one at a time or together. Each is a lion for up to 1 hour. Usable again after 7 days.'),
  'figurine-of-wondrous-power-ivory-goats':
    "Three ivory goats. Throw one within 60 feet as an action and it comes to life, friendly and obedient.\nTraveling: a mount like a riding horse, 24 hours of use, then 7 days' rest.\nTravail: a giant goat for 3 hours, every 30 days.\nTerror: a giant goat to ride for 3 hours, every 15 days. Enemies within 30 feet must pass a DC 15 Wisdom save or be frightened. Its horns come off as a +1 lance and a +2 longsword.",
  'figurine-of-wondrous-power-marble-elephant': figurine('Marble elephant: an elephant for up to 24 hours. Usable again after 7 days.'),
  'figurine-of-wondrous-power-obsidian-steed': figurine(
    'Obsidian steed: a nightmare for up to 24 hours, every 5 days. It fights only to defend itself. If you are good, there is a 10% chance it ignores you, and mounting it then carries you both to Hades.',
  ),
  'figurine-of-wondrous-power-onyx-dog': figurine('Onyx dog: a mastiff for up to 6 hours that speaks Common and sees invisible things within 60 feet. Usable again after 7 days.'),
  'figurine-of-wondrous-power-serpentine-owl': figurine('Serpentine owl: a giant owl for up to 8 hours that can speak with you telepathically anywhere on the same plane. Usable again after 2 days.'),
  'figurine-of-wondrous-power-silver-raven': figurine('Silver raven: a raven for up to 12 hours. Meanwhile you can cast animal messenger on it at will. Usable again after 2 days.'),
  'folding-boat':
    'A 4-pound wooden box that opens to hold small things. One command word unfolds it into a 10-foot boat with oars and a sail, for four Medium creatures. A second makes a 24-foot ship with a deck cabin, for fifteen.\nA third word folds it back into a box, as long as nobody is aboard. Each command is an action.',
  'gem-of-brightness':
    'Has 50 charges. As an action, speak a command word:\nLight: bright for 30 feet and dim for 30 more, free of charge.\nBeam (1 charge): one creature within 60 feet must succeed on a DC 15 Constitution save or be blinded for 1 minute, repeating the save each turn.\nFlare (5 charges): the same for everyone in a 30-foot cone.\nWith no charges left, it is a plain jewel worth 50 gp.',
  'hammer-of-thunderbolts':
    'You gain +1 to attack and damage rolls. To attune, you must be wearing a belt of giant strength and gauntlets of ogre power. You then gain +4 Strength (to a maximum of 30), and a roll of 20 against a giant means a DC 17 Constitution save or death.\nWhile attuned, spend 1 of its 5 charges to hurl it up to 60 feet. On a hit, everyone within 30 feet of the target must pass a DC 17 Constitution save or be stunned until the end of your next turn.',
  'handy-haversack': `The middle pouch of this backpack holds 80 pounds or 8 cubic feet, and each side pouch 20 pounds or 2 cubic feet. It always weighs 5 pounds. Taking an item out is an action, and the one you want is always on top.\nOverloaded or torn, it is destroyed and its contents are lost. ${GATE}`,
  'helm-of-brilliance':
    'Set with diamonds, rubies, fire opals and opals. As an action, use up a gem to cast a spell (save DC 18): daylight (opal), fireball (fire opal), wall of fire (ruby) or prismatic spray (diamond).\nWith a diamond left, undead within 30 feet take 1d6 radiant damage a turn. With a ruby, you resist fire. With a fire opal, you can set your weapon ablaze for an extra 1d6 fire damage.\nFailing a save against a fire spell can make it explode.',
  'helm-of-telepathy':
    'As an action, cast detect thoughts (save DC 13). While you concentrate on it, you can use a bonus action to send a telepathic message to the creature you are focused on, and it can answer as a bonus action.\nOnce per dawn, as an action, you can also cast suggestion (save DC 13) on that creature.',
  'horn-of-blasting':
    'As an action, blow a blast in a 30-foot cone, heard 600 feet away. Each creature makes a DC 15 Constitution save: 5d6 thunder damage and deafened for 1 minute, or half damage on a success. Glass and crystal have disadvantage and take 10d6.\nEach use has a 20% chance of making the horn explode, dealing 10d6 fire damage to you and destroying it.',
  'hunting-trap':
    'Set this steel-jawed trap as an action and chain it to something solid. A creature that steps on the plate must succeed on a DC 13 Dexterity save or take 1d4 piercing damage and stop moving. It is then held to the length of the chain, usually 3 feet.\nA DC 13 Strength check as an action frees it. Each failure deals 1 piercing damage.',
  'instant-fortress':
    'As an action, this 1-inch cube grows into an adamantine tower, 20 feet on a side and 30 feet high, with two floors, arrow slits, a battlement and a door that opens only for you. Creatures in the space take 10d10 bludgeoning damage, or half with a DC 15 Dexterity save, and are pushed out.\nThe roof, door and each wall have 100 hit points, and only a wish repairs them. It shrinks again on command when empty.',
  'ioun-stone-of-absorption': ioun('Pale lavender: use your reaction to cancel a spell of 4th level or lower that targets only you. It burns out after canceling 20 levels of spells.'),
  'ioun-stone-of-agility': ioun('Deep red: your Dexterity increases by 2, to a maximum of 20.'),
  'ioun-stone-of-awareness': ioun("Dark blue: you can't be surprised."),
  'ioun-stone-of-fortitude': ioun('Pink: your Constitution increases by 2, to a maximum of 20.'),
  'ioun-stone-of-greater-absorption': ioun('Lavender and green: use your reaction to cancel a spell of 8th level or lower that targets only you. It burns out after canceling 50 levels of spells.'),
  'ioun-stone-of-insight': ioun('Incandescent blue: your Wisdom increases by 2, to a maximum of 20.'),
  'ioun-stone-of-intellect': ioun('Scarlet and blue: your Intelligence increases by 2, to a maximum of 20.'),
  'ioun-stone-of-leadership': ioun('Pink and green: your Charisma increases by 2, to a maximum of 20.'),
  'ioun-stone-of-mastery': ioun('Pale green: your proficiency bonus increases by 1.'),
  'ioun-stone-of-protection': ioun('Dusty rose: you gain +1 to AC.'),
  'ioun-stone-of-regeneration': ioun('Pearly white: you regain 15 hit points at the end of each hour, as long as you have at least 1.'),
  'ioun-stone-of-reserve': ioun('Vibrant purple: stores up to 3 levels of spells. Anyone can cast a spell of 1st to 3rd level into it by touch, and you can cast what it holds, using the original caster\'s save DC and attack bonus.'),
  'ioun-stone-of-strength': ioun('Pale blue: your Strength increases by 2, to a maximum of 20.'),
  'ioun-stone-of-sustenance': ioun("Clear: you don't need to eat or drink."),
  'iron-bands-of-binding':
    'As an action, throw this iron sphere at a Huge or smaller creature within 60 feet, with an attack bonus of your Dexterity modifier plus proficiency. On a hit, metal bands restrain it until you release it as a bonus action.\nA DC 20 Strength check as an action breaks the bands and destroys the item; whoever fails cannot succeed for 24 hours. Usable once per dawn.',
  'javelin-of-lightning':
    'Hurl it and speak the command word, and it becomes a bolt of lightning up to 120 feet long. Creatures in the line take 4d6 lightning damage, or half with a DC 13 Dexterity save. Then make a ranged attack against the target: on a hit, it takes the javelin\'s damage plus 4d6 lightning.\nOnce per dawn. The rest of the time it is still a magic javelin.',
  'luck-blade':
    'You gain +1 to attack and damage rolls, and +1 to saving throws while the sword is on you.\nLuck: once per dawn, reroll an attack, ability check or save you dislike. You must use the second roll.\nWish: the sword has 1d4 − 1 charges. As an action, spend 1 to cast wish, once per dawn. It never regains them.',
  'mace-of-terror':
    'Has 3 charges and regains 1d3 at dawn. As an action, spend 1 to release a wave of terror. Creatures you choose within 30 feet must succeed on a DC 15 Wisdom save or be frightened for 1 minute.\nThey must flee, cannot come within 30 feet of you, and cannot take reactions. They repeat the save at the end of each turn.',
  'manual-of-golems-clay': golem('a clay', 30, '65,000'),
  'manual-of-golems-flesh': golem('a flesh', 60, '50,000'),
  'manual-of-golems-iron': golem('an iron', 120, '100,000'),
  'manual-of-golems-stone': golem('a stone', 90, '80,000'),
  'marvelous-pigments':
    'A box of 1d4 paint pots and a brush. Whatever you paint becomes real: a door on a wall can be opened, a pit in the floor can be fallen into. A pot covers 1,000 square feet, and 100 square feet take 10 minutes. One object can be up to 10,000 cubic feet.\nNothing you make is worth more than 25 gp; painted gold and gems are fakes. Painted fire or lightning fades harmlessly.',
  'oil-flask':
    'As an action, splash or throw this up to 20 feet at a target as an improvised weapon. On a hit it is covered in oil, and takes an extra 5 fire damage if burned within 1 minute.\nOr pour it over a level 5-foot square. Once lit, it burns for 2 rounds and deals 5 fire damage to any creature that enters or ends its turn there, once per turn.',
  'pipes-of-haunting':
    'You must be proficient with wind instruments. The pipes have 3 charges and regain 1d3 at dawn. As an action, spend 1 to play an eerie tune. Creatures within 30 feet that hear it must succeed on a DC 15 Wisdom save or be frightened of you for 1 minute, repeating the save each turn. You can spare those who are not hostile.\nSuccess gives immunity for 24 hours.',
  'pipes-of-the-sewers':
    'You must be proficient with wind instruments. While attuned, rats leave you alone unless you threaten them. The pipes have 3 charges and regain 1d3 at dawn.\nPlay as an action, then spend charges as a bonus action to call one swarm of rats each, if there are enough within half a mile. When a swarm comes within 30 feet, win a contest of your Charisma against its Wisdom and it obeys you while you keep playing.',
  'portable-hole': `Unfold this 6-foot circle of silky black cloth on a solid surface as an action and it becomes a hole 10 feet deep. Fold it up as an action, with whatever is inside, and it weighs next to nothing.\nA creature shut inside has 10 minutes of air and can force its way out with a DC 10 Strength check. Never put it inside a Bag of Holding, Handy Haversack or similar space: both are destroyed and everyone within 10 feet is pulled into the Astral Plane.`,
  'potion-of-poison':
    'This looks, smells and tastes like a potion of healing or some other helpful brew. Identify reveals the truth.\nDrink it and you take 3d6 poison damage, and must succeed on a DC 13 Constitution save or be poisoned, taking 3d6 more at the start of each turn. Repeat the save at the end of each turn: every success lowers the damage by 1d6 until it ends.',
  'ring-of-elemental-command-air': element('air', 'speak Auran and fall slowly without harm', 'resistance to lightning damage, a flying speed equal to your walking speed, and the spells chain lightning (3 charges), gust of wind (2) and wind wall (1)'),
  'ring-of-elemental-command-earth': element('earth', 'speak Terran and cross rubble, rocks and dirt freely', 'resistance to acid damage, the power to move through solid earth and rock, and the spells stone shape (2 charges), stoneskin (3) and wall of stone (3)'),
  'ring-of-elemental-command-fire': element('fire', 'speak Ignan and have resistance to fire damage', 'immunity to fire damage, and the spells burning hands (1 charge), fireball (2) and wall of fire (3)'),
  'ring-of-elemental-command-water': element('water', 'speak Aquan and can walk on liquid surfaces', 'the power to breathe underwater, a swimming speed equal to your walking speed, and the spells create or destroy water (1 charge), control water (3), ice storm (2) and wall of ice (3)'),
  'ring-of-shooting-stars':
    'In dim light or darkness, cast dancing lights and light at will. The ring has 6 charges and regains 1d6 at dawn. As an action:\nFaerie fire (1 charge).\nBall lightning (2): one to four spheres that shock creatures they come near, DC 15 Dexterity save. Fewer spheres hit harder, up to 4d12.\nShooting stars (1 to 3): each charge bursts in a 15-foot cube for 5d4 fire damage, DC 15 Dexterity save for half.',
  'ring-of-x-ray-vision':
    'As an action, see through solid matter within 30 feet for 1 minute. Your sight passes through 1 foot of stone, 1 inch of common metal, or 3 feet of wood or dirt. Anything thicker blocks it, as does a thin sheet of lead.\nEach time you use it again before a long rest, succeed on a DC 15 Constitution save or gain a level of exhaustion.',
  'robe-of-eyes':
    'You see in every direction, have advantage on Wisdom (Perception) checks that use sight, have darkvision to 120 feet, and see invisible things and into the Ethereal Plane to 120 feet.\nThe robe\'s eyes never close, so you cannot look away from anything. Light cast on the robe, or daylight within 5 feet of it, blinds you for up to 1 minute (Constitution save each turn, DC 11 or 15).',
  'robe-of-the-archmagi':
    'White robes are for good wearers, gray for neutral and black for evil. You can only attune to one that matches your alignment.\nWithout armor, your base AC is 15 + your Dexterity modifier. You have advantage on saves against spells and other magic, and your spell save DC and spell attack bonus each increase by 2.',
  'rod-of-alertness':
    'While holding this rod you have advantage on Wisdom (Perception) checks and initiative, and can cast detect evil and good, detect magic, detect poison and disease, or see invisibility as an action.\nOnce per dawn, plant it in the ground: for 10 minutes it sheds bright light for 60 feet, giving you and friends in it +1 to AC and saves, and revealing where invisible enemies are.',
  'rod-of-lordly-might':
    'A +3 magic mace with six buttons, pressed as a bonus action: a flame tongue, a +3 battleaxe, a +3 spear, a climbing pole up to 50 feet long, a battering ram (+10 to break barriers), or its normal form, which shows north and your depth or height.\nOnce per dawn each (DC 17): drain 4d6 necrotic on a hit and heal half, paralyze on a hit, or frighten everyone you can see within 30 feet as an action.',
  'sphere-of-annihilation':
    'A 2-foot hole in the multiverse that destroys everything it touches except artifacts. Whatever it touches but does not swallow takes 4d10 force damage.\nWithin 60 feet, use an action for a DC 25 Intelligence (Arcana) check to move it up to 5 feet × your Intelligence modifier. Fail, and it moves 10 feet toward you. A creature in its path needs a DC 13 Dexterity save. Meeting a portal or extradimensional space has unpredictable results.',
  'spell-scroll-cantrip':
    "Holds one cantrip (save DC 13, attack +5). If the spell is on your class's list, you can read the scroll to cast it with its normal casting time and no material components. Otherwise you cannot make sense of it.\nOnce the spell is cast, the scroll crumbles to dust. If the casting is interrupted, the scroll is not lost.",
  'spell-scroll-1st': scroll('1st', 13, 5, 11),
  'spell-scroll-2nd': scroll('2nd', 13, 5, 12),
  'spell-scroll-3rd': scroll('3rd', 15, 7, 13),
  'spell-scroll-4th': scroll('4th', 15, 7, 14),
  'spell-scroll-5th': scroll('5th', 17, 9, 15),
  'spell-scroll-6th': scroll('6th', 18, 10, 16),
  'spell-scroll-7th': scroll('7th', 18, 10, 17),
  'spell-scroll-8th': scroll('8th', 18, 10, 18),
  'spell-scroll-9th': scroll('9th', 19, 11, 19),
  'staff-of-power':
    'A +2 quarterstaff that also gives +2 to AC, saves and spell attacks. It has 20 charges and regains 2d8 + 4 at dawn. Spend 1 on a hit for an extra 1d6 force damage, or cast magic missile (1), levitate (2), fireball, cone of cold, hold monster, lightning bolt, wall of force (5 each) and more.\nBreak it to unleash everything at once in a 30-foot blast that may well kill you. Spending the last charge can cost it its powers.',
  'staff-of-swarming-insects':
    'Has 10 charges and regains 1d6 + 4 at dawn. As an action, cast giant insect (4 charges) or insect plague (5).\nOr spend 1 charge to surround yourself with harmless insects for 10 minutes: a 30-foot radius that moves with you and is heavily obscured for everyone else. Wind clears it.\nIf you spend the last charge, roll a d20: on a 1, insects eat the staff.',
  'staff-of-the-magi':
    'A +2 quarterstaff with +2 to spell attacks and advantage on saves against spells. It has 50 charges and regains 4d6 + 2 at dawn. As a reaction, absorb a spell that targets only you and gain its level in charges. Go above 50 and the staff explodes.\nCast spells such as invisibility (2 charges), passwall (5), fireball or plane shift (7), and detect magic or mage hand for free.\nBreak it for a devastating 30-foot blast.',
  'staff-of-the-python':
    'Throw this staff within 10 feet as an action and it becomes a giant constrictor snake under your control. You can command it mentally within 60 feet, and turn it back as a bonus action.\nTurned back in time, it regains all its hit points. If the snake drops to 0 hit points, the staff shatters.',
  'staff-of-the-woodlands':
    'A +2 quarterstaff with +2 to spell attacks. It has 10 charges and regains 1d6 + 4 at dawn. Cast animal friendship or speak with animals (1 charge), barkskin or locate animals or plants (2), speak with plants (3), awaken (5) or wall of thorns (6). Pass without trace is free.\nSpend 1 charge to plant it as a 60-foot tree, and touch the tree to turn it back. Spending the last charge can cost it its magic.',
  'staff-of-thunder-and-lightning':
    'A +2 quarterstaff. Each power works once per dawn:\nLightning: an extra 2d6 lightning damage on a hit.\nThunder: on a hit, DC 17 Constitution save or stunned until the end of your next turn.\nLightning Strike: a 120-foot line for 9d6, DC 17 Dexterity save for half.\nThunderclap: 2d6 thunder within 60 feet and deafened, DC 17 Constitution save for half and no deafness.\nBoth: the last two in one action.',
  'sword-of-sharpness':
    'When you hit an object with this sword, its damage dice deal their maximum.\nWhen you roll a 20 to attack a creature, it takes an extra 4d6 slashing damage. Then roll another d20: on a 20, you cut off a limb, with effects decided by the GM.\nA command word makes the blade shed bright light for 10 feet and dim light for 10 more.',
  'sword-of-wounding':
    'Hit points lost to this weapon come back only through a short or long rest, never by magic or regeneration.\nOnce per turn, a hit can also leave a wound. At the start of each of its turns the target takes 1d4 necrotic damage per wound, then makes a DC 15 Constitution save to end them all. A DC 15 Wisdom (Medicine) check as an action also ends them.',
  'talisman-of-pure-good':
    'Touching it deals 8d6 radiant damage to evil creatures and 6d6 to those neither good nor evil, again each turn they hold it. Good clerics and paladins can use it as a holy symbol, with +2 to spell attacks.\nIt has 7 charges. As an action, spend 1 to open a flaming fissure under an evil creature on the ground within 120 feet: DC 20 Dexterity save or be destroyed. After the last charge, it is gone.',
  'talisman-of-ultimate-evil':
    'Touching it deals 8d6 necrotic damage to good creatures and 6d6 to those neither good nor evil, again each turn they hold it. Evil clerics and paladins can use it as a holy symbol, with +2 to spell attacks.\nIt has 6 charges. As an action, spend 1 to open a flaming fissure under a good creature on the ground within 120 feet: DC 20 Dexterity save or be destroyed. After the last charge, it is gone.',
  'vorpal-sword':
    'You gain +3 to attack and damage rolls, and the sword ignores resistance to slashing damage.\nRoll a 20 against a creature with a head and you cut it off, which kills anything that cannot live without it. Creatures that are immune to slashing damage, need no head, have legendary actions or are simply too big take an extra 6d8 slashing damage instead.',
  'wand-of-binding': `Has 7 charges. As an action, cast hold person (2 charges) or hold monster (5), save DC 17.\nAs a reaction, spend 1 charge for advantage on a save against being paralyzed or restrained, or on a check to escape a grapple.\n${WAND}`,
  'wand-of-fear': `Has 7 charges. As an action, spend 1 to order a creature to flee or grovel, as the command spell (save DC 15).\nOr spend 2 for a 60-foot cone of amber light: DC 15 Wisdom save or be frightened for 1 minute. Those affected must flee and cannot take reactions, and repeat the save at the end of each turn.\n${WAND}`,
  'wand-of-wonder': `Has 7 charges. As an action, spend 1, choose a target within 120 feet, and see what happens (save DC 15).\nIt might be a fireball, a lightning bolt, 600 butterflies, sudden rain, an elephant or a rat, a spray of gems, or skin turned bright blue. You might shrink, vanish, or stand stunned, sure that something awesome just happened.\n${WAND}`,
};

const E24: Record<string, string> = {
  'ammunition-of-slaying':
    'Made to slay one type of creature, chosen by the GM or at random. If a creature of that type takes damage from it, the creature makes a DC 17 Constitution save, taking an extra 6d10 Force damage on a failure or half as much on a success.\nThe ammunition then loses its magic.',
  'amulet-of-the-planes':
    'As a Magic action, name a place you know on another plane and make a DC 15 Intelligence (Arcana) check. On a success, you cast Plane Shift.\nOn a failure, you and everything within 15 feet go somewhere random: most likely another spot on the plane you named, but perhaps an Inner Plane, an Outer Plane or the Astral Plane.',
  'apparatus-of-the-crab':
    "A sealed iron barrel weighing 500 pounds, until someone finds the hidden catch (DC 20 Investigation). Two Medium creatures fit inside, and ten levers turn it into a giant mechanical lobster.\nAC 20, HP 200, Speed 30 ft., Swim 30 ft., Immunity to Poison and Psychic damage, with a pair of claws and light-shedding eyes. It is watertight, holds 10 hours of air shared between those inside, and is safe to a depth of 900 feet. An action moves up to two levers.",
  'bag-of-beans':
    "Holds 3d4 dry beans. Dump any out and they explode in a 10-foot radius: 5d4 Force damage, or half with a DC 15 Dexterity save.\nPlant and water a single bean and something strange grows a minute later. It could be a geyser of beer or mayonnaise, three shriekers, a hungry bulette, a rude statue of you, a nest of rainbow eggs or a giant beanstalk.",
  'bag-of-holding':
    'Much bigger inside: it holds 500 pounds or 64 cubic feet, yet always weighs 5 pounds. Taking an item out is a Utilize action. Turned inside out, it spills everything unharmed. Overloaded or torn, it is destroyed and its contents are scattered in the Astral Plane.\nIt has 10 minutes of air, shared between those inside. Never put it inside a Handy Haversack, Portable Hole or similar space: both are destroyed and everyone within 10 feet is pulled into the Astral Plane.',
  'bag-of-tricks':
    'As a Magic action, pull a fuzzy object from this gray, rust or tan bag and throw it up to 20 feet. It becomes a random beast, from a weasel or an owl to a lion, tiger or giant elk, depending on the bag.\nThe beast is Friendly, acts right after you, and takes orders as a Bonus Action. It vanishes at dawn or at 0 Hit Points. Three pulls per dawn.',
  'belt-of-dwarvenkind':
    'Your Constitution increases by 2, to a maximum of 20. You know Dwarvish, and have Advantage on Charisma (Persuasion) checks with dwarves and duergar.\nIf you are neither, you also have Darkvision to 60 feet, Resistance to Poison damage, and Advantage on saves against being Poisoned.\nEach dawn there is a 50% chance you grow a full beard, or a thicker one.',
  'berserker-axe':
    'You gain +1 to attack and damage rolls, and while attuned your Hit Point maximum rises by 1 per level.\nCursed: you refuse to part with the weapon, and have Disadvantage with any other. When a creature damages you, succeed on a DC 15 Wisdom save or go berserk, chasing and attacking whoever is nearest until you start a turn with nobody in sight or hearing within 60 feet.',
  'bowl-of-commanding-water-elementals':
    'Fill this bowl with water and, within 5 feet of it, take a Magic action to summon a Water Elemental. It understands your languages, obeys you, and acts right after you.\nIt leaves after 1 hour, when it dies, or when you dismiss it as a Bonus Action. Usable once per dawn. The bowl is a foot across and holds about 3 gallons.',
  'candle-of-invocation':
    'It burns for 4 hours in all, and you can snuff it out and save the rest. Lighting it takes a Magic action.\nWhile you are within its 30 feet of Dim Light, you have Advantage on D20 Tests, and Clerics and Druids can cast prepared level 1 spells without using slots.\nOr use it up on first lighting to cast Gate, which opens to an Outer Plane chosen by the GM.',
  'carpet-of-flying':
    'Speak the command word as a Magic action and this carpet hovers, then flies as you direct while you are within 30 feet of it.\nCarpets come in four sizes. A 4 by 6 foot one carries 400 pounds at 60 feet; a 6 by 9 foot one carries 800 pounds at 30 feet. Any of them can carry up to twice its limit at half speed.',
  'decanter-of-endless-water':
    'As a Magic action, unstop this flask and name how much fresh or salt water pours out: Splash (1 gallon), Fountain (5 gallons) or Geyser (30 gallons in a 30-foot Line).\nAim the geyser at a creature in the Line: DC 13 Strength save or take 1d4 Bludgeoning damage and fall Prone. It can knock over an object of up to 200 pounds instead.',
  'deck-of-illusions':
    'A full deck has 34 cards; found decks are often missing some. As a Magic action, throw a random card within 30 feet and a lifelike illusion rises from it, from a kobold to a medusa or cloud giant.\nIt can do no harm, and lasts until dispelled or its card is moved. You can move it as a Magic action. Touch reveals the trick, as does a DC 15 Investigation check. Each card works once.',
  'dragon-scale-mail':
    "Armor made from one kind of dragon's scales. You gain +1 to AC, Advantage on saves against dragons' breath weapons, and Resistance to one damage type set by the dragon: Fire for red or brass, Lightning for blue or bronze, Poison for green, Cold for silver.\nOnce per dawn, as a Magic action, you can sense the distance and direction to the closest dragon of that kind within 30 miles.",
  'dust-of-dryness':
    'A packet of 1d6 + 4 pinches. As a Utilize action, sprinkle a pinch on water to turn up to a 15-foot Cube of it into a marble-sized pellet that weighs almost nothing. Smash the pellet to let the water out again.\nSprinkled on a water Elemental within 5 feet, a pinch deals 10d6 Necrotic damage, or half with a DC 13 Constitution save.',
  'dust-of-sneezing-and-choking':
    'This looks like Dust of Disappearance, and even Identify says so. There is enough for one use.\nThrow it as a Utilize action and you, along with every creature within 30 feet, must succeed on a DC 15 Constitution save or be Incapacitated and suffocating while sneezing uncontrollably. Repeat the save at the end of each turn. Lesser Restoration also ends it. Constructs, Elementals, Oozes, Plants and Undead are safe.',
  'efreeti-bottle':
    'Open this brass bottle as a Magic action and an Efreeti appears within 30 feet. The first time, the GM rolls to see what happens.\nMost often it obeys you for 1 hour and returns to the bottle, up to three times, with a day between openings. A fourth opening sets it free. Now and then the first opening goes much better, or much worse.',
  'elemental-gem':
    'Break this gem as a Utilize action to summon an elemental beside it. It understands your languages, obeys you, and acts right after you. It leaves after 1 hour, when it dies, or when you dismiss it as a Bonus Action.\nAn emerald calls a Water Elemental, red corundum a Fire Elemental, a yellow diamond an Earth Elemental, and a blue sapphire an Air Elemental.',
  'folding-boat':
    'A 4-pound wooden box that opens to hold small things and floats. One command word unfolds it into a Rowboat, and a second into a Keelboat. Whatever was in the box is in the boat.\nA third word folds it back into a box, as long as nobody is aboard. Each is a Magic action. If the vessel drops to 0 Hit Points, it is destroyed.',
  'gem-of-brightness':
    'Has 50 charges. As a Magic action, use a command word:\nLight: Bright for 30 feet and Dim for 30 more, free of charge.\nBeam (1 charge): one creature within 60 feet must succeed on a DC 15 Constitution save or be Blinded for 1 minute, repeating the save each turn.\nFlare (5 charges): the same for everyone in a 30-foot Cone.\nWith no charges left, it is a plain jewel worth 50 GP.',
  'hammer-of-thunderbolts':
    "You gain +1 to attack and damage rolls. Spend 1 of its 5 charges to hurl it up to 60 feet. On a hit, the target and everyone but you within 30 feet of it must pass a DC 17 Constitution save or be Stunned until the end of your next turn. It flies back to your hand.\nIf you are also attuned to a Belt of Giant Strength or Gauntlets of Ogre Power, that item's Strength rises by 4, and a 20 against a Giant means a DC 17 Constitution save or death.",
  'handy-haversack': `The central pouch of this backpack holds 500 pounds or 64 cubic feet, and each side pouch 200 pounds or 25 cubic feet. It always weighs 5 pounds. Take an item out as a Utilize action or a Bonus Action; the one you want is always on top.\nOverloaded or torn, it is destroyed and its contents are lost. ${GATE}`,
  'helm-of-brilliance':
    'Set with diamonds, rubies, fire opals and opals. Use up a gem to cast a spell (save DC 18): Daylight (opal), Fireball (fire opal), Wall of Fire (ruby) or Prismatic Spray (diamond).\nWith a diamond left, Undead within 30 feet take 1d6 Radiant damage a turn. With a ruby, you resist Fire. With a fire opal, you can set your weapon ablaze for an extra 1d6 Fire damage.\nFailing a save against a fire spell can make it explode.',
  'horn-of-blasting':
    'As a Magic action, blow a blast in a 30-foot Cone, heard 600 feet away. Each creature makes a DC 15 Constitution save: 5d8 Thunder damage and Deafened for 1 minute, or half damage only on a success. Unattended glass and crystal take 10d8.\nEach use has a 20% chance of making the horn explode, dealing 10d6 Force damage to you and destroying it.',
  'horn-of-valhalla-1': valhalla('silver'),
  'horn-of-valhalla-2': valhalla('brass'),
  'horn-of-valhalla-3': valhalla('bronze'),
  'horn-of-valhalla-4': valhalla('iron'),
  'horseshoes-of-a-zephyr':
    'A set of four. A Magic action fixes or removes one shoe. With all four on, a horse or similar creature moves normally while floating 4 inches above the ground.\nIt can cross water, lava and other unstable surfaces, leaves no tracks, ignores Difficult Terrain, and can travel 12 hours a day without Exhaustion.',
  'hunting-trap':
    'Set this steel-jawed trap as a Utilize action and chain it to something solid. A creature that steps on the plate must succeed on a DC 13 Dexterity save or take 1d4 Piercing damage and have Speed 0 until its next turn. It is then held to the length of the chain, usually 3 feet.\nA DC 13 Strength (Athletics) check as an action frees it. Each failure deals 1 Piercing damage.',
  'instant-fortress':
    'As a Magic action, this 1-inch statuette grows into an adamantine tower, 20 feet on a side and 30 feet high, with two floors, arrow slits, a battlement and a door that opens only for you. Anyone in the way is pushed clear.\nThe roof, door and walls each have AC 20 and 100 HP. Only a Wish repairs the tower. Repeat the command word when it is empty and it shrinks again.',
  'iron-bands':
    'As a Magic action, throw this iron sphere at a Huge or smaller creature within 60 feet, with an attack bonus of your Dexterity modifier plus Proficiency Bonus. On a hit, metal bands leave it Restrained until you release it as a Bonus Action.\nA DC 20 Strength (Athletics) check as an action breaks the bands and destroys the item; whoever fails cannot succeed for 24 hours. Usable once per dawn.',
  'javelin-of-lightning':
    'When you hit with this weapon, you can have it deal Lightning damage instead of Piercing.\nOnce per dawn, throw it at a target within 120 feet and turn it into a bolt instead of making an attack roll. The target and every other creature in the Line take 4d6 Lightning damage, or half with a DC 13 Dexterity save. The weapon then reappears in your hand.',
  'luck-blade':
    'You gain +1 to attack and damage rolls, and +1 to saving throws while the weapon is on you.\nLuck: once per dawn, reroll a failed D20 Test, unless you are Incapacitated. You must use the second roll.\nWish: the weapon has 1d3 charges. Spend 1 to cast Wish, once per dawn. It never regains them.',
  'mace-of-terror':
    'Has 3 charges and regains 1d3 at dawn. As a Magic action, spend 1 to release a wave of terror. Creatures you choose within 30 feet must succeed on a DC 15 Wisdom save or be Frightened for 1 minute.\nThey must flee as far as they can and cannot make Opportunity Attacks. They repeat the save at the end of each turn.',
  manacles:
    'As a Utilize action, bind a Small or Medium creature within 5 feet that is Grappled, Incapacitated or Restrained, with a DC 13 Dexterity (Sleight of Hand) check. It has Disadvantage on attacks, and is Restrained if chained to something fixed.\nSlipping out takes DC 20 Dexterity (Sleight of Hand), bursting them DC 25 Strength (Athletics), and picking the lock DC 15 with Thieves\' Tools. A key is included.',
  'manual-of-golems':
    'A tome for building one type of golem. You need at least two level 5 spell slots to use it; anyone else who tries to read it takes 6d6 Psychic damage.\nClay takes 30 days and 65,000 GP, flesh 60 days and 50,000 GP, stone 90 days and 80,000 GP, iron 120 days and 100,000 GP. The book then burns up, and its ashes bring the golem to life under your command.',
  'marvelous-pigments':
    'A box of 1d4 pots and a brush. Use a pot to paint anything that fits in a 20-foot Cube, and it becomes real: a door you can open, a pit you can fall into. It takes 10 minutes of Concentration inside the Cube; stop early and it is all wasted.\nNo object is worth more than 25 GP, or 500 GP for the whole pot. Painted riches are fakes, and painted fire fades harmlessly.',
  'mysterious-deck':
    "Say how many cards you will draw, then draw them. Each takes effect at once, and any you leave undrawn after an hour fly out by themselves.\nFortune may bring wishes, jewels, a magic weapon, a keep or a loyal knight. Ruin may bring a devil's hatred, the loss of all your wealth, a duel with death, or your soul locked away far from here. Most decks have 13 cards, some 22.\nAsk your GM before you draw.",
  net:
    'Throw this in place of one of your attacks, at a creature within 15 feet. It must succeed on a Dexterity save (DC 8 plus your Dexterity modifier and Proficiency Bonus) or be Restrained. Huge or larger creatures always succeed.\nA DC 10 Strength (Athletics) check as an action, by the target or someone within 5 feet, frees it. So does destroying the net (AC 10, 5 HP).',
  'nine-lives-stealer':
    'You gain +2 to attack and damage rolls. The weapon has 1d8 + 1 charges.\nRoll a 20 against a creature with fewer than 100 Hit Points and it must succeed on a DC 15 Constitution save or die on the spot, which uses a charge. Constructs and Undead are safe from this. With no charges left, the power is gone.',
  oil:
    'Throw it: in place of one of your attacks, at a target within 20 feet. Dexterity save (DC 8 plus your Dexterity modifier and Proficiency Bonus) or it is covered, taking an extra 5 Fire damage if burned within 1 minute.\nPour it: covers a level 5-foot square. Once lit it burns for 2 rounds, dealing 5 Fire damage to any creature that enters or ends its turn there.\nBurn it: 6 hours in a Lamp or Lantern.',
  'pipes-of-haunting':
    'The pipes have 3 charges and regain 1d3 at dawn. As a Magic action, spend 1 to play an eerie tune. Creatures you choose within 30 feet must succeed on a DC 15 Wisdom save or be Frightened for 1 minute, repeating the save at the end of each turn.\nSuccess gives immunity to the pipes for 24 hours.',
  'pipes-of-the-sewers':
    'While you carry these pipes, rats leave you alone unless you threaten them. The pipes have 3 charges and regain 1d3 at dawn.\nPlay as a Magic action, then spend charges as a Bonus Action to call one Swarm of Rats each, if there are enough within half a mile. A swarm that comes within 30 feet must succeed on a DC 15 Wisdom save or obey you while you keep playing.',
  'portable-hole':
    'Unfold this 6-foot circle of silky black cloth on a solid surface as a Magic action and it becomes a hole 10 feet deep. Fold it up, with whatever is inside, and it weighs next to nothing.\nClosed, it holds 1 hour of air shared between those inside, who can force their way out with a DC 10 Strength (Athletics) check. Never put it inside a Bag of Holding, Handy Haversack or similar space: both are destroyed and everyone within 10 feet is pulled into the Astral Plane.',
  'ring-of-elemental-command':
    'Linked to air, earth, fire or water. You have Advantage on attacks against Elementals, and they have Disadvantage against you. As a Magic action, control one within 60 feet for a turn (DC 18 Wisdom save).\nAir: fly and resist Lightning. Earth: move through rock and resist Acid. Fire: Immunity to Fire. Water: swim 60 feet and breathe underwater.\n5 charges power spells of that element (save DC 18). Regains 1d4 + 1 at dawn.',
  'ring-of-shooting-stars':
    'Cast Dancing Lights or Light freely. The ring has 6 charges and regains 1d6 at dawn:\nFaerie Fire (1 charge).\nLightning Spheres (2): up to four spheres that shock creatures they come near, DC 15 Dexterity save for half. Fewer spheres hit harder.\nShooting Stars (1 to 3): each charge bursts in a 15-foot Cube for 5d4 Radiant damage, DC 15 Dexterity save for half.',
  'robe-of-eyes':
    'You have Advantage on Wisdom (Perception) checks that use sight, and Darkvision and Truesight to 120 feet.\nBeware of glare: a Light spell cast on the robe, or a Daylight spell within 5 feet of it, leaves you Blinded for 1 minute. Make a Constitution save at the end of each turn to end it (DC 11 for Light, DC 15 for Daylight).',
  'rod-of-alertness':
    'While holding this rod you have Advantage on Wisdom (Perception) checks and Initiative, and can cast Detect Evil and Good, Detect Magic, Detect Poison and Disease, and See Invisibility.\nOnce per dawn, plant it in the ground as a Magic action: for 10 minutes it sheds Bright Light for 60 feet, giving you and allies in it +1 to AC and saves, and revealing where Invisible creatures are.',
  'rod-of-lordly-might':
    'A +3 magic Mace with six buttons, pressed as a Bonus Action: a fiery blade (extra 2d6 Fire), a +3 Battleaxe, a +3 Spear, a climbing pole up to 50 feet long, a battering ram (+10 to break barriers), or its normal form, which shows north and your depth or height.\nOnce per dawn each (DC 17): drain 4d6 Necrotic on a hit and heal half, paralyze on a hit, or frighten everyone you can see within 30 feet as a Magic action.',
  'sphere-of-annihilation':
    'A 2-foot hole in the multiverse that destroys everything it touches except Artifacts. Whatever it touches but does not swallow takes 8d10 Force damage.\nWithin 60 feet, a DC 25 Intelligence (Arcana) check as a Magic action gives you control until your next turn, and a Bonus Action moves it up to 5 feet × your Intelligence modifier. Fail, and it moves 10 feet toward you. Creatures in its path need a DC 19 Dexterity save. Portals and extradimensional spaces react unpredictably.',
  'staff-of-fire':
    'You have Resistance to Fire damage while you hold this staff.\nIt has 10 charges and regains 1d6 + 4 at dawn. Cast Burning Hands (1 charge), Fireball (3) or Wall of Fire (4), using your spell save DC.\nIf you spend the last charge, roll 1d20: on a 1, the staff crumbles into cinders.',
  'staff-of-frost':
    'You have Resistance to Cold damage while you hold this staff.\nIt has 10 charges and regains 1d6 + 4 at dawn. Spend them on spells of ice and mist, such as Fog Cloud (1 charge) or Wall of Ice (4), using your spell save DC.\nIf you spend the last charge, roll 1d20: on a 1, the staff turns to water.',
  'staff-of-power':
    'A +2 Quarterstaff that also gives +2 to AC, saves and spell attacks. It has 20 charges and regains 2d8 + 4 at dawn. Cast spells such as Ray of Enfeeblement (1 charge), Fireball, Lightning Bolt or Hold Monster (5 each).\nBreak it to release everything in a 30-foot blast: 4 times its charges in Force damage to others, and 16 times to you unless you are whisked to a random plane. Spending the last charge can cost it its powers.',
  'staff-of-swarming-insects':
    'Has 10 charges and regains 1d6 + 4 at dawn. Spend them to cast insect spells such as Insect Plague (5 charges).\nOr spend 1 charge as a Magic action to surround yourself with harmless insects for 10 minutes: 30 feet around you is Heavily Obscured for everyone else. A strong wind clears it.\nIf you spend the last charge, roll 1d20: on a 1, insects eat the staff.',
  'staff-of-the-magi':
    'A +2 Quarterstaff with +2 to spell attacks and Advantage on saves against spells. It has 50 charges and regains 4d6 + 2 at dawn. Spend them to cast many powerful spells.\nAs a Reaction, absorb a spell that targets only you and gain its level in charges. Go above 50 and the staff explodes.\nBreak it for a 30-foot blast: 6 times its charges in Force damage to others, and 16 times to you unless you are whisked to a random plane.',
  'staff-of-the-python':
    'Throw this staff within 10 feet as a Magic action and it becomes a Giant Constrictor Snake under your control, acting right after you. You can command it mentally within 60 feet.\nTurn it back as a Bonus Action, and it regains all its Hit Points but cannot be used again for 1 hour. If the snake drops to 0 Hit Points, the staff shatters.',
  'staff-of-the-woodlands':
    'A +2 Quarterstaff with +2 to spell attacks. It has 6 charges and regains 1d6 at dawn. Cast Animal Friendship or Speak with Animals (1 charge), Barkskin, Pass without Trace or Locate Animals or Plants (2), Speak with Plants (3), Awaken (5) or Wall of Thorns (6).\nSpend 1 charge to plant it as a 60-foot tree, and touch the tree to turn it back. Spending the last charge can cost it its magic.',
  'staff-of-thunder-and-lightning':
    'A +2 Quarterstaff. Each power works once per dawn:\nLightning: an extra 2d6 Lightning damage on a hit.\nThunder: on a hit, DC 17 Constitution save or Stunned until the end of your next turn.\nBoth of those: as a Bonus Action after a hit.\nLightning Strike: a 120-foot Line for 9d6, DC 17 Dexterity save for half.\nThunderclap: 2d6 Thunder within 60 feet and Deafened, DC 17 Constitution save for half only.',
  'talisman-of-pure-good':
    'A Fiend or Undead that touches this takes 8d6 Radiant damage, and again each turn it holds it. You can use it as a Holy Symbol, with +2 to spell attacks.\nIt has 7 charges. As a Magic action, spend 1 to open a flaming fissure under a creature on the ground within 120 feet: DC 20 Dexterity save or be destroyed, or 4d6 Psychic damage on a success. Fiends and Undead have Disadvantage. After the last charge, it is gone.',
  'talisman-of-ultimate-evil':
    'Anyone but a Fiend or Undead who touches this takes 8d6 Necrotic damage, and again each turn they hold it. You can use it as a Holy Symbol, with +2 to spell attacks.\nIt has 6 charges. As a Magic action, spend 1 to open a flaming fissure under a creature on the ground within 120 feet: DC 20 Dexterity save or be destroyed, or 4d6 Psychic damage on a success. Celestials have Disadvantage. After the last charge, it is gone.',
  'vorpal-sword':
    'You gain +3 to attack and damage rolls, and the weapon ignores Resistance to Slashing damage.\nRoll a 20 against a creature with a head and you cut it off, which kills anything that cannot live without it. Creatures that are immune to Slashing damage, need no head or are simply too big take an extra 30 Slashing damage instead. Legendary Resistance can also save a head.',
  'wand-of-wonder': `Has 7 charges. As a Magic action, spend 1, choose a point within 120 feet, and see what happens (save DC 15).\nThere might be a cloud of 600 butterflies, towering grass, a blinding burst of color, a spray of gems, or someone slowly turning to stone. You might shrink, or stand Stunned, sure that something awesome just happened.\n${WAND}`,
};

/** The short version for a key like "24m:bag-of-holding", if there is one. */
export function summaryOf(key: string): string | undefined {
  const [ruleset, index] = [key.slice(0, 2), key.slice(4)];
  return (ruleset === '14' ? E14 : E24)[index] ?? BOTH[index];
}
export const ALL_SUMMARIES = [BOTH, E14, E24].flatMap((set) => Object.entries(set));
