// GHOST — Don't Finish the Word (terminal version)
//
// Same game as index.html in this repo, ported to the terminal so the
// make.fun grader can run it with `node main.ts` (node22, no network,
// read-only copy of the repo). Self-contained: no dependencies, no
// imports beyond node:readline, node:fs and node:path, no network, no
// file reads (it only writes one file: dossier.json into the output
// directory, see below).
//
// Deterministic: all randomness comes from a fixed-seed PRNG, so a
// demo run prints the same match and writes the same dossier.json
// every time (the grader runs the entry twice and compares output).
//
// On every run the program writes dossier.json into the directory
// named by the MAKEFUN_OUTPUT_DIR environment variable (default
// /output). The dossier describes the game — title, rules, modes,
// why it is fun and original, the dictionary, and a fixed scripted
// sample match — so a judge can compare this entry with others.
//
// Rules: two sides share one growing fragment and take turns adding a
// single letter. Whoever completes a real word (4+ letters) loses the
// round. Instead of playing a letter, challenge ("!") when you think
// the fragment can no longer become any word: a correct challenge wins
// the round, a wrong one loses it. First to 5 rounds wins the match
// (override with --rounds N).
//
// Usage:
//   node main.ts               interactive: pick a mode and play
//   node main.ts demo          non-interactive demo match (auto-plays)
//   node main.ts --rounds 3    first to 3 rounds
// When stdin is not a terminal, the game auto-plays a demo match and
// exits instead of waiting for input forever.

import * as readline from "node:readline";
import * as fs from "node:fs";
import * as path from "node:path";

// Built-in dictionary: common English words, 4-9 letters, no network.
// Identical to the dictionary in index.html (1,778 words).
const WORDS: string[] = [
  "able", "about", "above", "absent", "accent", "accept", "access", "account", "accuse", "achieve",
  "across", "action", "active", "actor", "actual", "adapt", "address", "admit", "adopt", "adult",
  "advice", "advise", "affair", "affect", "afraid", "after", "again", "against", "agency", "agent",
  "agree", "ahead", "alarm", "album", "alive", "allow", "almost", "alone", "along", "aloud",
  "already", "also", "alter", "always", "amaze", "amount", "ancient", "anger", "angle", "angry",
  "animal", "announce", "annual", "another", "answer", "anxious", "apart", "apple", "apply", "appoint",
  "approach", "approve", "area", "argue", "arise", "armed", "around", "arrive", "arrow", "artist",
  "ashamed", "asleep", "aspect", "assume", "attack", "attempt", "attend", "aunt", "author", "autumn",
  "avoid", "awake", "award", "aware", "awful", "baby", "back", "badge", "bake", "balance",
  "ball", "band", "bank", "bare", "bark", "barn", "base", "basic", "basis", "basket",
  "bath", "battle", "beach", "beam", "bean", "bear", "beard", "beast", "beat", "beauty",
  "became", "because", "become", "bedroom", "beef", "before", "begin", "behave", "behind", "being",
  "belief", "bell", "belong", "below", "belt", "bench", "bend", "benefit", "beside", "best",
  "better", "between", "beyond", "bicycle", "bill", "bird", "birth", "birthday", "bite", "black",
  "blade", "blame", "blank", "blast", "bleed", "bless", "blind", "block", "blood", "blow",
  "blue", "board", "boat", "body", "boil", "bold", "bolt", "bomb", "bond", "bone",
  "book", "boost", "boot", "border", "born", "borrow", "boss", "both", "bottle", "bottom",
  "bound", "bowl", "brain", "branch", "brave", "bread", "break", "breath", "breeze", "brick",
  "bridge", "brief", "bright", "bring", "broad", "broke", "bronze", "brook", "broom", "brother",
  "brown", "brush", "bubble", "bucket", "budget", "build", "bullet", "bunch", "burden", "burn",
  "burst", "bury", "business", "busy", "butter", "button", "buyer", "cable", "cage", "cake",
  "call", "calm", "camera", "camp", "canal", "cancel", "cancer", "candle", "canvas", "capital",
  "captain", "capture", "carbon", "card", "care", "career", "careful", "carpet", "carry", "cart",
  "case", "cash", "cast", "castle", "catch", "cattle", "cause", "cease", "ceiling", "celebrate",
  "cell", "center", "century", "certain", "chain", "chair", "chalk", "chance", "change", "channel",
  "chaos", "chapter", "charge", "charity", "chart", "chase", "cheap", "check", "cheek", "cheese",
  "chemical", "chest", "chicken", "chief", "child", "choice", "choose", "church", "circle", "citizen",
  "city", "civil", "claim", "class", "clean", "clear", "clerk", "clever", "click", "client",
  "climate", "climb", "clock", "close", "cloth", "cloud", "club", "coach", "coal", "coast",
  "coat", "code", "coffee", "coin", "cold", "collect", "college", "colony", "color", "column",
  "comb", "comedy", "comfort", "comic", "command", "comment", "common", "company", "compare", "compete",
  "complete", "complex", "compose", "compound", "concern", "concert", "conclude", "condition", "conduct", "confess",
  "confirm", "congress", "connect", "consent", "consider", "consist", "constant", "consult", "contact", "contain",
  "content", "contest", "context", "continue", "contract", "control", "convert", "cook", "cool", "cope",
  "copy", "core", "corn", "corner", "correct", "cost", "cotton", "couch", "cough", "could",
  "count", "country", "county", "couple", "courage", "course", "court", "cousin", "cover", "crack",
  "craft", "crash", "crazy", "cream", "create", "credit", "creek", "crew", "crime", "crisis",
  "critic", "crop", "cross", "crowd", "crucial", "cruel", "crush", "cultural", "culture", "cure",
  "curious", "current", "curtain", "curve", "custom", "cycle", "daily", "damage", "dance", "danger",
  "dare", "dark", "data", "date", "daughter", "dawn", "dead", "deal", "dear", "death",
  "debate", "debt", "decade", "decide", "decision", "declare", "decline", "decorate", "decrease", "deep",
  "deer", "defeat", "defend", "define", "degree", "delay", "deliver", "demand", "democracy", "deny",
  "depart", "depend", "deposit", "depth", "deputy", "derive", "describe", "desert", "design", "desk",
  "despite", "detail", "detect", "develop", "device", "devil", "devote", "diagram", "dial", "dialogue",
  "diamond", "diary", "diet", "differ", "difficult", "digital", "dinner", "direct", "dirty", "discover",
  "discuss", "disease", "dish", "dismiss", "display", "distance", "distinct", "divide", "doctor", "doll",
  "domain", "door", "dose", "double", "doubt", "down", "dozen", "draft", "drag", "drain",
  "drama", "draw", "dream", "dress", "drift", "drill", "drink", "drive", "drop", "drum",
  "duck", "dull", "dump", "during", "dust", "duty", "each", "eager", "eagle", "early",
  "earn", "earth", "ease", "east", "easy", "echo", "edge", "edit", "educate", "effect",
  "effort", "eight", "either", "elbow", "elder", "elect", "elegant", "element", "elephant", "else",
  "email", "embark", "emerge", "emotion", "employ", "empty", "enable", "enemy", "energy", "engage",
  "engine", "enjoy", "enormous", "enough", "ensure", "enter", "entire", "entry", "envelope", "equal",
  "equip", "error", "escape", "essay", "essential", "estate", "estimate", "ethics", "evening", "event",
  "every", "evidence", "evil", "exact", "exam", "example", "exceed", "except", "exchange", "excite",
  "excuse", "exercise", "exist", "exit", "expand", "expect", "expense", "expert", "explain", "explore",
  "export", "expose", "express", "extend", "extra", "face", "fact", "factor", "fail", "fair",
  "faith", "fall", "false", "familiar", "family", "famous", "fancy", "farm", "fashion", "fast",
  "fate", "father", "fault", "favorite", "fear", "feather", "feature", "feed", "feel", "fellow",
  "female", "fence", "festival", "fetch", "fever", "fiction", "field", "fierce", "fifth", "fifty",
  "fight", "figure", "file", "fill", "film", "final", "finance", "find", "fine", "finger",
  "finish", "fire", "firm", "first", "fish", "fitness", "flag", "flame", "flash", "flat",
  "flavor", "flee", "fleet", "flesh", "flight", "float", "flood", "floor", "flour", "flow",
  "fluent", "fluid", "focus", "fold", "folk", "follow", "food", "fool", "foot", "force",
  "foreign", "forest", "forget", "form", "formal", "former", "forth", "fortune", "forty", "forward",
  "found", "frame", "free", "freeze", "fresh", "friend", "front", "frost", "fruit", "fuel",
  "full", "fund", "funny", "further", "future", "gain", "galaxy", "gallery", "game", "garden",
  "garlic", "gate", "gather", "gear", "gender", "gene", "general", "genius", "gentle", "gesture",
  "ghost", "giant", "gift", "girl", "give", "glad", "glass", "global", "glory", "glove",
  "glow", "goal", "goat", "gold", "golf", "good", "govern", "grab", "grace", "grade",
  "grain", "grand", "grant", "grape", "graph", "grasp", "grass", "grateful", "grave", "gray",
  "great", "green", "greet", "grief", "grin", "grip", "grocery", "ground", "group", "grow",
  "growth", "guarantee", "guard", "guess", "guest", "guide", "guilt", "guitar", "habit", "hair",
  "half", "hall", "hand", "handle", "hang", "happen", "happy", "harbor", "hard", "harm",
  "harvest", "hate", "have", "hawk", "head", "heal", "health", "hear", "heart", "heat",
  "heavy", "height", "hello", "helmet", "help", "hence", "herb", "here", "hero", "hidden",
  "high", "hill", "hint", "hire", "history", "hobby", "hold", "hole", "holiday", "hollow",
  "holy", "home", "honest", "honey", "honor", "hope", "horizon", "horn", "horse", "hospital",
  "host", "hotel", "hour", "house", "however", "huge", "human", "humor", "hundred", "hunt",
  "hurry", "hurt", "husband", "icon", "idea", "ideal", "identify", "idle", "ignore", "image",
  "imagine", "impact", "import", "improve", "inch", "incident", "include", "income", "increase", "indeed",
  "index", "indicate", "indoor", "industry", "infant", "inform", "injury", "inner", "input", "insect",
  "inside", "insight", "insist", "inspire", "install", "instance", "instead", "insure", "intact", "intake",
  "integer", "intend", "intense", "interact", "interest", "internal", "internet", "interpret", "interrupt", "interval",
  "interview", "into", "introduce", "invent", "invest", "invite", "involve", "iron", "island", "issue",
  "item", "itself", "jacket", "jazz", "jeans", "joint", "joke", "judge", "juice", "jump",
  "just", "keen", "keep", "kick", "kill", "kind", "king", "kiss", "kitchen", "knee",
  "knife", "knock", "know", "label", "labor", "lack", "ladder", "lady", "lake", "lamp",
  "land", "language", "large", "last", "late", "laugh", "layer", "lazy", "lead", "leaf",
  "learn", "least", "leather", "leave", "lemon", "lend", "length", "lesson", "letter", "level",
  "library", "license", "life", "lift", "light", "like", "likely", "limb", "limit", "line",
  "link", "lion", "liquid", "list", "listen", "little", "live", "load", "loan", "local",
  "lock", "lonely", "long", "look", "loose", "lose", "loss", "loud", "love", "luck",
  "lunch", "machine", "magazine", "magic", "mail", "main", "major", "make", "male", "manage",
  "manner", "many", "march", "mark", "market", "marry", "mass", "master", "match", "mate",
  "math", "matter", "maybe", "mayor", "meal", "mean", "measure", "meat", "media", "meet",
  "member", "memory", "mental", "mention", "menu", "mess", "metal", "method", "middle", "might",
  "mile", "milk", "mind", "mine", "minister", "minor", "minute", "mirror", "miss", "mistake",
  "model", "modern", "moment", "money", "month", "moon", "moral", "morning", "mother", "motion",
  "motor", "mount", "mouse", "mouth", "move", "movie", "much", "music", "must", "mutual",
  "nail", "name", "narrow", "nation", "native", "nature", "near", "nearly", "neat", "necessary",
  "neck", "need", "needle", "neighbor", "neither", "nerve", "nest", "network", "never", "news",
  "next", "nice", "night", "nine", "noble", "noise", "none", "noon", "normal", "north",
  "nose", "note", "nothing", "notice", "notion", "novel", "number", "nurse", "obey", "object",
  "obtain", "obvious", "occasion", "ocean", "offer", "office", "officer", "official", "often", "once",
  "only", "open", "opera", "opinion", "oppose", "option", "orange", "order", "organ", "origin",
  "other", "outer", "output", "outside", "over", "owner", "pace", "pack", "page", "pain",
  "paint", "pair", "palace", "pale", "panel", "panic", "paper", "parade", "parent", "park",
  "part", "party", "pass", "past", "path", "patient", "pattern", "pause", "peace", "peak",
  "pencil", "people", "pepper", "perfect", "perform", "perhaps", "period", "person", "phone", "photo",
  "phrase", "pick", "picture", "piece", "pile", "pilot", "pink", "pipe", "pitch", "place",
  "plain", "plan", "plane", "planet", "plant", "plate", "play", "pleasant", "please", "plenty",
  "plot", "plus", "pocket", "poem", "poet", "point", "police", "policy", "polite", "pond",
  "pool", "poor", "popular", "port", "pose", "position", "possible", "post", "potato", "pound",
  "pour", "powder", "power", "praise", "pray", "precise", "predict", "prefer", "prepare", "present",
  "press", "pressure", "pretty", "prevent", "price", "pride", "priest", "prime", "print", "prior",
  "prison", "private", "prize", "probably", "problem", "proceed", "process", "produce", "product", "profile",
  "profit", "program", "project", "promise", "prompt", "proof", "proper", "property", "propose", "protect",
  "proud", "prove", "provide", "public", "pull", "pump", "pupil", "pure", "purpose", "push",
  "quality", "quantity", "quarter", "queen", "question", "quick", "quiet", "quite", "race", "radio",
  "rail", "rain", "raise", "range", "rank", "rapid", "rare", "rate", "rather", "reach",
  "react", "read", "ready", "real", "realm", "reason", "rebel", "recall", "receive", "recent",
  "recipe", "record", "reduce", "refer", "reflect", "reform", "refuse", "regard", "region", "regret",
  "regular", "relate", "relax", "release", "relief", "rely", "remain", "remark", "remember", "remind",
  "remote", "remove", "rent", "repair", "repeat", "replace", "reply", "report", "represent", "request",
  "rescue", "research", "reserve", "resist", "resolve", "resort", "resource", "respect", "respond", "rest",
  "result", "retire", "return", "reveal", "review", "reward", "rice", "rich", "ride", "right",
  "ring", "rise", "risk", "river", "road", "roast", "rock", "role", "roll", "roof",
  "room", "root", "rope", "rose", "rough", "round", "route", "royal", "rude", "rule",
  "rural", "rush", "safe", "sail", "salad", "sale", "salt", "same", "sand", "save",
  "scale", "scan", "scar", "scene", "scheme", "school", "science", "scope", "score", "scout",
  "scrap", "scream", "screen", "screw", "seal", "search", "season", "seat", "second", "secret",
  "section", "secure", "seed", "seek", "seem", "select", "self", "sell", "send", "senior",
  "sense", "sent", "separate", "series", "serious", "serve", "session", "settle", "seven", "several",
  "severe", "shade", "shake", "shall", "shame", "shape", "share", "sharp", "sheep", "sheet",
  "shelf", "shell", "shift", "shine", "ship", "shirt", "shock", "shoe", "shoot", "shop",
  "shore", "short", "shot", "should", "shoulder", "shout", "show", "shower", "shut", "sick",
  "side", "sigh", "sight", "sign", "signal", "silence", "silk", "silly", "silver", "similar",
  "simple", "since", "sing", "single", "sink", "sister", "site", "situation", "size", "skill",
  "skin", "skirt", "sleep", "slice", "slide", "slight", "slim", "slip", "slope", "slow",
  "small", "smart", "smell", "smile", "smoke", "smooth", "snake", "snow", "soap", "soccer",
  "social", "sock", "soft", "soil", "solar", "solid", "solve", "song", "soon", "sorry",
  "sort", "soul", "sound", "soup", "source", "south", "space", "spare", "speak", "special",
  "speed", "spell", "spend", "sphere", "spill", "spin", "spirit", "split", "spoil", "spoke",
  "sport", "spot", "spray", "spread", "spring", "square", "stable", "staff", "stage", "stair",
  "stand", "star", "start", "state", "station", "stay", "steady", "steal", "steam", "steel",
  "steep", "stem", "step", "stick", "still", "sting", "stir", "stock", "stomach", "stone",
  "stop", "store", "storm", "story", "stove", "straight", "strange", "straw", "stream", "street",
  "stress", "stretch", "strict", "strike", "string", "strip", "stroke", "strong", "struggle", "student",
  "studio", "study", "stuff", "stupid", "style", "subject", "submit", "such", "sudden", "suffer",
  "sugar", "suggest", "suit", "summer", "super", "supply", "support", "suppose", "sure", "surface",
  "surprise", "surround", "survey", "survive", "suspect", "swallow", "swan", "swear", "sweat", "sweep",
  "sweet", "swim", "swing", "switch", "symbol", "system", "table", "tackle", "tail", "take",
  "tale", "talent", "talk", "tall", "tank", "tape", "target", "task", "taste", "teach",
  "team", "tear", "technical", "tell", "temper", "temple", "tend", "tennis", "tent", "term",
  "terrible", "test", "text", "than", "thank", "that", "their", "them", "then", "theory",
  "there", "these", "they", "thick", "thief", "thin", "thing", "think", "third", "this",
  "those", "though", "thought", "thousand", "threat", "three", "throat", "through", "throw", "thumb",
  "thus", "ticket", "tide", "tiger", "tight", "till", "time", "tiny", "tired", "title",
  "toast", "today", "together", "toilet", "token", "told", "tomato", "tomorrow", "tone", "tongue",
  "tonight", "tool", "tooth", "topic", "total", "touch", "tough", "tour", "toward", "tower",
  "town", "trace", "track", "trade", "traffic", "trail", "train", "trait", "transfer", "trap",
  "travel", "tray", "treat", "tree", "trend", "trial", "tribe", "trick", "trip", "troop",
  "trouble", "truck", "true", "trust", "truth", "tube", "tune", "turn", "twelve", "twenty",
  "twice", "twin", "type", "typical", "ugly", "ultimate", "unable", "uncle", "under", "unfair",
  "unfold", "unhappy", "uniform", "union", "unique", "unit", "united", "universe", "unknown", "unless",
  "unlike", "until", "upon", "upper", "upset", "urban", "urge", "useful", "usual", "vacation",
  "vague", "valid", "valley", "value", "various", "vast", "vegetable", "vehicle", "vendor", "venture",
  "verb", "verify", "version", "very", "vessel", "veteran", "victim", "victory", "video", "view",
  "village", "visit", "visual", "vital", "voice", "volume", "vote", "wage", "wait", "wake",
  "walk", "wall", "want", "warm", "warn", "wash", "waste", "watch", "water", "wave",
  "weak", "wealth", "weapon", "wear", "weather", "wedding", "week", "weigh", "weight", "weird",
  "welcome", "well", "west", "wheel", "when", "where", "which", "while", "whip", "whisper",
  "white", "whole", "wide", "wife", "wild", "will", "wind", "window", "wine", "wing",
  "winner", "winter", "wipe", "wire", "wise", "wish", "within", "without", "witness", "wolf",
  "woman", "wonder", "wood", "wool", "word", "work", "world", "worry", "worth", "would",
  "wound", "wrap", "wrist", "write", "wrong", "xenon", "yard", "year", "yell", "yellow",
  "yield", "young", "youth", "zebra", "zero", "zigzag", "zone", "zoom",
];

const WORD_SET: Set<string> = new Set(WORDS);
const PREFIX_SET: Set<string> = new Set();
for (const w of WORDS) {
  for (let i = 1; i <= w.length; i++) PREFIX_SET.add(w.slice(0, i));
}

// A fragment is a completed word when it is in the dictionary and at
// least 4 letters long.
function isWord(f: string): boolean {
  return f.length >= 4 && WORD_SET.has(f);
}

// A fragment is alive when some dictionary word starts with it.
// The empty fragment is alive: every word starts with it.
function isAlive(f: string): boolean {
  return f === "" || PREFIX_SET.has(f);
}

// Letters you may play without losing at once: the new fragment must
// still be a live prefix, and must not itself be a finished word.
function safeLetters(f: string): string[] {
  const out: string[] = [];
  for (let c = 97; c <= 122; c++) {
    const g = f + String.fromCharCode(c);
    if (PREFIX_SET.has(g) && !isWord(g)) out.push(String.fromCharCode(c));
  }
  return out;
}

// Letters that kill the fragment: no dictionary word starts with it.
function deadLetters(f: string): string[] {
  const out: string[] = [];
  for (let c = 97; c <= 122; c++) {
    const g = f + String.fromCharCode(c);
    if (!PREFIX_SET.has(g)) out.push(String.fromCharCode(c));
  }
  return out;
}

// Deterministic PRNG (mulberry32) with a fixed seed. Every random
// choice in the game goes through this, so demo runs are identical
// on every run. No Date.now, no Math.random anywhere in this file.
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function (): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = createRng(0x47484f53); // fixed seed ("GHOS")

function pickLetter(arr: string[]): string {
  return arr[Math.floor(rng() * arr.length)];
}

type Difficulty = "easy" | "normal" | "tricky";

// Ghost's move. Returns { letter, bluff }. It never plays a letter that
// completes a word while a safe letter exists.
function aiChoose(f: string, difficulty: Difficulty): { letter: string; bluff: boolean } {
  const safe = safeLetters(f);
  if (safe.length === 0) {
    // Doomed either way: bluff with a dead end and hope the other side
    // does not challenge — better than completing a word and losing now.
    const dead = deadLetters(f);
    if (dead.length) return { letter: pickLetter(dead), bluff: true };
    return { letter: "a", bluff: false }; // no move left at all: lose
  }
  if (difficulty === "easy") return { letter: pickLetter(safe), bluff: false };
  // Normal / Tricky: trap the opponent — pick the safe letter that
  // leaves them the fewest safe replies.
  let best = safe[0];
  let bestReplies = Infinity;
  for (const l of safe) {
    const replies = safeLetters(f + l).length;
    if (replies < bestReplies) {
      bestReplies = replies;
      best = l;
    }
  }
  // Tricky only bluffs from a loose position (trapping failed: the
  // opponent still has 3+ safe replies), and only sometimes.
  if (difficulty === "tricky" && bestReplies >= 3 && rng() < 0.1) {
    const dead = deadLetters(f);
    if (dead.length) return { letter: pickLetter(dead), bluff: true };
  }
  return { letter: best, bluff: false };
}

// A challenge wins exactly when the fragment cannot become any word.
function challengeWins(f: string): boolean {
  return !isAlive(f);
}

const args: string[] = process.argv.slice(2);
let target = 5;
const roundsIdx = args.indexOf("--rounds");
if (roundsIdx >= 0 && args[roundsIdx + 1]) {
  const n = parseInt(args[roundsIdx + 1], 10);
  if (Number.isFinite(n) && n >= 1 && n <= 9) target = n;
}
const demoMode = args.includes("demo") || !process.stdin.isTTY;

function showFragment(fragment: string): string {
  return fragment ? fragment.toUpperCase().split("").join(" ") : "(empty)";
}

function main(): void {
  console.log("GHOST — Don't Finish the Word");
  console.log("Add one letter per turn. Complete a real word (4+ letters) and you lose the round.");
  console.log("Type ! instead of a letter to challenge a dead-end fragment. First to " + target + " rounds wins.");
  console.log("Dictionary: " + WORDS.length + " words. Type q to quit.\n");

  if (demoMode) {
    const demo = runDemo();
    writeDossier(demo);
    return;
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q: string): Promise<string> =>
    new Promise((resolve) => rl.question(q, (a: string) => resolve(a)));
  void playInteractive(rl, ask).finally(() => {
    rl.close();
    writeDossier(null);
  });
}

async function playInteractive(
  rl: readline.Interface,
  ask: (q: string) => Promise<string>,
): Promise<void> {
  const modeAnswer = (await ask("Mode: [1] You vs Ghost  [2] Two players? ")).trim();
  const vsCpu = modeAnswer !== "2";
  let difficulty: Difficulty = "normal";
  if (vsCpu) {
    const d = (await ask("Ghost difficulty: [1] Easy  [2] Normal  [3] Tricky? ")).trim();
    difficulty = d === "1" ? "easy" : d === "3" ? "tricky" : "normal";
  }
  const nameA = "You";
  const nameB = vsCpu ? "Ghost" : "Player 2";
  const nameA2 = vsCpu ? "You" : "Player 1";
  let scoreA = 0;
  let scoreB = 0;
  let starterIsA = true;

  for (let round = 1; scoreA < target && scoreB < target; round++) {
    console.log("\n--- Round " + round + "  (" + nameA2 + " " + scoreA + " - " + scoreB + " " + nameB + ") ---");
    let fragment = "";
    let turnIsA = starterIsA;
    starterIsA = !starterIsA;
    while (true) {
      const turnName = turnIsA ? nameA2 : nameB;
      console.log("Fragment: " + showFragment(fragment) + (fragment && !isAlive(fragment) ? "  (dead end — challenge it with !)" : ""));
      if (vsCpu && !turnIsA) {
        if (fragment !== "" && !isAlive(fragment)) {
          console.log("Ghost challenges \"" + fragment + "\" — correct, a dead end. Ghost take the round.");
          scoreB++;
          break;
        }
        const mv = aiChoose(fragment, difficulty);
        fragment += mv.letter;
        console.log("Ghost plays " + mv.letter.toUpperCase() + "  -> " + showFragment(fragment));
        if (isWord(fragment)) {
          console.log("GHOST completed \"" + fragment + "\" — a real word. Ghost loses the round.");
          scoreA++;
          break;
        }
        turnIsA = true;
        continue;
      }
      const raw = (await ask(turnName + ", letter / ! challenge / q quit: ")).trim().toLowerCase();
      if (raw === "q" || raw === "quit") {
        console.log("Match abandoned. Final: " + nameA2 + " " + scoreA + " - " + scoreB + " " + nameB + ".");
        return;
      }
      if (raw === "!" || raw === "challenge") {
        if (fragment === "") {
          console.log("Nothing to challenge yet — play a letter first.");
          continue;
        }
        if (challengeWins(fragment)) {
          console.log("Correct! \"" + fragment + "\" cannot become any word. " + turnName + " take the round.");
          if (turnIsA) scoreA++; else scoreB++;
        } else {
          console.log("Wrong — \"" + fragment + "\" can still become a word. " + turnName + " lose the round.");
          if (turnIsA) scoreB++; else scoreA++;
        }
        break;
      }
      if (!/^[a-z]$/.test(raw)) {
        console.log("One letter a-z, or ! to challenge.");
        continue;
      }
      fragment += raw;
      console.log(turnName + " plays " + raw.toUpperCase() + "  -> " + showFragment(fragment));
      if (isWord(fragment)) {
        console.log("\"" + fragment + "\" is a real word. " + turnName + " lose the round.");
        if (turnIsA) scoreB++; else scoreA++;
        break;
      }
      turnIsA = !turnIsA;
    }
    console.log("Score: " + nameA2 + " " + scoreA + " - " + scoreB + " " + nameB);
    if (scoreA >= target || scoreB >= target) {
      const champ = scoreA >= target ? nameA2 : nameB;
      console.log("\n" + champ + " win the match " + scoreA + "-" + scoreB + "!");
    }
  }
  void rl;
}

// Non-interactive demo: both sides auto-play so a grader (or a piped
// run with no terminal) sees a complete match instead of a hang.
// Fully deterministic: every random choice comes from the fixed-seed
// PRNG, so two runs print the same match.
function runDemo(): { scoreA: number; scoreB: number; winner: string } {
  console.log("[demo mode: auto-playing a match, Ghost (Normal) vs Ghost (Tricky)]");
  let scoreA = 0;
  let scoreB = 0;
  let starterIsA = true;
  for (let round = 1; scoreA < target && scoreB < target; round++) {
    let fragment = "";
    let turnIsA = starterIsA;
    starterIsA = !starterIsA;
    while (true) {
      if (fragment !== "" && !isAlive(fragment)) {
        console.log("Round " + round + ": " + (turnIsA ? "A" : "B") + " challenges \"" + fragment + "\" — correct, dead end.");
        if (turnIsA) scoreA++; else scoreB++;
        break;
      }
      const mv = aiChoose(fragment, turnIsA ? "normal" : "tricky");
      fragment += mv.letter;
      console.log("Round " + round + ": " + (turnIsA ? "A" : "B") + " plays " + mv.letter.toUpperCase() + "  -> " + showFragment(fragment));
      if (isWord(fragment)) {
        console.log("Round " + round + ": \"" + fragment + "\" is a word — " + (turnIsA ? "A" : "B") + " lose the round.");
        if (turnIsA) scoreB++; else scoreA++;
        break;
      }
      turnIsA = !turnIsA;
    }
  }
  console.log("\nDemo match over: A " + scoreA + " - " + scoreB + " B. Winner: " + (scoreA >= target ? "A" : "B") + ".");
  return { scoreA, scoreB, winner: scoreA >= target ? "A" : "B" };
}

// ---------------------------------------------------------------------------
// Dossier: a fixed description of the game for the judge, written to
// MAKEFUN_OUTPUT_DIR/dossier.json on every run. Everything here is
// constant — no timestamps, no random content — so two runs produce
// byte-identical files.
// ---------------------------------------------------------------------------

// A fixed scripted sample match: nine rounds, first to 5, played by
// two sides A and B. The letters are fixed; the outcomes are computed
// below with the real game rules (isWord / isAlive / challengeWins),
// so the record is genuine and deterministic.
interface ScriptStep {
  player: string;
  action: string; // a letter, or "!" to challenge
}

interface ScriptRound {
  starter: string;
  steps: ScriptStep[];
}

const SAMPLE_MATCH_SCRIPT: ScriptRound[] = [
  {
    starter: "A",
    steps: [
      { player: "A", action: "q" },
      { player: "B", action: "u" },
      { player: "A", action: "e" },
      { player: "B", action: "e" },
      { player: "A", action: "b" },
      { player: "B", action: "!" },
    ],
  },
  {
    starter: "B",
    steps: [
      { player: "B", action: "x" },
      { player: "A", action: "y" },
      { player: "B", action: "!" },
    ],
  },
  {
    starter: "A",
    steps: [
      { player: "A", action: "g" },
      { player: "B", action: "h" },
      { player: "A", action: "o" },
      { player: "B", action: "s" },
      { player: "A", action: "t" },
    ],
  },
  {
    starter: "B",
    steps: [
      { player: "B", action: "z" },
      { player: "A", action: "e" },
      { player: "B", action: "b" },
      { player: "A", action: "r" },
      { player: "B", action: "a" },
    ],
  },
  {
    starter: "A",
    steps: [
      { player: "A", action: "j" },
      { player: "B", action: "a" },
      { player: "A", action: "z" },
      { player: "B", action: "z" },
    ],
  },
  {
    starter: "B",
    steps: [
      { player: "B", action: "q" },
      { player: "A", action: "u" },
      { player: "B", action: "i" },
      { player: "A", action: "c" },
      { player: "B", action: "k" },
    ],
  },
  {
    starter: "A",
    steps: [
      { player: "A", action: "w" },
      { player: "B", action: "o" },
      { player: "A", action: "l" },
      { player: "B", action: "f" },
    ],
  },
  {
    starter: "B",
    steps: [
      { player: "B", action: "s" },
      { player: "A", action: "n" },
      { player: "B", action: "o" },
      { player: "A", action: "w" },
    ],
  },
  {
    starter: "A",
    steps: [
      { player: "A", action: "f" },
      { player: "B", action: "i" },
      { player: "A", action: "r" },
      { player: "B", action: "e" },
    ],
  },
];

interface SampleMove {
  player: string;
  action: string;
  fragment: string;
  note: string;
}

interface SampleRound {
  round: number;
  starter: string;
  moves: SampleMove[];
  result: string;
  score: string;
}

interface SampleMatch {
  format: string;
  players: string[];
  rounds: SampleRound[];
  winner: string;
  final_score: string;
}

// Play the fixed script through the real rules and record what happens.
function simulateSampleMatch(): SampleMatch {
  let scoreA = 0;
  let scoreB = 0;
  const rounds: SampleRound[] = [];
  for (let r = 0; r < SAMPLE_MATCH_SCRIPT.length; r++) {
    const script = SAMPLE_MATCH_SCRIPT[r];
    const moves: SampleMove[] = [];
    let fragment = "";
    let result = "";
    for (const step of script.steps) {
      if (step.action === "!") {
        if (challengeWins(fragment)) {
          result = step.player + " challenges \"" + fragment + "\" — correct, a dead end. " + step.player + " win the round.";
          moves.push({ player: step.player, action: "!", fragment, note: "challenge correct: \"" + fragment + "\" cannot become any word" });
          if (step.player === "A") scoreA++; else scoreB++;
        } else {
          result = step.player + " challenges \"" + fragment + "\" — wrong, it can still become a word. " + step.player + " lose the round.";
          moves.push({ player: step.player, action: "!", fragment, note: "challenge wrong: \"" + fragment + "\" can still become a word" });
          if (step.player === "A") scoreB++; else scoreA++;
        }
        break;
      }
      fragment += step.action;
      if (isWord(fragment)) {
        result = step.player + " plays " + step.action.toUpperCase() + " and completes \"" + fragment + "\", a real word. " + step.player + " lose the round.";
        moves.push({ player: step.player, action: step.action, fragment, note: "\"" + fragment + "\" is a real word, so " + step.player + " lose the round" });
        if (step.player === "A") scoreB++; else scoreA++;
        break;
      }
      if (!isAlive(fragment)) {
        moves.push({ player: step.player, action: step.action, fragment, note: "fragment is now a dead end — it can be challenged" });
      } else {
        moves.push({ player: step.player, action: step.action, fragment, note: "fragment still a live prefix" });
      }
    }
    rounds.push({
      round: r + 1,
      starter: script.starter,
      moves,
      result,
      score: scoreA + "-" + scoreB,
    });
    if (scoreA >= 5 || scoreB >= 5) break;
  }
  return {
    format: "first to 5 rounds",
    players: ["A", "B"],
    rounds,
    winner: scoreA >= 5 ? "A" : "B",
    final_score: scoreA + "-" + scoreB,
  };
}

interface DemoResult {
  scoreA: number;
  scoreB: number;
  winner: string;
}

function buildDossier(demo: DemoResult | null): Record<string, unknown> {
  const dossier: Record<string, unknown> = {
    title: "GHOST — Don't Finish the Word",
    tagline: "A word game where finishing a word loses.",
    description:
      "GHOST is a word game where two sides share one growing fragment and take turns adding a single letter. " +
      "Whoever completes a real word (4+ letters) loses the round. The twist: you are not building a word — " +
      "you are building a word-shaped hole, and trying to make the other player fall into it. Every move is " +
      "a bet on the dictionary: steer the fragment toward letters with no way out, and bluff a dead end when " +
      "you dare — but a bluffed fragment can be challenged.",
    rules: {
      turn: "Two sides share one growing fragment and take turns adding a single letter.",
      lose_by_finishing: "Whoever completes a real word (4+ letters) loses the round.",
      challenge: "Instead of playing a letter, challenge with '!' when you think the fragment can no longer become any word. A correct challenge wins the round; a wrong one loses it.",
      match: "First to 5 rounds wins the match.",
    },
    modes: [
      { id: "easy", name: "Ghost (Easy)", description: "Plays a random safe letter." },
      { id: "normal", name: "Ghost (Normal)", description: "Sets traps: picks the safe letter that leaves the opponent the fewest safe replies." },
      { id: "tricky", name: "Ghost (Tricky)", description: "Sets traps like Normal, and from a loose position sometimes bluffs a dead-end fragment, hoping the opponent will not challenge it." },
      { id: "two_player", name: "Two players, same keyboard", description: "Pass-and-play with the same rules." },
    ],
    how_to_play: [
      "Run 'node main.ts' and pick a mode, or open index.html in a browser.",
      "On your turn, type one letter (a-z) to add it to the shared fragment, or type '!' to challenge.",
      "If the fragment is a dead end (no dictionary word starts with it), a correct challenge wins the round.",
      "If you complete a real word, you lose the round.",
      "First to 5 rounds wins the match.",
    ],
    why_fun:
      "Every move is a bet on the dictionary: you must know which letters can still become words and which ones " +
      "strand the fragment. Steering toward Q, X and Z traps, and daring to bluff a dead end, turns spelling into " +
      "a mind game — losing by winning (finishing a word) flips the usual word-game goal upside down.",
    originality:
      "Most word games reward finishing words; GHOST punishes it. The challenge move adds a bluffing layer rare in " +
      "word games: a player can deliberately play a dead end and bet the opponent will not spot it. The same game " +
      "ships as both a browser page (index.html) and a terminal program (main.ts) sharing one dictionary.",
    dictionary: {
      words: WORDS.length,
      word_length: "4-9 letters",
      note: "Hand-written common English words; identical to the dictionary in the browser version (index.html).",
    },
    entrypoint: "main.ts — runs with Node 22, no dependencies, no network, no file reads.",
    sample_match: simulateSampleMatch(),
  };
  if (demo) {
    dossier.demo_match = {
      players: "Ghost (Normal) vs Ghost (Tricky)",
      format: "first to " + target + " rounds",
      score: demo.scoreA + "-" + demo.scoreB,
      winner: demo.winner,
    };
  }
  return dossier;
}

// Write dossier.json into the output directory (MAKEFUN_OUTPUT_DIR,
// default /output). Deterministic content, mode 0644.
function writeDossier(demo: DemoResult | null): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  try {
    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, "dossier.json");
    const text = JSON.stringify(buildDossier(demo), null, 2) + "\n";
    fs.writeFileSync(file, text, "utf8");
    fs.chmodSync(file, 0o644);
    console.log("Dossier written to dossier.json");
  } catch (e) {
    console.error("Warning: could not write dossier.json to " + outDir + ": " + String(e));
  }
}

main();
