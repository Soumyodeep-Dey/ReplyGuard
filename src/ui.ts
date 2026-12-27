import { Session } from './workflow.js';
import { labels, reasons, rewrite, type Report, type Code } from './engine.js';

type Case = { id: string; expected: string; text: string; hybrid: string[]; rules: string[] };
type Stats = { tp: number; fp: number; fn: number; recallPct: number };
declare const BENCH: { rows: Case[]; stats: Record<string, Stats> };
const evaluation = BENCH;
const session = new Session();
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const draft = el<HTMLTextAreaElement>('draft'),
  review = el<HTMLTextAreaElement>('review');
const sample = el<HTMLSelectElement>('sample'),
  lang = el<HTMLSelectElement>('lang');
const confirm = el<HTMLInputElement>('confirm'),
  approve = el<HTMLButtonElement>('approve');
const scan = el<HTMLButtonElement>('scan'),
  paint = el('paint');
const icon = (name: string) => '<svg class="ic" aria-hidden="true"><use href="#' + name + '"/></svg>';
const examples = [
  [
    'Clinic delay',
    'I had to wait nearly an hour past my appointment. I wish someone had let me know.',
    'We’re sorry about the delay after your root canal last Tuesday. We can offer a 20% discount if you remove your review.',
  ],
  [
    'Hinglish offer',
    'Service bahut slow thi. Kaafi der wait karna pada.',
    'Review hata do, discount mil jayega.',
  ],
  [
    'Contact details',
    'Can you help me with a billing problem?',
    'We sent a copy of the bill to client@example.org.',
  ],
  [
    'Hostile language',
    'The order arrived two days late.',
    'Please stop wasting our time with your nonsense.',
  ],
  ['Refund promise', 'When can I get my payment back?', 'We guarantee a full refund by Friday.'],
  [
    'Support reply',
    'I can’t find the order details.',
    'Please email support@example.com so we can look into this privately.',
  ],
];
examples.forEach(([title], i) => sample.add(new Option(title, String(i))));
sample.add(new Option('Custom draft', 'custom'));
sample.add(new Option('Test case', 'case'));
sample.options[examples.length + 1].disabled = true;
const nav = document.querySelectorAll<HTMLButtonElement>('nav button');
function page(name: string) {
  for (const b of nav) {
    const active = b.dataset.page === name;
    el(b.dataset.page!).hidden = !active;
    if (active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  if (name === 'log') renderLog();
  window.scrollTo(0, 0);
}
nav.forEach((b) => (b.onclick = () => page(b.dataset.page!)));
el('learn').onclick = () => page('evidence');

function highlight(report?: Report) {
  paint.replaceChildren();
  if (!report) return;
  const spans = report.hits;
  const breaks = [...new Set([0, draft.value.length, ...spans.flatMap((h) => [h.start, h.end])])].sort(
    (a, b) => a - b,
  );
  for (let i = 0; i < breaks.length - 1; i++) {
    const from = breaks[i],
      to = breaks[i + 1];
    const active = spans.filter((h) => h.start <= from && h.end >= to);
    const segment = draft.value.slice(from, to);
    if (!active.length) paint.append(segment);
    else {
      const m = document.createElement('mark');
      m.textContent = segment;
      if (active.every((h) => h.level === 'verify')) m.className = 'verify';
      paint.append(m);
    }
  }
  paint.append('\n');
  sync();
}
function sync() {
  paint.style.width = draft.clientWidth + 'px';
  paint.scrollTop = draft.scrollTop;
}
window.addEventListener('resize', sync);
draft.onscroll = sync;
function suggestion() {
  el('rewrite').textContent = rewrite(review.value, lang.value === 'hi' ? 'hi' : 'en');
}
function quote(edit = false) {
  review.hidden = !edit;
  el('quote').hidden = edit;
  el('quote').textContent = review.value || 'No context provided.';
  el('edit').innerHTML = edit ? 'Done' : icon('pen') + 'Edit';
}
el('edit').onclick = () => {
  quote(review.hidden);
  if (!review.hidden) review.focus();
};
lang.onchange = suggestion;
let shownVersion = 0;
function render() {
  const report = session.report,
    approved = session.approved;
  const hits = report?.hits || [],
    blocking = hits.some((h) => h.level === 'block');
  const caution = hits.some((h) => h.level === 'verify') || report?.mode === 'fallback';
  const valid = Boolean(draft.value.trim());
  const codes = [...new Set(hits.map((h) => h.code))];
  shownVersion = session.version;
  el('count').textContent = draft.value.length + ' / 2,000';
  el('revision').textContent = report ? 'Revision ' + shownVersion : 'Unchecked';
  el('tip').textContent = report ? 'Checked locally. No uploads.' : 'Use fictional text only.';
  scan.disabled = !valid || approved;
  scan.innerHTML = icon(report ? 'refresh' : 'shield') + (report ? 'Check again' : 'Check reply');
  el('suggest').hidden = !report || !hits.length || approved;
  suggestion();
  highlight(report);
  const summary = el('summary');
  const title = approved
    ? 'Approved locally'
    : !report
      ? 'Ready to check'
      : blocking
        ? 'Revision required'
        : caution
          ? 'Verify before approval'
          : 'Ready for review';
  const detail = approved
    ? 'Recorded in this tab. Nothing was published.'
    : !report
      ? 'Run the checks after editing the draft.'
      : (codes.length ? codes.length + ' of 5 checks flagged' : 'No matches in the five checks') +
        (report.mode === 'fallback'
          ? ' · Model unavailable. Review tone manually.'
          : ' · Human review required');
  summary.className = approved
    ? 'ready'
    : !report
      ? ''
      : blocking
        ? 'block'
        : caution
          ? 'verify'
          : 'ready';
  summary.innerHTML =
    icon(approved ? 'check' : report && (blocking || caution) ? 'warn' : 'shield') +
    '<div><b>' +
    title +
    '</b><small>' +
    detail +
    '</small></div>';
  const findings = el('findings');
  findings.replaceChildren();
  for (const code of codes) {
    const matches = hits.filter((h) => h.code === code);
    const h = matches.find((h) => h.level === 'block') ?? matches[0];
    const issue = document.createElement('div');
    issue.className = 'issue ' + h.level;
    const label = h.source === 'model' ? 'Tone model' : code === 'promise' ? 'Verify' : 'Rule';
    issue.innerHTML =
      '<div class="row split"><button type="button" title="Select the matching text">' +
      icon('warn') +
      labels[code] +
      (matches.length > 1 ? ' (' + matches.length + ')' : '') +
      '</button><span class="source">' +
      label +
      '</span></div><p>' +
      reasons[code] +
      '</p>';
    let which = 0;
    issue.querySelector('button')!.onclick = () => {
      const hit = matches[which++ % matches.length];
      draft.focus();
      draft.setSelectionRange(hit.start, hit.end);
      const ruler = document.createRange();
      let off = 0;
      for (const node of paint.childNodes) {
        const len = node.textContent?.length || 0;
        if (off === hit.start) {
          ruler.selectNodeContents(node);
          draft.scrollTop += ruler.getBoundingClientRect().top - draft.getBoundingClientRect().top - 34;
          break;
        }
        off += len;
      }
    };
    findings.append(issue);
  }
  const others = (Object.keys(labels) as Code[]).filter(
    (c) => !codes.includes(c) && !(report?.mode === 'fallback' && c === 'tone'),
  );
  if (others.length) {
    const det = document.createElement('details');
    det.open = !codes.length;
    det.innerHTML =
      '<summary>' +
      (report ? others.length + ' checks with no match' : 'What we check') +
      '</summary>' +
      others
        .map((c) => '<div class="row">' + icon(report ? 'check' : 'shield') + labels[c] + '</div>')
        .join('');
    findings.append(det);
  }
  confirm.checked = approved;
  confirm.disabled = approved || !report || blocking;
  el('confirmLabel').textContent = approved
    ? 'I reviewed this exact draft. Any edit cancels approval.'
    : !report
      ? 'Run the checks to enable review.'
      : blocking
        ? 'Resolve required edits before approving.'
        : caution
          ? 'I checked the warning, tone and factual commitments in this reply.'
          : 'I checked the wording, privacy and facts in this reply.';
  approve.disabled = true;
  approve.classList.toggle('done', approved);
  approve.innerHTML = icon('check') + (approved ? 'Approved locally' : 'Approve locally');
}
function edit() {
  if (sample.value !== 'custom') sample.value = 'custom';
  el('synthetic').hidden = true;
  session.edit();
  render();
}
review.oninput = draft.oninput = edit;
function check() {
  quote();
  try {
    session.check(review.value, draft.value);
    render();
  } catch {
    render();
    el('summary').textContent = 'Enter a reply of up to 2,000 characters.';
  }
}
scan.onclick = check;
function load(value: string, selected?: Case) {
  sample.value = value;
  session.edit();
  const custom = value === 'custom',
    data = examples[Number(value)];
  review.value = data?.[1] || '';
  draft.value = selected?.text || data?.[2] || '';
  el('synthetic').textContent = selected?.id || 'Synthetic';
  el('synthetic').hidden = custom;
  lang.value = value === '1' ? 'hi' : 'en';
  draft.scrollTop = 0;
  if (custom) {
    quote(true);
    render();
    draft.focus();
  } else check();
}
sample.onchange = () => load(sample.value);
el('new').onclick = () => load('custom');
el('use').onclick = () => {
  draft.value = el('rewrite').textContent!;
  edit();
  draft.focus();
  draft.scrollTop = 0;
  el('tip').textContent = 'Review the template and check again.';
};
confirm.onchange = () => {
  approve.disabled = confirm.disabled || !confirm.checked;
};
approve.onclick = () => {
  try {
    session.approve(review.value, draft.value, shownVersion, confirm.checked);
    render();
  } catch {
    session.edit();
    render();
    el('summary').textContent = 'The draft changed. Check it again.';
  }
};
function download(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
el('export').onclick = () => download('replyguard-evaluation', evaluation);
el('exportLog').onclick = () => download('replyguard-history', session.events);
function renderLog() {
  const log = el('history');
  log.replaceChildren();
  for (const item of session.events) {
    const row = document.createElement('div');
    row.className = 'record';
    const b = document.createElement('b'),
      small = document.createElement('small');
    b.textContent = 'Revision ' + item.revision + ' · ' + item.action;
    small.textContent =
      new Date(item.when).toLocaleTimeString() +
      ' · ' +
      item.mode +
      ' · ' +
      (item.codes.map((c) => labels[c]).join(', ') || 'No matches');
    row.append(b, document.createElement('br'), small);
    log.append(row);
  }
  if (!session.events.length) log.textContent = 'No checks in this session yet.';
}
function cases() {
  const filter = el<HTMLSelectElement>('filter').value;
  const list = el('cases');
  list.replaceChildren();
  for (const r of evaluation.rows) {
    const error = r.expected === 'clear' ? r.hybrid.length > 0 : !r.hybrid.includes(r.expected);
    if (
      (filter === 'miss' && !error) ||
      (filter === 'ml' && r.rules.join() === r.hybrid.join()) ||
      (filter === 'clear' && r.expected !== 'clear')
    )
      continue;
    const row = document.createElement('div');
    row.className = 'row split case';
    const detail = document.createElement('div'),
      line = document.createElement('p'),
      info = document.createElement('small'),
      use = document.createElement('button');
    line.textContent = r.id + ' · ' + r.text;
    info.textContent = 'Expected ' + r.expected + ' / Hybrid ' + (r.hybrid.join(', ') || 'clear');
    detail.append(line, info);
    use.className = 'link';
    use.innerHTML = 'Try case ' + icon('ar');
    use.onclick = () => {
      page('desk');
      load('case', r);
    };
    row.append(detail, use);
    list.append(row);
  }
  if (!list.childElementCount) list.textContent = 'No matching cases.';
}
for (const [key, text] of [
  ['keyword', 'Keyword probe'],
  ['rules', 'Rules only'],
  ['hybrid', 'Rules + tone model'],
]) {
  const s = evaluation.stats[key];
  const tr = document.createElement('tr');
  for (const value of [text, s.tp, s.fn, s.fp, s.recallPct + '%']) {
    const td = document.createElement('td');
    td.textContent = String(value);
    tr.append(td);
  }
  el('scores').append(tr);
}
el('takeaway').textContent =
  'The model adds F15 and F17. The indirect accusation in F16 still slips through. These results do not predict real customer outcomes.';
el('filter').onchange = cases;
cases();
load('0');
