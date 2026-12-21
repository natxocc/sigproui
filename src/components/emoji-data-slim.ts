/* ==========================================================================
   Slim emoji dataset: the ~100 most commonly used emojis.
   Same line format as emoji-data.ts: "<emoji> <keywords…> <category>".
   Standalone for now — not wired into EmojiPicker.
   ========================================================================== */

export interface EmojiSlimEntry {
  /** The emoji character(s). */
  e: string;
  /** Lowercase search keywords, space separated. */
  n: string;
  /** Category (same names as the full dataset). */
  c: string;
}

const RAW = `
😀 grinning happy smile joy smileys
😂 joy laugh tears smileys
😊 blush shy smile happy smileys
😍 heart-eyes love crush smileys
🥰 smiling-hearts love adore smileys
😎 cool sunglasses smileys
🤔 thinking hmm smileys
😢 cry sad tear smileys
😭 sob cry sad smileys
😡 rage angry mad smileys
😱 scream fear shock smileys
😴 sleep tired zzz smileys
🤗 hug hugging smileys
🥳 party celebrate smileys
👋 wave hello hi people
👍 thumbs-up like yes people
👎 thumbs-down dislike no people
👏 clap applause people
🙏 pray thanks please people
💪 muscle strong flex people
🤝 handshake deal people
👉 point-right people
👈 point-left people
✌️ victory peace people
🤞 fingers-crossed luck people
👌 ok perfect people
🫶 heart-hands love people
🤷 shrug idk people
🌳 tree nature
🌲 evergreen tree pine nature
🌸 blossom flower nature
🌹 rose flower nature
🌻 sunflower nature
🌈 rainbow nature
☀️ sun sunny nature
🌙 moon night nature
⭐ star nature
🌟 glowing-star sparkle nature
❄️ snowflake cold nature
🔥 fire hot nature
🍕 pizza food
🍔 burger food
🍟 fries food
🍣 sushi food
🍎 apple food
🍌 banana food
🍓 strawberry food
🍰 cake food
🎂 birthday-cake food
☕ coffee food
🍺 beer food
🍷 wine food
⚽ soccer football activity
🏀 basketball activity
🎾 tennis activity
🎮 game gaming activity
🎯 target dart activity
🎉 party tada activity
🎨 art paint activity
🎵 music note activity
🎬 movie film activity
📸 camera photo activity
🏆 trophy win activity
🥇 gold medal first activity
🚗 car places
🚀 rocket space places
✈️ airplane plane places
🏠 house home places
🏢 office building places
🌍 earth globe world places
🗺️ map places
⛰️ mountain places
🏖️ beach places
🌆 city sunset places
💻 laptop computer objects
📱 phone mobile objects
⌨️ keyboard objects
🖥️ desktop monitor objects
💡 bulb idea light objects
🔋 battery objects
📦 box package objects
✏️ pencil edit objects
📌 pin objects
🔑 key objects
🛠️ tools wrench objects
⏰ alarm clock objects
💰 money bag objects
💳 credit card objects
❤️ heart love red symbols
💔 broken-heart symbols
💯 hundred perfect score symbols
✅ check done symbols
❌ cross no symbols
❗ exclamation important symbols
❓ question help symbols
⚠️ warning symbols
♻️ recycle symbols
✨ sparkles symbols
⚡ lightning zap symbols
➕ plus add symbols
➖ minus remove symbols
🔔 bell notify symbols
`;

/** Parsed slim dataset. */
export const emojiDataSlim: EmojiSlimEntry[] = RAW.trim()
  .split("\n")
  .map((line) => {
    const [e, ...rest] = line.trim().split(/\s+/);
    const c = rest.pop() ?? "";
    return { e: e!, n: rest.join(" "), c };
  });
