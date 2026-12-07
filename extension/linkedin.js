// @ts-check
// LinkedIn's current feed exposes semantic card keys in the DOM and stable
// post URNs in its serialized duplicate-detection metadata. Read data only;
// never execute the page's scripts or guess identity from author/text.
(() => {
  const commentSelector = '[componentkey^="CommentComponentReference_urn:li:comment:"]';
  // Standalone post detail routes drop the mainFeed wrapper and emit
  // `FeedType_FEED_DETAIL`, and comments render as siblings of the post
  // listitem instead of descendants. Select the post, comment, and
  // notification nodes independently so both surfaces attach.
  const postSelector = '[role="listitem"][componentkey^="update-card-focus"]';
  const notificationSelector = 'main [data-testid="lazy-column"] > div:has(a[aria-labelledby])';
  const selector = [postSelector, commentSelector, notificationSelector].join(', ');
  /** @type {WeakMap<Element, {signature:string, id:string | null}>} */
  const notificationIds = new WeakMap();

  /** @param {HTMLElement} row @returns {BonsaiCapture} */
  function notificationCapture(row) {
    const link = /** @type {HTMLAnchorElement | null} */ (row.querySelector('a[href][aria-labelledby]'));
    const label = document.getElementById(link?.getAttribute('aria-labelledby') || '');
    const content = label && row.contains(label) ? label.textContent.trim() : '';
    let permalink = null;
    let id = null;
    if (/^\/notifications(?:\/|$)/.test(location.pathname) && link && content) {
      const url = new URL(link.href);
      for (const key of [...url.searchParams.keys()]) {
        if (/^(?:trk.*|trackingId|origin|utm_.*)$/i.test(key)) url.searchParams.delete(key);
      }
      url.searchParams.sort();
      permalink = url.href;
      const signature = JSON.stringify([permalink, content.replace(/\s+/g, ' ')]);
      const cached = notificationIds.get(row);
      if (cached?.signature === signature) id = cached.id;
      else {
        const pending = {signature, id: /** @type {string | null} */ (null)};
        notificationIds.set(row, pending);
        void crypto.subtle.digest('SHA-256', new TextEncoder().encode(signature)).then(bytes => {
          if (notificationIds.get(row) !== pending) return;
          pending.id = 'linkedin_notice_' + Array.from(new Uint8Array(bytes).slice(0, 20), n => n.toString(16).padStart(2, '0')).join('');
          row.toggleAttribute('data-bonsai-notice-ready');
        });
      }
    }
    return {postId:id, permalink, content, authorName:null, authorHandle:null,
      tweetedAt:null, hasMedia:false, mediaTypes:[], thumbnailUrl:null, quoted:null,
      repostedBy:null, capturedAt:new Date().toISOString(), decision:null};
  }
  /** @param {HTMLElement} item */
  function bodyElement(item) {
    return /** @type {HTMLElement | undefined} */ (Array.from(item.querySelectorAll('[data-testid="expandable-text-box"]')).find(el => el.closest(selector) === item));
  }
  /** @type {Map<string, string>} */
  const identities = new Map();
  /** @type {WeakSet<HTMLScriptElement>} */
  const scanned = new WeakSet();
  function refreshIdentities() {
    for (const script of document.scripts) {
      if (scanned.has(script) || !script.textContent) continue;
      scanned.add(script);
      const pattern = /"duplicateDetection":\{"dedupeId":"((?:urn:li:(?:activity|ugcPost|share):)?\d+)","semanticId":"([\w-]+)"/g;
      for (const match of script.textContent.matchAll(pattern)) identities.set(match[2], match[1]);
    }
  }
  /** @param {HTMLElement} article */
  function authorElement(article) {
    const body = bodyElement(article);
    // A social-context link ("A likes this") precedes the actual byline.
    // The byline contains the name in a paragraph, unlike the overlay link.
    const links = Array.from(article.querySelectorAll('a[href*="/in/"], a[href*="/company/"]'));
    const candidates = links.filter(a => a.closest(selector) === article && a.querySelector('p') && !a.closest('[data-testid="expandable-text-box"]') &&
      (!body || Boolean(a.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING)));
    const menuName = article.querySelector('button[aria-label^="Open control menu for post by "]')
      ?.getAttribute('aria-label')?.replace('Open control menu for post by ', '');
    const match = candidates.find(a => nameText(a) === menuName);
    return /** @type {HTMLElement | null} */ (match || candidates.at(-1) || null);
  }
  /** @param {Element} link */
  function nameText(link) {
    const copy = link.querySelector('p')?.cloneNode(true);
    if (!(copy instanceof Element)) return null;
    copy.querySelectorAll('.bonsai-ai-tag').forEach(tag => tag.remove());
    return copy.textContent.trim() || null;
  }
  /** @param {HTMLElement} article */
  function flags(article) {
    const body = bodyElement(article);
    const promoted = Array.from(article.querySelectorAll('p, span')).some(el =>
      /^(Promoted|Sponsored)$/i.test((el.textContent || '').trim()) &&
      !el.closest('.bonsai-header, .bonsai-footer, [data-testid="expandable-text-box"]') &&
      (!body || Boolean(el.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING))
    );
    return { promoted, madeWithAi: false };
  }
  /** @param {HTMLElement} article @returns {BonsaiCapture} */
  function extract(article) {
    if (article.matches(notificationSelector)) return notificationCapture(article);
    refreshIdentities();
    const key = (article.getAttribute('componentkey') || '').match(/^update-card-focus([\w-]+?)FeedType_[A-Z_]+$/)?.[1];
    const urn = key ? identities.get(key) : undefined;
    const comment = article.getAttribute('componentkey')?.match(/^CommentComponentReference_(urn:li:comment:\((activity|ugcPost|share):(\d+),(\d+)\))$/);
    const text = bodyElement(article);
    const author = authorElement(article);
    const authorName = author ? nameText(author) : null;
    const authorHandle = author?.getAttribute('href') || null;
    // Exclude comment/reply UI and our controls before scanning attachments.
    const scope = /** @type {HTMLElement} */ (article.cloneNode(true));
    scope.querySelectorAll('[componentkey^="afterSubmission"], [class^="bonsai-"], [data-testid*="comment"]').forEach(el => el.remove());
    scope.querySelectorAll(commentSelector).forEach(el => el.remove());
    const video = /** @type {HTMLVideoElement | null} */ (scope.querySelector('video'));
    const hasVideo = Boolean(video || scope.querySelector('[data-vjs-player], button[aria-label="Play video"]'));
    const photos = Array.from(scope.querySelectorAll('img')).filter(img =>
      !img.closest('a[href*="/in/"], a[href*="/company/"]') &&
      !/profile|avatar|logo/i.test(img.src + ' ' + img.alt)
    );
    const hasDocument = Boolean(scope.querySelector('iframe[src*="document"], [data-testid*="document"], [aria-label*="document pages"]'));
    const mediaTypes = hasVideo ? ['video'] : hasDocument ? ['document'] : photos.length ? ['image'] : [];
    let content = text?.innerText.trim() || '';
    // Only card-shaped links, not inline mentions or author profile links.
    for (const link of scope.querySelectorAll('a[href]')) {
      const href = link.getAttribute('href') || '';
      if (!/^https?:/.test(href) || /linkedin\.com\/(in|company|feed|posts)\//.test(href)) continue;
      if (link.closest('[data-testid="expandable-text-box"]') || !link.querySelector('img, h2, h3, [role="heading"]')) continue;
      const preview = /** @type {HTMLElement} */ (link).innerText.trim();
      content += '\n' + [preview, href].filter(Boolean).join('\n');
    }
    const rawTime = scope.querySelector('time[datetime]')?.getAttribute('datetime');
    const tweetedAt = rawTime && !Number.isNaN(Date.parse(rawTime)) ? new Date(rawTime).toISOString() : null;
    return {
      postId: comment ? `linkedin_comment_${comment[4]}` : urn ? `linkedin_${urn.replace('urn:li:', '').replace(':', '_')}`
        : key && /^[\w-]{43}$/.test(key) ? `linkedin_key_${key}` : null,
      permalink: comment ? `https://www.linkedin.com/feed/update/urn:li:${comment[2]}:${comment[3]}/?commentUrn=${encodeURIComponent(comment[1])}` : urn?.startsWith('urn:li:') ? `https://www.linkedin.com/feed/update/${urn}/` : null,
      content: content.trim(), authorName, authorHandle, tweetedAt,
      hasMedia: mediaTypes.length > 0, mediaTypes, repostedBy: null,
      quoted: null, thumbnailUrl: video?.poster || scope.querySelector('.vjs-poster img, [data-vjs-player] img')?.getAttribute('src') || photos[0]?.src || null,
      isPromoted: flags(article).promoted,
      capturedAt: new Date().toISOString(), decision: null,
    };
  }
  window.bonsaiLinkedIn = { selector, extract, authorElement, flags };
})();
