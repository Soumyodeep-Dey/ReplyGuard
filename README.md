# ReplyGuard

**Soumyodeep Dey**  
Software Engineering Intern, Brotherhood Intelligence  
Independent prototype for the Brotherhood Team Intern Challenge, January 2027

A local review step for public responses. A merchant can inspect a warning, rewrite the reply, check it again and explicitly approve one revision. The app cannot publish anything.

## Try it in one minute

1. Download **ReplyGuard.html** and open it in a current desktop browser. If using Drive, download the file first. A preview may show the source. No server, login, API key or installation is needed.
2. The synthetic clinic example starts with two required edits. Select **Review incentive** to locate the offer. Choose **Use rewrite**, **Check reply**, tick the review confirmation, then **Approve locally**.
3. Type a space in the reply. **History** will show that the approval was cancelled. Refresh to reset this tab.
4. Open **Evaluation** and select **Hybrid errors**. Try F16. The checker misses an accusation. This is why every reply still needs a person.

Keep real reviews out of the prototype. It can miss private information and misread language. Everything in the examples, training set and evaluation set is synthetic.

## What is implemented

- TypeScript rules locate contact information, health details, review incentives, direct insults and promises that need confirmation. The product heuristics do not establish policy compliance.
- A local, supervised nearest-neighbour classifier adds tone warnings. It uses 50 labelled example phrases. English and limited Romanized Hindi are supported. Rewrites use editable templates.
- The latest check belongs to one review, reply and revision. Blocking findings prevent approval. Warnings require manual confirmation. Editing either text cancels a prior approval.
- History and reports export as separate JSON files. History omits the user's text. The evaluation export contains the labelled synthetic test set. No text is sent to a service.

## Reproduce the build

Use Node.js 22.13 or newer and npm. In the extracted source directory run the following commands. Only the development setup requires packages from the registry.

```sh
npm ci
npm run verify
npm run test:ui
```

The verify command compiles strict TypeScript, runs the Node tests, regenerates both evaluation reports and bundles the HTML. The UI tests use headless Google Chrome. If Chrome is unavailable, install Playwright Chromium with `npx playwright install chromium` and set `RG_BROWSER=chromium` in your shell before the UI test. In PowerShell use `$env:RG_BROWSER = 'chromium'`. A clean build recreates the standalone file. No credentials are required.

## Evidence and documentation

| Phase | What to inspect |
| --- | --- |
| 1. Scope | [Problem, sources, boundaries and acceptance checks](docs/01-scope.md) |
| 2. Engine | [Rules, classifier, thresholds, approval and evaluation](docs/02-checks.md) |
| 3. Interface | [Walkthrough, browser checks and fixes](docs/03-interface.md) |
| 4. Handoff | [Engineering roadmap, uncertainty and rollback](docs/04-handoff.md) |

The [40-case evaluation](results/benchmark.json) found 19 of 20 designed risk cases and no false alarms in 20 controls. The classifier added two detections over the rules. The [nine-case pilot](results/pilot.json) is a separate, partly overlapping exploration. These small development sets cannot estimate performance on real reviews. The [test log](results/verification.txt) records the build and offline browser checks.

## Attribution and disclosure

The applicant supplied the challenge, role, scope and time constraints. OpenAI Codex researched the public sources, proposed and implemented the prototype, wrote the synthetic examples, tests, documentation and plan, ran the checks and assembled a captioned walkthrough from the working app. The runtime classifier is local and independent of Codex. The repository contains no Brotherhood code, customer records, credentials, third-party testimonials or official branding.

Build tools are [TypeScript](https://www.typescriptlang.org/), [esbuild](https://esbuild.github.io/), [Node's test runner](https://nodejs.org/api/test.html) and [Playwright](https://playwright.dev/). The lockfile records package versions. The public product and policy sources are linked in [Phase 1](docs/01-scope.md).
