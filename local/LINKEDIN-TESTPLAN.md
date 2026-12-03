# X and LinkedIn regression checklist

All boxes start unchecked: these are planned checks, not recorded passes. Repeat applicable checks after each increment. Use disposable test ratings and record any data created so it can be removed through Bonsai afterward.

## Test record

- Version / commit:
- Date / tester:
- Browser / version:
- OS:
- Increment under test:
- Automated checks / results:
- X live results:
- LinkedIn live results:
- Failures / screenshots / console or network evidence:
- Not tested / reason:

Mark a check complete only after observing its expected result. Record N/A with a reason for features not implemented yet. A fixture pass does not count as a live-site pass.

## Release prerequisites

- [ ] Developer ran `npm run check`; every gate passed, including Safari auth and browser loading checks.
- [ ] Focused browser tests for the changed behavior passed with the actual unpacked extension.
- [ ] Backend changes passed Ruff lint/format checks, Pyrefly, and pytest when applicable.
- [ ] Version matches package.json, manifest, lockfile, and applicable iOS version configuration; visible UI shows the expected version.
- [ ] Existing captures/preferences were recorded before updating and remain present afterward.
- [ ] Only after the gates pass, load/reload the extension and refresh both test tabs.
- [ ] No extension errors, uncaught page errors attributable to Bonsai, or unexpected failed Bonsai requests on either site.

## 1. Rate posts — run separately on X and LinkedIn

- [ ] X: one control pair per eligible post on initial load.
- [ ] LinkedIn: one control pair per eligible home-feed post on initial load.
- [ ] X: Yes and No each produce the correct selected state and exactly one saved record.
- [ ] LinkedIn: Yes and No each produce the correct selected state and exactly one saved record.
- [ ] Both: repeat the same rating; no duplicate record or inflated total.
- [ ] Both: reload/revisit a rated post; its saved selection is restored.
- [ ] Both: rate several different posts rapidly; none is lost or assigned to the wrong post.
- [ ] Both: scroll multiple feed pages, scroll back, navigate away/back; controls remain correct without duplicates.
- [ ] Both: delayed content/recycled nodes never retain the previous post's selection or identity.
- [ ] Both: native reaction, comment, share/repost, media, and author/permalink actions still work.
- [ ] Both: activating Bonsai does not trigger a native reaction or navigate into the post.
- [ ] LinkedIn: comments, suggested people, navigation, and non-post modules receive no rating controls.
- [ ] Both: keyboard focus, Enter/Space activation, labels, and selected-state accessibility are usable.

## 2. Change/remove — run on both sites

- [ ] Yes → No changes one record; Yes decreases and No increases once.
- [ ] No → Yes produces the inverse change.
- [ ] Remove clears the selected state and removes the capture locally and from the backend.
- [ ] Reload after removal; the rating does not return.
- [ ] Remove offline, reconnect, and restart the worker; the queued deletion completes without resurrection.
- [ ] Change rapidly and remove then re-rate; the final intended action wins after sync.
- [ ] Two tabs showing the same post settle on the same decision.
- [ ] Removing a LinkedIn rating does not remove an X rating, including a fixture with the same numeric ID.

## 3. Capture details — inspect saved records on both sites

- [ ] Correct post identity, platform, and permalink; opening the permalink reaches the intended post.
- [ ] Correct author display name and handle/profile/company identity.
- [ ] Saved text contains the rated post, not comments, navigation, or Bonsai UI.
- [ ] Expand truncated text before rating; available expanded text is captured.
- [ ] Unicode, emoji, hashtags, links, and multiline text survive saving and hydration.
- [ ] Publication time is accurate when available; missing values are not fabricated.
- [ ] Capture/decision timestamps and the selected decision are correct.
- [ ] Missing text/author/time does not crash or save another post's details.
- [ ] Merely scrolling does not create saved captures.
- [ ] Existing X captures round-trip without field loss after any schema change.
- [ ] X and LinkedIn IDs never collide in captures, queues, deletions, or backend documents.

## 4. Media/article context — run on both sites

- [ ] Text-only post is not tagged as media.
- [ ] Image post records an image and the correct available thumbnail URL.
- [ ] Video post records video, including when its player loads after the card.
- [ ] Media URLs reference previews; binary image/video data is not uploaded as a capture.
- [ ] Article/link card records the available title, preview, and correct destination.
- [ ] Missing/broken thumbnails do not prevent rating or sync.
- [ ] Reposted/shared content does not overwrite the outer author's commentary or identity.
- [ ] X quote posts, image-only posts, and long-form article cards/read views retain existing extraction behavior.
- [ ] LinkedIn document/carousel/unsupported attachments are handled without invented body text or crashes.

## 5. Hide ads

- [ ] X: existing promoted-post detection still works.
- [ ] LinkedIn: verified sponsored/promoted feed posts collapse with Hide ads on.
- [ ] Both: organic text mentioning “ad” or “promoted” remains visible.
- [ ] Both: toggling Hide ads off restores affected posts without page reload.
- [ ] Both: toggling it on again also processes posts already rendered.
- [ ] Both: newly loaded sponsored posts follow the same setting.
- [ ] X: existing native Made with AI handling remains intact.
- [ ] Both: expired auth or failed filter requests do not blank the feed or create false hidden states.

## 6. Experimental AI detection

- [ ] Both: enabled detector shows loading feedback followed by AI/Human confidence for classifiable text.
- [ ] Both: the result belongs to the correct post after scrolling/recycling during a request.
- [ ] Both: detection failure/cold start leaves reading and rating usable.
- [ ] Both: disabling detection removes labels and prevents new requests and late-response labels.
- [ ] Both: enabling again works without a page refresh.
- [ ] Both: empty/media-only input does not produce a misleading confident label.
- [ ] Both: repeat rendering reuses results appropriately; requests are bounded/batched.
- [ ] Both: an AI prediction alone does not hide a post.
- [ ] One popup toggle applies globally to both sites.

## 7. Hidden posts

- [ ] Both: placeholder states Hidden by Bonsai and the correct reason.
- [ ] Both: Show restores the full original post and working Bonsai/native controls.
- [ ] Both: repeated hide/show does not duplicate controls or leave blank gaps.
- [ ] Both: settings changes restore/re-evaluate all affected posts correctly.
- [ ] Both: Show is a temporary reveal; behavior after reevaluation/reload matches the documented rule.
- [ ] Both: navigating away/back and delayed responses do not hide an unrelated post.
- [ ] X: muted-word hiding, word-boundary matching, reason text, and Show remain functional.

## Global regressions

- [ ] Sign in once; the same Bonsai account is used on both sites.
- [ ] Onboarding is not restarted when switching sites.
- [ ] Dismissing the coach on one site prevents a second first-use coach on the other.
- [ ] One rating on each site contributes to the same combined Yes/No progress.
- [ ] League thresholds and totals popover remain accurate, including beyond the local capture cap.
- [ ] Offline ratings remain available and sync after recovery without duplicates.
- [ ] Restart/evict the service worker with pending changes; saves and deletions still complete.
- [ ] Expired auth shows the existing warning/pending count; reauthentication drains pending work.
- [ ] Sign-out retains existing saved/pending data according to current policy; same-account sign-in restores history.
- [ ] A clean test profile signed into the same account restores both platforms' saved records and totals.
- [ ] X hide-ads, muted words, detector, progress, and popup controls retain their previous behavior.
- [ ] Existing Safari authentication checks remain green; live Safari/iOS support is recorded separately, not inferred from Chrome.

## Layout and final acceptance

- [ ] X desktop light and dark modes: no overlap, clipping, or unreadable controls.
- [ ] LinkedIn desktop light and dark modes: same checks.
- [ ] Both at narrow viewport widths and browser zoom: controls, coach, progress, and placeholders remain usable.
- [ ] Global overlays do not block native navigation, messaging, or feed actions.
- [ ] Extension reload/update invalidates old scripts without repeated errors.
- [ ] Manifest permissions and store/privacy disclosures match implemented behavior.
- [ ] Raw LinkedIn page source/personal feed content is absent from committed test artifacts.
- [ ] All failures have a recorded resolution or explicit outstanding status; no unchecked case is represented as passed.

## Verification record · v1.5.0 · 2026-12-03

The full npm check passed, including unpacked Chromium tests for both sites. Fixtures verified changing, removing and re-rating posts, LinkedIn author/media/article capture, stored selection after reload, ad collapse and Show, and enabling/disabling detector labels. Filtering and detection in the automated check used local test services.

In the signed-in LinkedIn test profile, the progress panel displayed v1.5.0. The rendered feed grew from three to eight cards, each with one rating header. After scrolling 3,000 pixels it retained eight controls. Four confidence labels and two ad placeholders appeared. Activating Show on an Ad placeholder restored its post and rating controls.

Live X, Safari layout, offline recovery with real accounts, and the remaining manual scenarios are pending. The live LinkedIn check left existing ratings untouched.

## v1.6.0 follow-up

- [ ] In the popup, mute a phrase from a LinkedIn post, confirm the reason on the collapsed row, and remove the phrase to restore it.
- [ ] On a liked or reposted card, check both the loading and completed badges beside the original author at your preferred zoom.
- [ ] Rate a photo and a video with a visible poster. Inspect each saved thumbnail URL and confirm it opens the corresponding preview.

Automated Chromium fixtures verified saved photo and video poster URLs, original-author badge placement, and hiding/revealing a phrase match. Three visible author badges on the signed-in LinkedIn feed showed no bounding-box overlap with the author text.

## v1.7.0 follow-up

- [ ] Check the loading and completed badge after the original author's connection degree and native icons. Also check an author with no connection degree displayed.
- [ ] Expand comments, rate a comment and its parent differently, change the comment rating, reload, and remove the comment rating. Verify the parent's selection throughout.
- [ ] Expand replies and verify independent controls for replies with comment identities.

## v1.8.0 notifications

- [ ] On All notifications, rate two rows differently. Refresh, change one rating, and remove the other. Confirm each row displays its own choice.
- [ ] Switch to My posts or Mentions and scroll to load more notifications. Check that each linked notification has one set of controls and that its native link and overflow menu still work.
