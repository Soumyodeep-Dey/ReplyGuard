# Phase 2 · Detection and approval

## How a check works

The source review is optional. Only the draft is checked. A location-specific allowlist would eventually be needed for public business contacts. Today the demo allows support@example.com and some explicitly labelled business numbers. It can confuse public contacts and customer data.

1. TypeScript patterns in src/engine.ts record UTF-16 offsets in the unchanged text. Contact, clinical, direct attack and apparent incentive matches require edits. A promise requires verification. Some incentive checks look at two adjacent sentences. Negations, punctuation and wording can fool them.
2. The supervised classifier in src/tone.ts compares each sentence with 25 hostile and 25 courteous synthetic phrases. Binary word and adjacent-word features receive inverse document frequency weights. The closest hostile match must score at least 0.26 by cosine similarity and exceed the nearest courteous match by 0.10. These cutoffs are heuristics. A match adds a warning, never a block. The model does not learn from input. It recognizes a limited set of English and Romanized Hindi expressions. It cannot reliably infer sarcasm, context or intent.
3. Model failure discards all model predictions, keeps rule findings and prompts for manual tone review. The suggested response selects an English or Hinglish template based on delay or billing words in the review. The template copies no customer text. Recheck it like any other edit.
4. Session.check saves an in-memory snapshot with a revision number. The approval method compares text, context and revision, refuses a second approval and requires human confirmation. An edit clears the result and cancels approval immediately. The 50 most recent events store only timestamps, actions, revisions, mode and categories. Refreshing closes the session. The export omits user text.

## Evaluation

The initial pilot reproduces nine exploratory probes, including four harmless lines flagged by the original regex. The main 40-case set has 20 positives and 20 controls. It was committed before the engine, visible while developing it, and partly overlaps the pilot. Results cannot be pooled. All strings are authored examples, with no reviewers, customers or identifiable records. There is no independent validation set.

Run `npm run evaluate`. An alert of either severity counts as a flag. Precision divides correctly flagged risky cases by all flags. Recall divides them by all labelled risky cases. Category mismatches are tracked separately. See results/benchmark.json for every input and output.

| Method | Correct alerts | False alarms | Misses | Correct passes |
| --- | ---: | ---: | ---: | ---: |
| Keyword probe | 8 | 8 | 12 | 12 |
| Rules | 17 | 0 | 3 | 20 |
| Rules and tone classifier | 19 | 0 | 1 | 20 |

The keyword probe only knows email-like tokens, discounts, vouchers and refunds. The more informative comparison is rules versus the hybrid. The classifier caught F15 and F17 but missed the indirect accusation in F16. A clean screen cannot authorize publication. The small designed set supports regression testing only. This test did not measure business impact, real-world accuracy or time saved.

## Checks run

Fourteen Node tests passed through this phase, covering the pilot, fixtures, span offsets, modelling, failure behaviour, revision consistency, explicit approval, and text-free history. Production authorization would require an authenticated service, server-side checks and atomic revision control. The browser demo offers none of those guarantees.
