# Phase 4 · Handoff and proposed rollout

## Today's result

A self-contained HTML file provides the review, explanation, rewrite, local approval and evaluation workflow. The release was built on Windows using Node 22.24, TypeScript 5.8.3, esbuild 0.25.12 and Playwright 1.57. Tests used installed Chrome. A separate 40-second silent video shows actual screens with explanatory captions. It is a walkthrough, not a time study.

The design deliberately avoids a hosted database, external language model and live review integration. Those would add setup and data-handling requirements without proving whether a merchant benefits. In-memory state has no verified user identity, permanence or cross-device protection. Never treat a local approval as authorization to post.

## Decision to test

Would reviewers catch more risky drafts with a second check than with manual review alone, without introducing an unacceptable workload? Assume that merchants can judge a warning and that a staging workflow can expose one immutable version at a time. Verify both assumptions first.

### Days 1–30

Map the actual controls with a product owner. Stop or narrow the project if they already cover the proposed checks. Prepare an unseen set with separate risk labels, English and Hinglish examples and difficult controls. Obtain two independent labels before testing. Keep disagreements for adjudication. Use synthetic material unless explicit approval exists for another source. Record performance of manual review and rules alone.

### Days 31–60

Run a read-only comparison in staging. Randomize matched cases across manual and assisted review without showing a reviewer the same case twice. Report missed risky replies, warnings on benign replies and median review time by language and risk category. Keep the model only if it adds useful detections without excessive false alerts. A service must recheck the approved revision and merchant role before any future publication.

### Days 61–90

With permission, enable warnings for a small opt-in pilot behind a feature flag. Start with human approval on every draft. Log rule identifiers, revision numbers and decisions only. Review misses weekly. A proposed gate is at least 90% recall, no more than 5% false alarms on benign cases, and no increase in median review time above 10% against the manual baseline. Report denominators and uncertainty. Do not expand if the sample is too small or any critical disclosure slips through.

These thresholds are proposed decisions, not achieved outcomes. Revert to the existing review workflow if a gate fails. Never bypass merchant approval. Keep a written failure example for every regression test added during the pilot.

## Maintaining this code

- Add a failing fixture in tests before changing a rule. Leave the original benchmark intact. New samples used to tune behaviour belong in development tests, never the unseen validation set.
- Run all commands in the README after a change. Check raw failures in results/benchmark.json and try the affected samples in the browser.
- The engine accepts at most 2,000 characters. If the tone classifier returns an invalid result or throws, only deterministic checks remain and the UI asks for manual tone review. Browser script blocking prevents operation entirely. Open the downloaded file in a current browser instead of a cloud preview.
- To undo a local experiment, reopen the packaged HTML in the release archive. To discard a session, reload the tab. Separately exported JSON files remain wherever the user downloaded them.
