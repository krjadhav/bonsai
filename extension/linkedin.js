// @ts-check
// LinkedIn's current feed exposes semantic card keys in the DOM and stable
// post URNs in its serialized duplicate-detection metadata. Read data only;
// never execute the page's scripts or guess identity from author/text.
(() => {
  const selector = '[data-testid="mainFeed"] [role="listitem"][componentkey^="update-card-focus"]';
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
    const body = article.querySelector('[data-testid="expandable-text-box"]');
    return /** @type {HTMLElement | null} */ (Array.from(article.querySelectorAll('a[href*="/in/"], a[href*="/company/"]')).find(a =>
      !a.closest('.bonsai-header, .bonsai-footer') && !body?.contains(a) &&
      (!body || Boolean(a.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING)) &&
      Boolean(a.querySelector('p')?.textContent?.trim() || a.textContent?.trim())
    ) || null);
  }
  /** @param {HTMLElement} article */
  function flags(article) {
    const body = article.querySelector('[data-testid="expandable-text-box"]');
    const promoted = Array.from(article.querySelectorAll('p, span')).some(el =>
      /^(Promoted|Sponsored)$/i.test((el.textContent || '').trim()) &&
      !el.closest('.bonsai-header, .bonsai-footer, [data-testid="expandable-text-box"]') &&
      (!body || Boolean(el.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING))
    );
    return { promoted, madeWithAi: false };
  }
  /** @param {HTMLElement} article @returns {BonsaiCapture} */
  function extract(article) {
    refreshIdentities();
    const key = (article.getAttribute('componentkey') || '').match(/^update-card-focus([\w-]+)FeedType_MAIN_FEED_RELEVANCE$/)?.[1];
    const urn = key ? identities.get(key) : undefined;
    const text = /** @type {HTMLElement | null} */ (article.querySelector('[data-testid="expandable-text-box"]'));
    const author = authorElement(article);
    const authorName = author?.querySelector('p')?.textContent?.trim() || author?.textContent?.trim() || null;
    const authorHandle = author?.getAttribute('href') || null;
    // Exclude comment/reply UI and our controls before scanning attachments.
    const scope = /** @type {HTMLElement} */ (article.cloneNode(true));
    scope.querySelectorAll('[componentkey^="afterSubmission"], [class^="bonsai-"], [data-testid*="comment"]').forEach(el => el.remove());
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
      postId: urn ? `linkedin_${urn.replace('urn:li:', '').replace(':', '_')}`
        : key && /^[\w-]{43}$/.test(key) ? `linkedin_key_${key}` : null,
      permalink: urn?.startsWith('urn:li:') ? `https://www.linkedin.com/feed/update/${urn}/` : null,
      content: content.trim(), authorName, authorHandle, tweetedAt,
      hasMedia: mediaTypes.length > 0, mediaTypes, repostedBy: null,
      quoted: null, thumbnailUrl: video?.getAttribute('poster') || photos[0]?.src || null,
      isPromoted: flags(article).promoted,
      capturedAt: new Date().toISOString(), decision: null,
    };
  }
  window.bonsaiLinkedIn = { selector, extract, authorElement, flags };
})();
