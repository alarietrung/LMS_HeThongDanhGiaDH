# MITUNI LMS — Improvement Plan

Updated: 2026-10-13

## Purpose and evidence

This document turns the previous source-code review into an implementation backlog for Antigravity. The current target is an individual development project, not an institutional deployment. The required development and acceptance path must work locally without paid services, organizational tenants or billing accounts.

Technical findings below originate from the 2026-09-30 review. Reinspect current code and reproduce each issue before implementing it: another agent may already have changed the behavior. No new application tests were run for this documentation revision. Existing QA results must not be presented as evidence that these items have been fixed. This is not a claim of complete specification coverage or production readiness.

## Mandatory zero-service-cost boundary

- Use the owner's existing computer, local storage and software that can be used without a subscription or usage charge. This does not promise zero electricity, hardware or internet costs.
- Do not require a credit card, billing activation, trial credits, time-limited trials or a service that bills automatically after a free allowance. A cloud free tier is not the default development architecture.
- Do not purchase domains, hosting, managed databases, object storage, transactional email/SMS, paid monitoring, AI APIs, plagiarism APIs, hosted test devices or app-store developer memberships.
- Prefer the existing stack and local implementations. Verify licenses and transitive dependencies before adding a tool; record its exact version, license and any restrictions. Open source does not automatically mean every hosted edition or use case is free.
- Do not enable external integrations, create cloud resources or send data to third-party services. Retain existing optional adapters without enabling them; do not delete them merely to satisfy this plan.
- Mocks are permitted only for external service contracts and must be visibly labeled as simulated. Core submissions, grades, permissions and persistence must work against real local code and storage, not hardcoded success responses.
- These constraints apply to all phases. Paid or institutional integrations are deferred, not acceptance blockers. Any later change to this boundary requires a separate explicit owner decision.

### Baseline and bounded alternatives

| Area | Required local path | Deferred / not required |
| --- | --- | --- |
| App runtime | Existing Node/npm workspaces, Next.js and NestJS on localhost | Cloud hosting, purchased domain, public deployment |
| Database | Existing persistent PGlite; optional locally installed PostgreSQL for compatibility tests | Managed database subscriptions |
| Files | Existing local file adapter with ownership checks | Azure Blob or other billed object storage |
| Authentication | Existing development-only demo accounts; test server-side roles and sessions | Entra tenant and Microsoft 365 organization provisioning |
| Jobs | Verify existing no-Redis behavior; add local queue tests only if needed | Managed Redis; no new broker solely for this plan |
| Meetings and SIS | Labeled fixtures/mock adapters and manual JSON import | Live Teams/Graph, real institutional SIS credentials |
| Notifications | Persisted in-app notifications; test delivery through local fixtures | Paid email/SMS/push services |
| QA | Existing Node tests; local browser automation if added after license review | Paid browser farms or mandatory hosted CI |
| Mobile | Responsive web/PWA, browser emulation and devices already available | Mandatory native packaging or app-store publication |
| Operations | Local logs, health checks and backup/restore into isolated directories | Paid observability and cloud backup subscriptions |

The local development path is not a public-production configuration. Current production guards require external configuration; do not disable them, set demo authentication in production or claim this plan makes public deployment safe. If a production-like local mode becomes necessary, propose a separate scoped change with equivalent security checks.

## Working constraints

- Read the project rules under `.agents/rules/` and the workflow in `.agents/skills/mituni-safe-change/SKILL.md` before changing code.
- Preserve existing user changes, data, submissions, grades, uploads and applied migrations. Do not reset, reseed or delete them.
- Implement one bounded item at a time. Avoid unrelated refactoring and replacing working modules.
- Do not commit, push, deploy, change production services or contact real users without authorization.
- Do not invent academic policy. Ask the owner to resolve the decisions listed below before implementing dependent behavior.
- Report actual changes, commands run, results and remaining limitations. Never mark an item complete solely because its UI exists.

## Phase 1 — Assessment integrity

### 1.1 Prevent older submissions from overwriting the selected grade

Priority: P1. Source: `apps/api/src/learning/assessments.ts`, submission grading handler previously reviewed near line 216. Line numbers may change.

The handler accepts a submission ID, but updates a shared grade keyed by student and assignment. Grading an older submission can therefore overwrite the grade from a newer submission.

Required decision: should the effective grade use the latest submission, the highest score, or an explicitly selected submission? Do not assume the answer.

Implementation scope:

- Make the selected attempt and effective grade relationship explicit.
- Enforce the agreed policy server-side, including grader permissions and concurrent updates.
- Preserve submission history and audit who changed the effective grade.

Acceptance:

- Automated regression: submit A, submit B, grade B, then grade A. The effective grade follows the approved policy and does not change accidentally.
- Test unauthorized grading, concurrent updates, invalid scores and a single-submission assignment.
- Student and lecturer views show the same effective grade and correct attempt.

### 1.2 Define released-grade behavior during resubmission or quiz retakes

Priority: P1. Multiple attempts exist while grades are represented by one effective row per assessment.

Required decision: keep the published grade visible, temporarily hide it, or move it back to draft while the next attempt is pending? Define assignment and quiz behavior separately if needed.

Acceptance:

- Document the approved state transitions and implement them consistently in the API and UI.
- Test a published grade followed by a new attempt, grading, and publication.
- Draft grades remain inaccessible to students through both UI and API.

## Phase 2 — Complete data and end-to-end verification

### 2.1 Remove silent report and list truncation

Priority: P2. Reviewed examples: CLO outcome report capped at 1,000 rows in `workspace.ts`; analytics capped at 100 students in `collaboration/social.ts`; fixed limits also exist in support replies and other lists.

Implementation scope:

- Inventory capped queries and distinguish bounded previews from complete reports.
- Add pagination with stable ordering, total counts and clear continuation information where appropriate.
- Make exports complete using batched retrieval; explicitly label intentional limits.
- Ensure recent support replies remain accessible beyond the current limit.

Acceptance:

- Test datasets above each relevant boundary, including over 1,000 CLO rows and over 100 students/replies.
- Users can reach all authorized records without duplicates or omissions.
- Export totals match the authorized source dataset, and filters remain consistent across pages.

### 2.2 Add browser end-to-end regression tests

Priority: P2. Existing tests cover parts of API and business logic; a full automated browser journey was not found during review.

Minimum journeys:

- Login and role-based access restrictions.
- Content editing and autosave where supported.
- Student assignment submission, lecturer grading, publication and student visibility.
- Quiz attempt, refresh/reconnection, submission and result visibility.
- File upload/download authorization and mobile navigation.

Acceptance:

- Use isolated test accounts and fixtures, never real institutional records.
- Tests run reproducibly with documented commands and fail on broken permissions or grade visibility.
- Preserve existing checks; do not skip failing tests or weaken assertions to obtain a pass.
- Local commands are the acceptance path. Hosted CI is optional and requires explicit authorization plus verification of current account/repository allowances; no paid runner, billing activation or automatic overage is permitted.

## Phase 3 — Local integration and recovery readiness

### 3.1 Verify the complete local development path

Priority: P2. Validate the existing PGlite/local-files/development-auth path without requiring Microsoft Entra/Graph Teams, Azure Blob or any cloud subscription. Optional service adapters are outside the required acceptance scope.

Acceptance:

- Use isolated local fixtures and a separate test database/upload directory. Do not create an organization tenant or use the real school's accounts.
- Verify local authentication, role mapping, permissions, file persistence, supported no-Redis job behavior and restart recovery.
- Verify external adapter contracts using labeled mocks, including timeout/failure behavior. Report live integration as unverified, not passed.
- Confirm the required local workflows do not make chargeable API calls or depend on external credentials. Document outbound requests such as package downloads separately; do not claim fully offline installation unless verified.
- Native execution is sufficient; Docker is optional. If used, verify the owner's eligibility for free Docker Desktop personal use and inspect Compose before launch. Do not run the existing production profile unchanged or weaken its guards to bypass configuration errors.
- Record exact environment, commands and observed results, including unavailable services.
- Keep credentials out of source, logs, screenshots and reports.

### 3.2 Perform a database and file restore drill

Priority: P2. A local backup is not proof of recoverability.

Acceptance:

- Stop the owning PGlite process before copying the embedded database; back up database and uploads consistently and restore into a separate local disposable environment. For optional local PostgreSQL, use its supported backup tools.
- Compare user, enrollment, submission, grade and file counts; open representative restored files.
- Document manual backup/restore commands, the observed recovery time and known limitations. Organizational RPO/RTO commitments are not required for this personal project.
- Never overwrite the active project database or storage to perform this drill.

### 3.3 Strengthen operational controls

Priority: P2/P3 for local data safety, not enterprise operations.

- Define local upload quotas and abandoned-upload cleanup. Existing MIME/size checks are not malware scanning; do not require a paid scanning API or claim files are malware-free. Any optional local scanner requires license/resource review and explicit verification.
- Use existing local health endpoints and logs to make failures actionable; document manual troubleshooting. Do not introduce a monitoring subscription or enterprise SLA.
- Test cleanup on fixtures with a preview/dry-run before enabling destructive behavior.

## Phase 4 — Mobile usability, accessibility and maintainability

### 4.1 Test real devices and accessibility

Priority: P3. Prior viewport checks do not replace physical Android/iPhone and Safari testing or an accessibility audit.

Acceptance:

- Verify Vietnamese text, mobile keyboard behavior, menus, dialogs, uploads and quiz recovery on devices already available to the owner. If an iPhone/Android device is unavailable, record the gap; do not purchase hardware or a hosted device subscription.
- Check keyboard-only use, focus restoration, visible focus, labels, contrast and screen-reader announcements.
- Record the tested devices/browsers and unresolved issues. Do not claim native iOS/Android delivery from PWA support alone.

### 4.2 Improve Vietnamese search

Priority: P3. Reviewed search uses ILIKE and PostgreSQL `simple` text search; accent-insensitive matching and ranking need an explicit behavior definition.

Acceptance:

- Agree expected results for Vietnamese queries with and without diacritics.
- Add representative query fixtures and verify ranking, pagination and authorization filters.
- Prefer the existing database and locally supported indexing/normalization; verify PGlite and optional PostgreSQL compatibility. No hosted search subscription is required.

### 4.3 Tighten API contracts and types

Priority: P3. Broad `any` types and generic row objects reduce protection against API drift.

Acceptance:

- Start with authentication, submissions, quiz attempts, grades and files.
- Introduce explicit request/response types and runtime validation where needed.
- Keep client and server contracts aligned without a broad rewrite or weakening compiler checks.

## Phase 5 — Deferred scope, not development acceptance requirements

These are scope decisions, not confirmed defects. They are not part of the current personal-development acceptance target. Reconcile them with the original specification as deferred items, rather than claiming full institutional coverage:

- Automated SIS synchronization, reconciliation and audited grade export.
- Grade approval, academic-term locking and authorized override workflows.
- Group submissions, anonymous grading and peer review. Paid plagiarism integrations are excluded under the current boundary.
- SCORM/xAPI/H5P support, question interchange and item analysis.
- External email/push delivery, digests and recurring calendar integrations. In-app notifications can be implemented locally in separately approved scope.
- Department-level permissions, institutional analytics and support SLA workflows.
- Native mobile packaging/store distribution. Keep responsive web/PWA as the current delivery model; developer memberships and paid signing/build services are excluded.

For any separately requested capability, first define actors, permissions, state transitions, acceptance tests and a demonstrably no-fee local implementation. Do not implement the entire list speculatively. Licensed institutional services remain deferred unless the owner explicitly changes the zero-service-cost boundary.

## Delivery sequence and handoff

Recommended order: revalidate historical findings → assessment integrity → report completeness and local browser tests → local integration and restore → available-device/accessibility/search checks. Advanced institutional capabilities remain deferred.

For every completed item, provide:

1. The requirement and any approved policy decision.
2. Changed files and a concise explanation.
3. Verification commands and actual pass/fail results.
4. Regression and data-preservation evidence proportionate to risk.
5. Remaining issues, external dependencies and next action.
6. Any added tool/service, its version/license, whether it works without billing, and evidence that required workflows remain local and no-fee.

Keep this plan current, but do not mark unverified work complete. This document authorizes no deployment, destructive operation or external institutional action by itself.

## Documentation reconciliation and handoff prompt

`docs/DEPLOYMENT.md`, `.env.example` and parts of the README describe the older institutional/production target. They are references, not instructions to provision paid infrastructure for this plan. During implementation, reconcile relevant documentation with the local path without erasing production caveats or falsifying support. This revision changes only the plan, not application configuration or runtime behavior.

Suggested owner instruction to Antigravity:

> Read the project rules and this plan. Work only in D:\LMS MITUNI. Revalidate the historical findings, then implement one bounded item at a time using the existing local stack. Do not use paid services, billing accounts, trials or cloud resources; do not weaken security guards. Pause for the specified academic-policy decisions. Preserve all data and existing changes. Report changed files, actual verification results and remaining limitations before proceeding. Do not commit, push or deploy.

## Cost/license references checked on 2026-10-13

- [PostgreSQL license](https://www.postgresql.org/about/licence/): permits use without a license fee; hosting costs are separate.
- [Docker Desktop license](https://docs.docker.com/subscription-billing/desktop-license/): personal use is currently eligible for free use; do not generalize that eligibility to future institutional use.
- [Azure Blob pricing](https://azure.microsoft.com/en-us/pricing/details/storage/blobs/): a priced cloud service, therefore not a required component here. Trial/free allowances do not satisfy the default no-billing boundary.

Recheck current terms before adding dependencies or services. These references do not certify every package in the repository as license-audited.
