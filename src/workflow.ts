import { inspect, type Report, type Code } from './engine.js';
type Entry = {
  action: 'checked' | 'approved' | 'approval cancelled';
  revision: number;
  when: string;
  codes: Code[];
  mode: Report['mode'];
};
type Snapshot = { reply: string; review: string; revision: number; report: Report };
// An active revision is intentionally process-local. No approval survives a reload.
export class Session {
  #snapshot?: Snapshot;
  #revision = 0;
  #approved = false;
  #events: Entry[] = [];
  constructor(private readonly checkText: (s: string) => Report = inspect) {}
  get approved() {
    return this.#approved;
  }
  get events() {
    return structuredClone(this.#events);
  }
  get version() {
    return this.#revision;
  }
  get report() {
    return this.#snapshot ? structuredClone(this.#snapshot.report) : undefined;
  }
  #record(action: Entry['action']) {
    const s = this.#snapshot!;
    this.#events.unshift({
      action,
      revision: s.revision,
      when: new Date().toISOString(),
      mode: s.report.mode,
      codes: [...new Set(s.report.hits.map((h) => h.code))],
    });
    this.#events.length = Math.min(this.#events.length, 50);
  }
  edit() {
    if (this.#approved) this.#record('approval cancelled');
    this.#snapshot = undefined;
    this.#approved = false;
  }
  check(review: string, reply: string) {
    this.edit();
    const report = this.checkText(reply);
    this.#snapshot = { review, reply, revision: ++this.#revision, report: structuredClone(report) };
    this.#record('checked');
    return report;
  }
  approve(review: string, reply: string, revision: number, acknowledged: boolean) {
    const s = this.#snapshot;
    if (!s || s.review !== review || s.reply !== reply || s.revision !== revision)
      throw Error('Recheck the edited draft.');
    if (this.#approved) throw Error('Already approved.');
    if (s.report.hits.some((h) => h.level === 'block')) throw Error('Resolve required edits first.');
    if (!acknowledged) throw Error('Confirm your review first.');
    this.#approved = true;
    this.#record('approved');
  }
}
