# Phase 3 · An offline review workflow

## Why a single file

A reviewer can download the demo and open it without a server, a package installation or an account. Node, TypeScript and esbuild are build tools only. The packaged app includes its own styles, examples, supervised text model, rules and a snapshot of the synthetic evaluation. No remote fonts, analytics or external model calls are required. A content security policy disables network connections from the page. Use fictional examples only.

## Walkthrough

1. Open ReplyGuard.html in a current desktop browser. The initial synthetic clinic reply exposes treatment details and ties a discount to removing a review. The public text is highlighted. Select a finding title to focus the matching phrase. Repeated clicks cycle through multiple matches of the same type.
2. Choose **Use rewrite** or make a manual edit. No check survives the change. Edit the template as needed and choose **Check reply**.
3. Confirm the wording, privacy and factual details before selecting **Approve locally**. Nothing is sent. Change the review or reply and open **History** to see approval cancellation.
4. Load **Hostile language** to see a tone-model warning, or **Hinglish offer** for a Romanized Hindi example. The language selector affects the proposed template only.
5. In **Evaluation**, choose **Hybrid errors** and try F16. A human can spot the accusation even though the tool returns no match. The results export includes only the synthetic comparison suite. The separate history export includes only event metadata.
6. Change tabs to keep the current draft. Choosing a sample, starting a new draft, or replaying a benchmark case replaces the current text. Refreshing starts a new session.

## Verification

The offline browser test exercises the six examples, model and rule warnings, approval controls, a changed review, literal markup, two file downloads, all 40 fixture replays and a fresh reload. It checks page width on Review, Evaluation and History at 320, 390, 768, 1024 and 1440 CSS pixels and fails on network requests or page errors. Desktop and phone layouts were also visually inspected. Browser emulation does not test a physical phone or all assistive technology.

Three extra test groups initially failed. They covered a benign “Do not worry” phrase masking an incentive, incentive exchanges across or within sentences, and direct treatment disclosures. The revised rules limit negation handling, recognize explicit exchange wording and adjacent offers, and cover more clinical phrases. The original 40 cases and their labels were unchanged. The new development examples live in tests/edge.test.mjs and are excluded from the benchmark.

## File map

- `app/` contains the HTML shell and styles. `src/ui.ts` wires controls to the engine and session.
- `scripts/pack.mjs` regenerates the results and bundles a single HTML file.
- `tests/browser.mjs` runs Chrome offline against the exact file a reviewer opens.
- `results/` contains the row-level outputs and summary counts. The package includes no user session, database, browser profile or environment file.
