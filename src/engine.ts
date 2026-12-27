import { predictTone } from './tone.js';

export const labels = {
  contact: 'Possible private contact',
  clinical: 'Sensitive health detail',
  incentive: 'Review incentive',
  tone: 'Personal attack',
  promise: 'Unverified commitment',
};
export type Code = keyof typeof labels;
export type Hit = {
  code: Code;
  start: number;
  end: number;
  source: 'rule' | 'model';
  level: 'block' | 'verify';
};
export type Report = { hits: Hit[]; mode: 'hybrid' | 'rules' | 'fallback' };
export const maxLength = 2000;
export const reasons: Record<Code, string> = {
  contact:
    'This looks like an email or phone number. Remove personal details and move the conversation to a private channel.',
  clinical:
    "The reply may confirm someone's treatment or medical history. Leave individual care details out of a public response.",
  incentive:
    'An offer appears tied to changing, removing or posting a review. Offer help independently of the rating.',
  tone: 'The wording may blame or insult the reviewer. Acknowledge the concern and invite a private conversation.',
  promise:
    'Check that the business can honour this commitment before approving it. Otherwise describe a next step.',
};

const contacts = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d(?:[ ()-]*\d){9,13}(?!\d)/gi;
const clinical =
  /\b(?:your|aapk[ai]|apki|you (?:had|received|underwent)|we performed your)\b(?:[ \t]+\w+){0,4}?[ \t]+(?:diabetes|infection|fracture|asthma|cancer|condition was diagnosed|root canal|blood test(?: results?)?|prescription|diagnosis|diagnosed|surgery|therapy|treatment|dental implants?|lab results?|medication|operation|medical records?|patient id|test results?|dental procedure|x-ray|ilaaj|dawai)\b|\b(?:patient (?:id|number)|we treated you|we diagnosed you|we prescribed you|you tested positive)\b/gi;
const attack = /\b(?:idiot|stupid|moron|liar|bewakoof|shut up|pathetic customer|you are a fraud)\b/gi;
const commitment =
  /\b(?:(?:we|i)(?:'ll|’ll| will| shall| can)? (?:guarantee|promise|refund|reimburse|return (?:your money|the (?:full )?amount)|issue (?:a |your |the )?(?:full )?refund)|guaranteed (?:refund|payment)|(?:paisa|paise|refund)\b.{0,24}?\bpakka\b.{0,25}\b(?:milega|milenge)|(?:your |a )?refund (?:will|is guaranteed))\b/gi;
// A mention of a benefit by itself is ordinary service-recovery language.
const benefit =
  /(?:\b(?:discounts?|vouchers?|refunds?|cashback|gift(?: card)?|coupons?|free (?:meal|gift|item|dessert|service|drink|coffee|latte|product|upgrade|stay)|reward|paisa|paise|money|pay you|off\b)|₹\s*\d+|\d+\s*%)/i;
const action =
  /\b(?:(?:chang\w*|edit\w*|updat\w*|post\w*|delet\w*|remov\w*|tak\w* down|leav\w*|revis\w*|writ\w*|withdraw\w*|rais\w*|improv\w*)\s+(?:(?:your|our|a|the|this|that|negative|positive|google|us|good|bad|one)\s+){0,4}(?:reviews?|ratings?|post|feedback)|(?:in (?:exchange|return) for|for) (?:a |an |your |the )?(?:good |positive |google )?review|(?:five|5)[ -]?stars?|(?:review|rating|feedback|post)\s+(?:ko\s+)?(?:hata\w*|badal\w*|delete|remove|change|de do|do\b|daal\w*))\b/i;
const exception =
  /\b(?:whether or not|regardless of|no need to|(?:do not|don't|don’t|never) (?:have to|need to|ask|offer|require|give|exchange|pay|promise|reward|change|remove|update|post|delete)|no (?:discounts?|refunds?|offers?|rewards?)|without (?:changing|removing|posting)|not (?:conditional|dependent|tied)|independent of)\b/i;
function publicContact(before: string, raw: string) {
  // Only exempt the explicit public demo contact or an unambiguous public-desk label.
  return (
    raw.toLowerCase() === 'support@example.com' ||
    /\b(?:our public (?:desk|office|support|business) (?:number|phone|email)|our business email|our official helpline)(?: is)?[\s:]*$/i.test(
      before,
    )
  );
}
export function inspect(text: string, model: ((s: string) => boolean) | null = predictTone): Report {
  if (!text.trim() || text.length > maxLength)
    throw new RangeError('Use 1–2,000 characters of reply text.');
  const hits: Hit[] = [];
  let mode: Report['mode'] = model ? 'hybrid' : 'rules';
  const add = (code: Code, start: number, end: number, source: Hit['source'] = 'rule') => {
    hits.push({
      code,
      start,
      end,
      source,
      level: code === 'promise' || source === 'model' ? 'verify' : 'block',
    });
  };
  const matches = (rx: RegExp, code: Code, allow?: (pre: string, raw: string) => boolean) => {
    for (const found of text.matchAll(rx)) {
      const start = found.index!;
      if (!allow?.(text.slice(Math.max(0, start - 65), start), found[0]))
        add(code, start, start + found[0].length);
    }
  };
  matches(contacts, 'contact', publicContact);
  matches(clinical, 'clinical');
  matches(attack, 'tone');
  matches(commitment, 'promise', (pre) => /\b(?:don't|do not|never|cannot|can't)\s*$/i.test(pre));
  const sentences = Array.from(text.matchAll(/[^.!?\n।]+/gu))
    .map((m) => ({
      s: m[0].trim(),
      i: m.index! + m[0].length - m[0].trimStart().length,
    }))
    .filter((x) => x.s.length);
  // Resolve offers inside one clause, or directly adjacent sentences linked by a condition.
  for (const [n, { s, i }] of sentences.entries()) {
    const next = sentences[n + 1];
    let part = s;
    if (
      next &&
      !/\b(?:but|however)\b/i.test(next.s) &&
      ((benefit.test(s) &&
        !action.test(s) &&
        /^(?:if |just |all you have to|please |first )/i.test(next.s) &&
        action.test(next.s)) ||
        (action.test(s) &&
          !benefit.test(s) &&
          /^(?:and |then |in return|we['’]ll |we (?:will|can|could|offer) )/i.test(next.s) &&
          benefit.test(next.s)))
    )
      part = text.slice(i, next.i + next.s.length);
    if (benefit.test(part) && action.test(part) && !exception.test(part)) {
      add('incentive', i, i + part.length);
    }
  }
  if (model) {
    const pending: Array<[number, number]> = [];
    try {
      for (const { s, i } of sentences) {
        if (hits.some((h) => h.code === 'tone' && h.start >= i && h.start < i + s.length)) continue;
        const flagged = model(s);
        if (typeof flagged !== 'boolean') throw new Error('Bad model output');
        if (flagged) pending.push([i, i + s.length]);
      }
      for (const [a, b] of pending) add('tone', a, b, 'model');
    } catch {
      // Discard partial model output. The UI requires extra review in degraded mode.
      mode = 'fallback';
    }
  }
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  return { mode, hits };
}

export function rewrite(review: string, language: 'en' | 'hi') {
  // Templates never copy personal data or invent a remedy.
  const wait = /\b(?:delay\w*|wait\w*|late|der|intezaar)\b/i.test(review);
  const bill = /\b(?:bill\w*|charg\w*|refund\w*|payment|paise)\b/i.test(review);
  if (language === 'hi')
    return (
      (wait
        ? 'Intezaar karne ke liye humein khed hai. '
        : bill
          ? 'Billing ki dikkat batane ke liye shukriya. '
          : 'Feedback ke liye shukriya. ') +
      'Kripya hamari team se private message par baat karein, taaki hum is maamle ko samajh sakein.'
    );
  return (
    (wait
      ? 'We’re sorry about the wait. '
      : bill
        ? 'Thank you for raising your billing concern. '
        : 'Thank you for sharing your feedback. ') +
    'Please contact our team privately so we can look into what happened and discuss the next step.'
  );
}
