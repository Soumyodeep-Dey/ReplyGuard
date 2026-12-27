// Local, deterministic supervised text classifier. Training examples are authored
// for this demo. Only the tone category uses ML. No customer text is learned.
export const hostile = [
  'you are lying about this incident',
  'stop lying to everyone',
  "that's a made up story",
  'your story is a lie',
  "don't waste our time",
  'stop wasting our time',
  'what absolute nonsense',
  'you sound ridiculous',
  'your claims are absurd',
  'you people are impossible',
  'you have no idea what you are talking about',
  'you are making things up',
  'you invented the story',
  'ridiculous nonsense again',
  'you made it all up',
  'stop spreading lies',
  'your fault entirely',
  'you deserve what you got',
  'tum jhooth bolte ho',
  'jhooth mat bolo',
  'aap bilkul jhoot bol rahe hain',
  'bakwaas band karo',
  'tumhari galti hai',
  'aap time waste kar rahe ho',
  'such absurd accusations',
];
export const courteous = [
  'we are sorry for the delay',
  'please tell us more about what happened',
  'thank you for making time',
  'we understand your concern',
  'we made an error',
  'we can look into this privately',
  'we want to understand your story',
  'sorry for taking up your time',
  'we appreciate you contacting us',
  'we regret your experience',
  'thank you for bringing this up',
  'we have made changes',
  'the issue is our fault',
  'we value your time and feedback',
  'our service fell short',
  'we take claims seriously',
  'let us make this right',
  'we are reviewing the incident now',
  'we apologise',
  'please provide details privately',
  'contact us to discuss the matter',
  'hum maafi chahte hain',
  'aapki baat samajh rahe hain',
  'samay dene ke liye shukriya',
  'hum is par kaam kar rahe hain',
];
function tokens(text: string) {
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  return [...new Set([...words, ...words.slice(1).map((w, i) => words[i] + ' ' + w)])];
}
// TF-IDF nearest-neighbour with binary term frequencies and cosine similarity.
// Unseen terms add to the query norm so a single match is not conclusive.
function train() {
  const rows = [...hostile, ...courteous].map(tokens);
  const df = new Map<string, number>();
  for (const row of rows) for (const word of row) df.set(word, (df.get(word) ?? 0) + 1);
  const weight = (word: string) => (1 + Math.log((rows.length + 1) / ((df.get(word) ?? 0) + 1))) ** 2;
  const norm = (row: string[]) => Math.sqrt(row.reduce((v, x) => v + weight(x), 0)) || 1;
  const norms = rows.map(norm);
  return (text: string) => {
    const words = tokens(text),
      lookup = new Set(words),
      len = norm(words);
    let pos = 0,
      neg = 0;
    rows.forEach((row, i) => {
      const common = row.filter((w) => lookup.has(w));
      if (!common.some((x) => x.includes(' ')) && common.length < 3) return;
      const score = common.reduce((v, x) => v + weight(x), 0) / (norms[i] * len);
      if (i < hostile.length) pos = Math.max(pos, score);
      else neg = Math.max(neg, score);
    });
    // A similarity margin, never a probability or confidence percentage.
    return pos >= 0.26 && pos - neg >= 0.1;
  };
}
export const predictTone = train();
