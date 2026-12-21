/* ==========================================================================
   FULL emoji dataset (with search keywords and categories).
   DEAD CODE: nothing imports this file on purpose — it is kept, unlinked,
   in case someone wants the complete set (or brings back keyword search/
   category tabs) in the future. Importing it pulls all ~680 entries into
   the bundle, so prefer the slim default in emoji-data.ts.
   One entry per line: "<emoji> <keywords…> <category>" — parsed at load.
   ========================================================================== */

export type EmojiCategory =
  | "smileys"
  | "people"
  | "nature"
  | "food"
  | "activity"
  | "places"
  | "objects"
  | "symbols";

export interface EmojiEntry {
  /** The emoji character(s). */
  e: string;
  /** Lowercase search keywords, space separated. */
  n: string;
  c: EmojiCategory;
}

const RAW = `
😀 grinning happy smile joy smileys
😬 grimace awkward nervous smileys
😁 grin happy smiley smileys
😂 joy laugh tears happy smileys
🤣 rofl lol laughing smileys
😅 sweat smile relief nervous smileys
😄 smile happy joy smileys
😊 blush shy smile happy smileys
😇 innocent angel halo smileys
🙂 slight-smile smile content smileys
😉 wink flirty smile smileys
😍 heart-eyes love crush smileys
🥰 smiling-hearts love adore smileys
😘 kiss blowhat love smileys
😗 kiss smile love smileys
😚 kiss closed shy love smileys
😙 kiss smile blush love smileys
😋 yum tongue delicious food smileys
😛 tongue playful silly smileys
😜 tongue wink silly playful smileys
🤪 zany crazy goofy smileys
🤑 money-mouth rich dollars smileys
🤗 hugging hands welcome smileys
🤭 hand-over-mouth giggle oops smileys
🤫 shushing quiet secret smileys
🤔 thinking hmm wonder smileys
🤨 raised-eyebrow skeptical doubt smileys
😐 neutral blank meh smileys
😑 expressionless deadpan smileys
😏 smirk suggestive smile smileys
😒 unamused roll-eyes annoyed smileys
🙄 eye-roll frustrated smileys
😮 open-mouth surprise wow smileys
😯 hushed silence surprised smileys
😲 astonished shocked amazed smileys
😳 flushed blush shy smileys
🥺 pleading puppy-eyes please smileys
😦 frowning worried sad smileys
😧 anguished pain upset smileys
😨 fearful scared afraid smileys
😰 anxious-sweat nervous worry smileys
😥 sad-relieved disappointed smileys
😢 cry sad tear smileys
😭 sob cry loudly sad smileys
😱 scream fear horror smileys
😖 confounded confused frustrated smileys
😞 disappointed upset sad smileys
😟 worried anxious nervous smileys
🙁 slightly-frowning sad smileys
😤 triumph steam-nose angry determined smileys
😣 frustrated persevere struggle smileys
😩 weary tired exhausted smileys
😫 tired exhausted frustration smileys
😪 sleepy tired boredd smileys
😴 sleepzzz tired night smileys
🤤 drool yum hungry smileys
😵 dizzy knocked-out smileys
😵‍💫 spiral-eyes dizzy confused smileys
🥴 woozy tipsy drunk smileys
😶 no-mouth silent blank smileys
🫠 melting melt awkward smileys
🫡 salute respect yes-boss smileys
🤐 zipper-mouth secret quiet smileys
😈 smiling-devil horns evil mischievous smileys
👿 angry-devil horns evil smileys
💀 skull dead death skeleton smileys
☠️ skull-crossbones danger poison death smileys
👻 ghost halloween spooky smileys
👽 alien ufo space smileys
🤖 robot ai android smileys
🃏 joker card wild smileys
😺 grin-cat happy cat smileys
😸 smiling-cat joy cat smileys
😹 joy-cat laugh cat smileys
😻 heart-eyes-cat love cat smileys
😼 smirk-cat sarcastic cat smileys
😽 kissing-cat love cat smileys
🙀 weary-cat shocked cat smileys
😿 cry-cat sad cat smileys
😾 pouting-cat angry cat smileys
👍 thumbs-up like yes approve people
👎 thumbs-down dislike no disapprove people
✊ fist bump power solidarity people
🤛 left-facing-fist bump people
🤜 right-facing-fist bump people
🤞 crossed-fingers luck hope people
✌️ victory peace hands people
🤟 love-you gesture rock hands people
🤘 horns rock metal people
👌 ok perfect fine people
🫰 pinched-fingers money tiny people
🤌 pinched-fingers italian gesture people
🤏 small amount pinch people
👈 point-left back here people
👉 point-right there next people
👆 point-up above people
👇 point-down below people
☝️ index-up warning one people
🫰 heart-hand love gesture people
🖖 spock vulcan salute people
🤙 call-me shaka phone people
👋 wave hello goodbye hi people
🤚 raised-backhand stop high-five people
✋ raised-hand stop halt people
🖐️ hand-fingers-spread pause five people
🖕 middle-finger rude flip people
🫸 push-left no gesture people
🫷 push-right stop gesture people
👏 clap applause praise people
🙌 raise-hands celebration hooray people
🤝 handshake deal agreement people
🙏 pray please-thanks namaste people
✍️ writing-hand write note people
💪 muscle strong flex people
🦿 mechanical-arm prosthetic people
👀 eyes look see watch people
👁️ eye single look people
🧠 brain smart think people
🗣️ speaking-head talk say people
👂 ear listen hear people
👃 nose smell snort people
👅 tongue taste lick people
💄 lipstick makeup beauty people
👹 ogre monster japanese people
👺 tengu mask japanese people
🤡 clown circus silly people
👻 ghost halloween people
👽 alien ufo people
🤖 robot ai people
🧙 mage wizard magic people
🧛 vampire halloween people
🧟 zombie undead people
🧞 genie lamp wish people
👸 princess royal people
🤴 prince royal people
👰 bride wedding people
🤵 person-tuxedo wedding people
🎅 santa christmas people
🫃 pregnant belly baby people
🤱 breast-feeding baby nursing people
👼 baby-angel cupid people
🤰 pregnant woman people
🧑‍💻 technologist developer code people
👮 police officer law people
🕵️ detective spy people
👷 construction-worker build people
🤒 thermometer sick ill people
🤕 bandage-head injured hurt people
🤢 nauseated vomit sick people
🤮 vomiting sick illness people
🤧 sneeze bless-achoo sick people
🥴 woozy-face dizzy drunk people
😷 mask medical sick people
🤗 hugging-face welcome people
🐶 dog puppy pet nature
🐱 cat kitten pet nature
🐭 mouse rodent nature
🐹 hamster pet nature
🐰 rabbit bunny nature
🦊 fox nature
🐻 bear nature
🐼 panda nature
🐨 koala nature
🐯 tiger nature
🦁 lion nature
🐮 cow ox nature
🐷 pig nature
🐸 frog nature
🐵 monkey nature
🙈 see-no-evil monkey nature
🙉 hear-no-evil monkey nature
🙊 speak-no-evil monkey nature
🐒 gorilla monkey nature
🐔 chicken bird nature
🐧 penguin bird nature
🐦 bird tweet nature
🐤 baby-chick bird nature
🦆 duck bird nature
🦅 eagle bird nature
🦉 owl wise bird nature
🦇 bat vampire night nature
🐺 wolf nature
🐗 boar nature
🐴 horse nature
🦄 unicorn magic nature
🐝 bee honey bug nature
🐛 bug worm caterpillar nature
🐌 snail slow nature
🦋 butterfly nature
🐞 ladybug beetle bug nature
🐜 ant nature
🪲 beetle bug nature
🦟 mosquito fly bug nature
🦗 cricket bug nature
🕷️ spider web bug nature
🦂 scorpion desert nature
🐢 turtle tortoise nature
🐍 snake serpent nature
🦎 lizard gecko nature
🐙 octopus sea nature
🦑 squid sea nature
🦐 shrimp prawn seafood nature
🦞 lobster crayfish seafood nature
🦀 crab crustacean nature
🐡 blowfish puffer fish sea nature
🐠 tropical-fish sea nature
🐟 fish nature
🐬 dolphin sea nature
🐳 whale spouting sea nature
🦈 shark sea nature
🐊 crocodile alligator nature
🐘 elephant nature
🦏 rhino nature
🐪 camel desert nature
🐫 two-hump-camel desert nature
🦒 giraffe nature
🦘 kangaroo australia nature
🐃 water-buffalo ox nature
🐂 ox bull nature
🐄 cow dairy nature
🐖 pig pork nature
🐏 ram sheep nature
🐑 sheep ewe nature
🐐 goat nature
🦌 deer nature
🐕 dog pet nature
🦮 guide-dog service nature
🐩 poodle dog nature
🐈 cat pet nature
🪶 feather bird nature
🦩 flamingo tropical bird nature
🦜 parrot pirate bird nature
🕊️ dove peace bird nature
🦢 swan elegant bird nature
🦃 turkey thanksgiving bird nature
🐿️ chipmunk squirrel nature
🦔 hedgehog nature
🐾 paw-prints feet nature
🐉 dragon mythical nature
🐲 dragon-face mythical nature
🌵 cactus desert nature
🎄 christmas-tree holiday nature
🌲 evergreen tree pine nature
🌳 deciduous-tree nature
🌴 palm-tree tropical beach nature
🪴 potted-plant home nature
🌱 seedling sprout grow nature
🌿 herb leaf nature
☘️ shamrock clover irish nature
🍀 four-leaf-clover luck nature
🎍 pine-decoration bamboo japan nature
🍃 leaf-blown wind nature
🍂 fallen-leaf autumn nature
🍁 maple-leaf autumn canada nature
🪺 nest eggs bird nature
🪸 coral reef sea nature
🌾 rice sheaf grain nature
🪷 lotus flower zen nature
🌸 blossom cherry-flower spring nature
💮 white-flower stamp nature
🏵️ rosette medal nature
🌹 rose love flower nature
🥀 wilted-rose dying flower nature
🌺 hibiscus flower tropical nature
🌻 sunflower nature
🌼 bloom flower nature
🌷 tulip flower spring nature
🪹 empty-nest bird nature
🍏 green-apple fruit healthy food
🍎 red-apple fruit food
🍐 pear fruit food
🍊 tangerine orange citrus food
🍋 lemon citrus sour food
🍌 banana fruit food
🍉 watermelon fruit summer food
🍇 grapes wine fruit food
🍓 strawberry fruit food
🫐 blueberries berry fruit food
🍈 melon cantaloupe fruit food
🍒 cherries fruit food
🍑 peach fruit food
🥭 mango tropical fruit food
🍍 pineapple tropical food
🥥 coconut tropical food
🥝 kiwi fruit food
🍅 tomato vegetable food
🫒 olive oil mediterranean food
🥑 avocado toast food
🍆 eggplant aubergine vegetable food
🥕 carrot vegetable food
🌽 corn maize food
🌶️ hot-pepper spicy chili food
🫑 bell-pepper vegetable food
🥒 cucumber pickle food
🥬 leafy-green lettuce salad food
🥦 broccoli vegetable healthy food
🧄 garlic cooking food
🧅 onion cooking food
🥔 potato cooking food
🍠 sweet-potato roasted food
🥐 croissant bakery breakfast food
🥯 bagel bread bakery food
🍞 bread toast bakery food
🩸 blood drop injury food
🧀 cheese dairy food
🥚 egg breakfast food
🍳 cooking fried-egg breakfast food
🥓 bacon breakfast food
🍔 burger fast-food food
🍟 fries chips fast-food food
🍕 pizza slice italian food
🌭 hotdog sausage food
🥪 sandwich lunch food
🌮 taco mexican food
🌯 burrito wrap mexican food
🫓 flatbread pita food
🥙 stuffed-flatbread falafel food
🧆 falcon meatballs food
🍝 spaghetti pasta italian food
🍜 ramen noodle soup asian food
🍲 pot-stew soup food
🍛 curry rice indian food
🍣 sushi japanese food
🍱 bento japanese food
🥟 dumpling asian food
🍤 fried-shrimp tempura food
🍙 rice-ball onigiri japanese food
🍚 cooked-rice food
🍘 rice-cracker snack food
🍥 fish-cake swirl japan food
🥮 moon-cake festival food
🍢 oden skewer food
🧁 cupcake dessert sweet food
🍰 cake slice dessert food
🎂 birthday-cake celebration dessert food
🍮 custard pudding dessert food
🍭 lollipop candy sweet food
🍬 candy sweet food
🍫 chocolate sweet food
🍿 popcorn movie snack food
🍩 donut sweet food
🍪 cookie biscuit sweet food
🧂 salt seasoning cooking food
🥫 canned soup food
🍶 sake drink japanese food
🍺 beer drink cheers food
🍻 clinking-beers cheers drinks food
🥂 champagne celebrate drinks food
🍷 wine drink food
🥃 whiskey drink food
☕ coffee cafe drink food
🍵 tea green drink food
🧋 bubble-tea boba milk-tea drink food
🥤 cup-with-straw soda drink food
🧃 juice-box drink food
🍼 baby-bottle milk drink food
🥛 glass-of-milk dairy drink food
⚽ soccer football ball activity
🏀 basketball ball activity
🏈 american-football activity
🎾 tennis racket activity
🏐 volleyball activity
🏉 rugby activity
🥎 softball activity
🎱 billiards eight-ball activity
🏓 ping-pong table-tennis activity
🏸 badminton activity
🥊 boxing glove fight activity
🥋 martial-arts karate activity
⛳ golf flag activity
🎯 target bullseye dart activity
🎲 dice game chance activity
🧩 puzzle piece game activity
🎮 video-game controller play activity
🕹️ joystick arcade retro activity
🎰 slot-machine casino luck activity
🎳 bowling pins activity
🎣 fishing rod hobby activity
🎨 art palette paint creative activity
🎬 clapperboard movie film activity
🎤 microphone karaoke sing activity
🎧 headphones music audio activity
🎼 musical-score music notes activity
🎹 piano keyboard music activity
🥁 drum music activity
🎷 saxophone jazz music activity
🎺 trumpet brass music activity
🎻 violin orchestra music activity
🪕 banjo country music activity
🎸 guitar rock music activity
🎪 circus tent big-top activity
🛷 sled snow winter activity
⛸️ ice-skate winter activity
🎿 ski snow winter activity
🏂 snowboarder winter activity
🛹 skateboard skate activity
🚲 bicycle bike cycling activity
🏆 trophy winner award activity
🥇 gold-medal first winner activity
🥈 silver-medal second activity
🥉 bronze-medal third activity
🏅 sports-medal award activity
🎖️ military-medal honor activity
🎟️ ticket entry event activity
🎁 gift present birthday activity
🎈 balloon party celebration activity
🎊 confetti-ball party celebrate activity
🎉 party-popper celebration tada activity
✨ sparkles magic shine stars activity
🎆 fireworks celebration night activity
🕯️ candle light flame activity
💐 bouquet flowers gift activity
🧧 red-envelope money gift chinese activity
🎏 wind-banners japan festival activity
🎐 wind-chime Japan summer activity
🎃 jack-o-lantern halloween pumpkin activity
🪅 pinata party celebrate activity
🎗️ reminder-ribbon awareness activity
🧶 yarn knitting craft activity
🧵 thread sewing needle craft activity
👑 crown king royalty activity
💍 ring wedding diamond jewelry activity
💎 gem diamond jewel jewelry activity
🏔️ snow-capped-mountain peak nature-place places
🌋 volcano eruption places
🗻 mount-fuji japan places
🏕️ camping tent nature places
🏖️ beach-umbrella sand sea places
🏜️ desert cactus dunes places
🏝️ desert-island tropical places
🏟️ stadium arena event places
🏛️ classical-building architecture places
🏗️ building-construction crane places
🧱 brick wall build places
🪨 rock stone nature places
🪵 wood log timber places
🛖 hut house home places
🏘️ houses neighborhood places
🏠 home house places
🏡 house-garden home places
🏢 office-building work places
🏣 japanese-post-office mail places
🏤 post-office mail places
🏥 hospital health places
🏦 bank money places
🏨 hotel travel places
🏩 love-hotel places
🏪 convenience-store shop places
🏫 school education places
🏬 department-store mall places
🏭 factory industry places
🗼 tokyo-tower japan places
🗽 statue-of-liberty new-york places
⛪ church wedding places
🕌 mosque islam places
🕍 synagogue jewish places
⛩️ shinto-shrine japan places
🕋 kaaba mecca places
🌁 foggy-night city places
🌃 night-stars city places
🌆 cityscape-sunset dusk places
🌇 sunset city places
🌉 bridge-night night places
🌌 milky-way stars space places
🗺️ world-map travel places
🧭 compass navigation travel places
🏞️ national-park nature places
🛤️ railway-track track travel places
🛣️ motorway road highway travel places
📧 email mail envelope objects
📨 incoming-envelope mail inbox objects
📩 envelope-with-arrow mail send objects
📤 outbox-tray send upload objects
📥 inbox-tray receive download objects
📦 package box parcel delivery objects
📫 mailbox-raised-flag mail post objects
📪 mailbox-lowered-flag mail post objects
📬 open-mailbox-receiving mail mailboxes post objects
📭 open-mailbox-empty mail empty objects
📮 postbox postal mail objects
🗳️ ballot-box vote election objects
✏️ pencil write edit objects
🖊️ pen write ink objects
🖋️ fountain-pen write ink objects
🖌️ paintbrush art draw objects
🖍️ crayon draw art objects
📝 memo note write pencil-paper objects
💼 briefcase work business objects
📁 file-folder directory objects
📂 open-file-folder directory objects
🗂️ card-index-dividers organize files objects
📅 calendar date schedule objects
📆 tear-off-calendar date events objects
🗒️ spiral-notepad note objects
📈 chart-up growth trend finance objects
📉 chart-down decline loss finance objects
📊 bar-chart graph stats finance objects
📋 clipboard tasks list objects
📌 pushpin pin location objects
📍 round-pushpin location map objects
🔖 bookmark label tag objects
🚩 triangular-flag marker red objects
🏳️ white-flag surrender truce objects
🏴 black-flag pirate flag objects
🏁 chequered-flag race finish objects
🚫 no-entry禁止 ban block objects
📛 name-badge identification objects
🔍 magnifying-glass-search zoom find objects
🔎 magnifying-glass-right-search zoom find objects
🔒 lock secure private objects
🔓 unlock open security objects
🔑 key access password objects
🗝️ old-key vintage access objects
🔨 hammer build tool objects
🪓 axe chop lumber tool objects
⛏️ pick-mining tool objects
⚒️ hammer-pick tools work objects
🛠️ tools wrench fix objects
🔧 wrench spanner fix tool objects
🪛 screwdriver fix tool objects
🔩 nut-bolt hardware tool objects
⚙️ gear settings cog objects
🗜️ clamp compress vise tool objects
⚖️ balance-scale law justice objects
🦯 white-cane accessibility blind objects
🔗 link chain url objects
⛓️ chains handcuff lock objects
🧰 toolbox tools repair objects
🧲 magnet attract magnetic objects
🪜 ladder step climb tool objects
🛗 elevator lift travel objects
🚪 door exit entry objects
🪑 chair sit furniture objects
🛋️ couch-sofa furniture home objects
🛏️ bed sleep furniture objects
🚿 shower bathroom water objects
🛁 bathtub bath bathroom objects
🧼 soap clean bar objects
🪥 toothbrush hygiene bathroom objects
🪒 razor shave grooming objects
🧴 lotion-bottle skincare objects
🧷 safety-pin diaper baby objects
🧹 broom sweep clean objects
🧺 basket picnic laundry objects
🧻 roll-of-paper toilet tissue objects
🚽 toilet bathroom objects
🚰 potable-water tap fountain objects
🚱 non-potable-water dry-tap objects
🚹 men-restroom wc objects
🚺 women-restroom wc objects
🚻 restroom wc toilet objects
🛗 elevator travel places
🔋 battery charge power objects
🔌 electric-plug charger power objects
💡 idea bulb light objects
🔦 flashlight torch light objects
🏮 red-lantern lantern festival objects
🪔 diya-oil-lamp lamp light objects
📱 phone mobile smartphone objects
📲 mobile-phone-arrow send call objects
☎️ telephone landline call objects
📞 telephone-receiver call ring objects
📟 pager beep retro objects
📠 fax machine retro office objects
💻 laptop computer work objects
🖥️ desktop-computer monitor work objects
🖨️ printer print office objects
⌨️ keyboard type computer objects
🖱️ computer-mouse click computer objects
🕰️ mantel-clock time vintage objects
⏰ alarm-clock wake time objects
⏱️ stopwatch timer time objects
⌚ watch time wrist objects
🔔 bell notification ring objects
🔕 bell-no-sound mute quiet objects
📣 megaphone announce loud objects
📢 loudspeaker announcement public-address objects
❤️ red-heart love like symbols
🧡 orange-heart love symbols
💛 yellow-heart love friendship symbols
💚 green-heart love nature symbols
💙 blue-heart love trust symbols
💜 purple-heart love royalty symbols
🖤 black-heart grief dark symbols
🤍 white-heart pure love symbols
🤎 brown-heart coffee love symbols
💔 broken-heart sad breakup symbols
❣️ heart-exclamation love important symbols
💕 two-hearts love adore symbols
💞 revolving-hearts rotation love symbols
💓 beating-heart pulse love symbols
💗 growing-heart flutter love symbols
💖 sparkling-heart shine love symbols
💘 heart-with-arrow cupid love symbols
💝 heart-ribbon gift love symbols
❤️‍🔥 burning-heart passion fire symbols
❤️‍🩹 mending-heart heal recovery symbols
💌 love-letter envelope mail symbols
💟 heart-decoration decorate symbols
☮️ peace symbol hippie symbols
✝️ latin-cross cross faith symbols
☪️ star-and-crescent islam symbols
🕉️ om hinduism symbols
☸️ wheel dharma buddhism symbols
✡️ star-of-david judaism symbols
🔯 star-of-david six-pointed symbols
🕎 menorah hanukkah symbols
🔻 diamond-down shape red symbols
🔶 large-orange-diamond shape symbols
🔸 small-orange-diamond shape symbols
🔷 large-blue-diamond shape symbols
🔹 small-blue-diamond shape symbols
🔺 red-triangle-up shape warning symbols
💠 diamond-dot-inside decoration symbols
🔘 radio-button circle ui symbols
🔲 black-square-button ui symbols
🔳 white-square-button ui symbols
◾️ black-medium-small-square shape symbols
◽️ white-medium-small-square shape symbols
⬛️ black-large-square block symbols
⬜️ white-large-square block symbols
🔴 red-circle record dot symbols
🔵 blue-circle circle dot symbols
🟢 green-circle online status symbols
🟡 yellow-circle warning dot symbols
🟠 orange-circle accent symbols
🟣 purple-circle accent symbols
🟤 brown-circle accent symbols
⚪️ white-circle circle shape symbols
⚫️ black-circle circle shape symbols
▪️ black-small-square bullet symbols
▫️ white-small-square bullet symbols
✅ check-mark done success ok symbols
☑️ checkbox-checked tick form symbols
✔️ check heavy-tick done symbols
❌ cross mark delete error symbols
❎ cross-mark button cancel ui symbols
➕ plus add more symbols
➖ minus subtract less symbols
➗ divide division math symbols
✖️ multiply x math symbols
💲 dollar money cash symbols
💱 currency-exchange money symbols
™️ trademark brand symbols
©️ copyright ip symbols
®️ registered trademark symbols
🔰 japanese-symbol beginner novice symbols
❓ question-mark help unknown symbols
❔ white-question-mark query symbols
❕ exclamation-mark alert symbols
❗ exclamation-mark danger important symbols
〽️ part-alternation-mark graph symbol symbols
✳️ eight-spoked-asterisk star symbol symbols
✴️ eight-pointed-star sparkle symbol symbols
💱 exchange money currency symbols
🚸 children-crossing warning safety symbols
⚠️ warning caution alert symbols
🚧 construction barrier warning symbols
🛑 stop-sign halt symbols
🔞 no-entry-under-18 age-limit symbols
📵 no-mobile-phones silence symbols
🔇 muted-speaker volume-off symbols
🔉 speaker-medium-volume audio symbols
🔊 speaker-high-volume loud audio symbols
🔈 speaker-low-volume quiet audio symbols
🔆 bright-button sun brightness symbols
🔅 dim-button low-brightness symbols
📶 antenna-signal bars signal wifi symbols
🛜 wireless internet wifi symbols
☀️ sun weather bright symbols
🌤️ sun-behind-cloud weather symbols
⛅️ sun-behind-cloud-partly weather symbols
🌥️ sun-behind-large-cloud cloudy weather symbols
☁️ cloud weather overcast symbols
🌦️ sun-behind-rain-cloud weather symbols
🌧️ rain-cloud weather shower symbols
⛈️ cloud-with-lightning-rain storm symbols
🌩️ cloud-with-lightning storm symbols
🌨️ cloud-with-snow weather snow symbols
❄️ snowflake cold winter symbols
☃️ snowman winter cold symbols
⛄️ snowman-no-s-face winter symbols
🌬️ wind-face blowing gusty symbols
💨 dash-wind smoke fast symbols
🌪️ tornado cyclone storm symbols
🌫️ fog mist haze weather symbols
💧 droplet water sweat symbols
💦 sweat-droplets splash water symbols
☔️ umbrella-with-rain-drops rain weather symbols
🌊 wave ocean surf water symbols
🐚 spiral-shell sea beach nature-place places
`;

/** Tab order for the picker UI. */
export const emojiCategoryOrder: EmojiCategory[] = [
  "smileys",
  "people",
  "nature",
  "food",
  "activity",
  "places",
  "objects",
  "symbols",
];

/** Parsed, deduplicated dataset (first occurrence of each emoji wins). */
export const emojiData: EmojiEntry[] = (() => {
  const seen = new Set<string>();
  const out: EmojiEntry[] = [];
  for (const line of RAW.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const tokens = trimmed.split(/\s+/);
    const e = tokens[0]!;
    if (seen.has(e)) continue;
    seen.add(e);
    const c = (tokens[tokens.length - 1] ?? "objects") as EmojiCategory;
    out.push({ e, n: tokens.slice(1, -1).join(" "), c });
  }
  return out;
})();
