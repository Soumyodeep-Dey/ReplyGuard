# Phase 1 · Define a testable problem

**Decision** | Can a merchant spot a risky sentence before approving a public reply? A useful check should explain its trigger and preserve ordinary service recovery language.

## Evidence and limits

- [Brotherhood Reviews](https://brotherhoodintelligence.com/) describes a pilot with private feedback, AI reply drafts and merchant approval. This prototype fits between drafting and approval. No internal data or defect reports were available. Existing safeguards, error rates and adoption are unknown.
- [Google Business Profile guidance](https://support.google.com/business/answer/3474122?hl=en) says replies are public and advises protecting private information and avoiding personal attacks.
- [Google Maps policy](https://support.google.com/contributionpolicy/answer/7400114?hl=en) prohibits incentives for reviews, changes or removal, and allows business contact information. This motivates testing a legitimate support email beside a customer email.
- [US HHS case summary](https://www.hhs.gov/hipaa/for-professionals/compliance-enforcement/agreements/manasa/index.html) documents an example of the risk outside Brotherhood. It establishes neither a local legal requirement nor a finding about this product.
- [Engineering role](https://www.brotherhood.team/opportunities/software-engineering-intern-560m) emphasizes narrowly scoped delivery and failure tests. The January 2027 challenge brief supplied by the applicant sets the research, prototype, testing and disclosure requirements.

## Acceptance checks

1. Run a portable demo without keys or network access. Use invented test strings only. Never present them as customers, business results or testimonials.
2. Explain exact spans for possible personal contacts, clinical details, incentivized reviews, personal attacks and commitments needing verification. Separate product heuristics from policy.
3. Offer an editable alternative. Recheck edits. Require explicit approval of the current revision. Keep history free of raw text and never dispatch messages.
4. Compare a simple keyword baseline, rules alone and a hybrid on the same labelled fixtures. Include difficult negatives and report failures.
5. Let a reviewer run the tests and inspect results. Publish no private data or credentials.

**Out of scope** | Access to merchant accounts, analyzing real customer records, permanent identity verification, automatic publishing and production integrations.
