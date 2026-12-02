# LinkedIn feature rollout

Status: Rate Posts implemented in v1.3.0 with automated fixture verification; live LinkedIn acceptance remains pending. Baseline: v1.2.2.

## Agreed scope

Extend Bonsai to the LinkedIn home feed, preserving existing X/twitter.com behavior. Build the increments below in order, with focused verification and a small commit for each completed increment. Do not describe a feature as shipped until its implementation and relevant checks pass.

Teaching progress, onboarding/first-use guidance, Google account, and reliable persistence remain global. Reuse existing stores and backend services. Do not create separate LinkedIn sign-in, onboarding completion, coaching history, leagues, or sync queues.

Root AGENTS.md and .local/AGENTS.md were read. There is currently no local/AGENTS.md. This directory is the user-requested destination for these plans, distinct from .local/.

## Implementation increments

### 1. Rate posts

- Identify top-level LinkedIn feed posts with stable identities; do not treat comments, suggested people, or navigation as posts.
- Inject one pair of More like this / Less like this controls per post with accessible labels and selected/pending feedback.
- Preserve native reactions, comments, links, and scrolling.
- Handle initial render, delayed rendering, infinite scrolling, navigation, and recycled feed nodes without duplicates or stale identity.
- Store ratings through the existing global pipeline. Establish platform-safe identity before saving the first LinkedIn rating; preserve existing X identifiers and records.
- Include the minimum accurate identity/permalink/text needed to save a usable rating. Rich metadata follows in increments 3–4.
- Restore saved selection when revisiting a rated post; duplicate clicks must not create duplicate decisions.

### 2. Change or remove a rating

- Switch Yes to No and No to Yes by updating the same record.
- Remove a rating and return its controls to pending.
- Reuse pending-delete tombstones so delayed hydration cannot resurrect removed ratings.
- Keep global totals accurate after changing or removing a rating, including across tabs.
- Define and test ordering for rapid changes, remove then re-rate, and offline recovery.

### 3. Capture rated-post details

- Capture platform-safe post ID, canonical permalink, visible post text, author name and profile/company identity, available publication time, captured time, decision, and decision time.
- Keep unknown metadata absent/null; do not invent timestamps or X-style handles.
- Re-read expanded or hydrated content at rating time; keep injected Bonsai text and comment text out of the capture.
- Maintain backend schema round-trip compatibility, including old X records.
- Do not save ordinary unrated impressions as captures.

### 4. Capture media and article context

- Detect image/video attachments and available thumbnail/poster URLs, including late-loaded media.
- Capture available linked article title, preview, and canonical destination without downloading media files.
- Keep original/reposted content separate from outer author commentary when needed for accurate capture; a separate repost feature is not part of this rollout.
- Treat document/carousel and unsupported attachment types explicitly rather than silently claiming their full contents were captured.
- Capture only available rendered text. Dedicated LinkedIn article-reader extraction and off-page fetching are outside the initial home-feed scope.

### 5. Hide ads

- Identify native LinkedIn sponsored/promoted disclosures using verified page signals.
- Apply the existing global Hide ads preference, including its current default.
- Avoid treating ordinary author text containing “ad” or “promoted” as sponsorship.
- Reuse batched rule evaluation, authenticated backend handling, and live preference updates.
- Include the minimum reveal control with the first hiding implementation so users can recover hidden content immediately; increment 7 completes the behavior.
- Preserve X ad filtering and its existing handling of native Made with AI labels. Do not infer an equivalent LinkedIn label without evidence.

### 6. Experimental AI detection

- Reuse the global detector toggle, endpoint configuration, and existing default.
- Classify available post text and show AI/Human confidence near the LinkedIn author.
- Include loading feedback, per-tab result reuse, bounded batches, and graceful failure.
- Preserve post identity while requests are pending and feed nodes change.
- Turning the toggle off removes labels and prevents late responses from restoring them.
- Detector predictions label posts; they do not automatically hide them.
- Retain experimental wording; confidence is not proof of authorship.

### 7. Hidden posts

- Collapse the post and associated rating controls into a compact Hidden by Bonsai row.
- Explain the actual reason and provide a working Show button.
- Reveal the original post with its native interactions and Bonsai controls intact.
- Update already rendered posts when the global filter preference changes.
- Define Show as a temporary reveal, not a persistent allowlist; verify how subsequent rule evaluation affects it.
- Handle repeated hide/reveal, late responses, and recycled nodes without stranded placeholders or blank feed gaps.

## Global behavior to preserve

- One Google identity and existing sign-in/expiry/sign-out behavior for both sites.
- One onboarding completion state and one first-use coach dismissal state. Necessary copy/destination changes may mention both sites, without a second tour.
- Combined Yes/No progress, league thresholds, totals popover, and backend totals for X plus LinkedIn.
- Shared capture store, durable save/delete queues, retry behavior, hydration, and deduplication.
- Existing X muted-word filtering remains supported. Adding LinkedIn muted-word filtering is deferred because it was not included in the selected increments.

## Supporting work

- Add narrowly scoped LinkedIn manifest access and host-specific extraction/mounting while reusing common rating/filter behavior.
- Keep platform identity consistent through captures, queues, deletion, detector responses, and backend reads/writes. Test equal numeric IDs across platforms.
- Keep version files synchronized and display the release version on affected surfaces as required by AGENTS.md.
- Update Chrome Web Store permissions and privacy disclosures alongside functionality. Rated posts are saved; unrated text may be sent for filtering and detection.
- Run required extension gates and focused browser checks after each functional increment; backend changes also require Python lint, formatting, type checks, and tests.
- Preserve the existing X behavior rather than using LinkedIn implementation as a reason to redesign it.

## Source evidence and limits

- extension/content.js: X extraction, ratings, filtering, hidden rows, AI labels, coach, and leagues.
- extension/background.js: global account, synchronization, backend filtering, and detector bridge.
- extension/popup.js and onboarding.js: global preferences and setup.
- backend/bonsai/schemas.py and main.py: capture contract and deterministic filtering.
- detector/bonsai_detector/: experimental text classifier.
- linkedin_page_source.html: user-supplied saved browser source-view HTML. Decode the source-view markup before inspecting selectors or replaying it. Do not commit the raw capture or personal feed data; use sanitized fixtures for shared automated tests.
- A saved page cannot establish behavior across all live feed variants. Live signed-in LinkedIn testing remains necessary.
- Ratings are currently stored training signals. There is no implemented personalized model that learns from ratings to hide future posts; league progression does not activate one.

## Completion tracking

- [ ] 1. Rate posts
- [ ] 2. Change/remove ratings
- [ ] 3. Rated-post details
- [ ] 4. Media/article context
- [ ] 5. Hide ads
- [ ] 6. Experimental AI detection
- [ ] 7. Hidden posts
- [ ] Global regression checklist completed

Use LINKEDIN-TESTPLAN.md for manual acceptance and test records.

## Increment 1 verification and limits

The adapter supports the supplied current main-feed layout, using serialized duplicateDetection metadata to map semantic card keys to stable activity/ugcPost URNs. Unknown identities are skipped, never guessed. LinkedIn captures use prefixed IDs; X IDs remain unchanged. Minimum text/permalink capture and existing shared change/remove controls are reused; comprehensive change/remove synchronization is still increment 2. Rich metadata and LinkedIn filtering/detection remain deferred.

Automated Chromium fixtures cover X/LinkedIn saves, ID isolation, LinkedIn selection restoration, and recycled unknown cards. Live signed-in scrolling, dynamically fetched identity metadata, cross-tab races, layout modes, and all remaining manual checklist items are pending. No deployment or live-site verification is claimed.
