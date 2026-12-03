# Chrome Web Store Listing — Bonsai: Feed Filter

Last Updated: 2026-12-03

## Store Listing

Name: Bonsai: Feed Filter

Short description: Rate posts, hide sponsored content and see experimental AI labels on X and LinkedIn. Mute words and phrases on both feeds.

Detailed description: Mark posts More like this or Less like this and keep your ratings with your Bonsai account. Track combined rating progress across X and LinkedIn. On X, hide ads and muted words, reveal hidden posts, and optionally view experimental AI/Human confidence labels. On LinkedIn, rate feed posts, individual comments and notification rows, hide sponsored cards and muted words or phrases, reveal them with Show, and view optional AI confidence labels. Ratings do not yet train a personalized filter.

Category: Productivity (proposed). Primary language: English.
Single purpose: Help users rate and filter their social feeds.

## Graphics & Assets

128px store icon exists at extension/icons/bonsai-128.png. X screenshots need review; LinkedIn screenshots pending. Required store screenshots and promotional graphics are not yet verified ready.

## Permissions Justification

| Permission or host | Purpose |
| --- | --- |
| identity | Obtain the Chrome OAuth redirect URL for Google sign-in. |
| storage | Save ratings, preferences, setup state, account session, and pending synchronization. |
| tabs | Open/focus setup and sign-in tabs and close completed authentication tabs. |
| webNavigation | Catch authentication redirects as a fallback. |
| webRequest | Intercept the authentication redirect before the unavailable redirect host loads. |
| alarms | Refresh the account session before expiry. |
| https://x.com/* and https://twitter.com/* | Read feed cards and show rating/filter controls. |
| https://www.linkedin.com/* | Recognize home-feed cards and show rating controls, including after in-site navigation. |
| https://*.chromiumapp.org/* | Complete Google authentication. |
| https://*.run.app/* | Save/retrieve ratings and request filtering and experimental AI classification from Bonsai services. |

## Privacy & Data Use

The extension processes Google identity/profile information and authentication tokens for account access. Rated-post content, author/context fields when available, post URLs, decisions and timestamps are stored locally and sent to the Bonsai backend for account-scoped persistence. For rated LinkedIn posts and comments, Bonsai saves stable identity, URL, visible text, author profile, available timestamps, media types and preview URLs, and article-card context. Unrated X and LinkedIn post text and author fields are sent for rule evaluation; enabled AI detection sends text to the detector. Unrated impressions are not saved as capture records. Preferences and onboarding state are local. Images/videos are represented by available preview URLs rather than uploaded media bytes.

Rating a LinkedIn notification saves its displayed summary, destination URL, rating and timestamps through the shared sync.

No dedicated health, financial, location, or private-message collection is implemented. User-rated feed text may contain personal information. Google authentication and Google Cloud hosting are external service providers. Publisher data-use certifications and retention/deletion policy review remain pending.

## Privacy Policy

Public policy URL: pending. Must match these disclosures before submission.

## Distribution and Developer Info

Visibility, regions, publisher name, contact email, support URL, and homepage: pending publisher confirmation.

## Version History

| Version | Date | Changes | Status |
| --- | --- | --- | --- |
| 1.8.1 | 2026-12-03 | Right-align the rating buttons on LinkedIn notifications. | Draft |
| 1.8.0 | 2026-12-03 | Independent LinkedIn notification ratings. | Draft |
| 1.7.1 | 2026-12-03 | Keep comment ratings beneath the comment content. | Draft |
| 1.7.0 | 2026-12-03 | Independent comment ratings and AI badges after LinkedIn connection details. | Draft |
| 1.6.0 | 2026-12-03 | LinkedIn word and phrase muting, original-author badge placement and video preview capture. | Draft |
| 1.5.0 | 2026-12-03 | LinkedIn ad filtering, Show controls and experimental AI labels. | Draft |
| 1.4.0 | 2026-12-02 | LinkedIn author, timestamp, media previews and article-card capture. | Draft; not submitted |
| 1.3.1 | 2026-12-02 | Serialize shared rating changes and removals across tabs. | Draft; not submitted |
| 1.3.0 | 2026-12-02 | LinkedIn home-feed ratings using shared account/persistence/progress. | Draft; not submitted |

## Review Notes

Live LinkedIn acceptance, additional feed variants, and screenshot readiness are pending. Unknown post identities are intentionally skipped. AI confidence is experimental, not proof of authorship. LinkedIn card recognition depends on the markup provided by the site. No store rejection history supplied.
