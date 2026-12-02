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
      const pattern = /"duplicateDetection":\{"dedupeId":"(urn:li:(?:activity|ugcPost):\d+)","semanticId":"([\w-]+)"/g;
      for (const match of script.textContent.matchAll(pattern)) identities.set(match[2], match[1]);
    }
  }
  /** @param {HTMLElement} article @returns {BonsaiCapture} */
  function extract(article) {
    refreshIdentities();
    const key = (article.getAttribute('componentkey') || '').match(/^update-card-focus([\w-]+)FeedType_MAIN_FEED_RELEVANCE$/)?.[1];
    const urn = key ? identities.get(key) : undefined;
    const text = /** @type {HTMLElement | null} */ (article.querySelector('[data-testid="expandable-text-box"]'));
    return {
      postId: urn ? `linkedin_${urn.replace('urn:li:', '').replace(':', '_')}` : null,
      permalink: urn ? `https://www.linkedin.com/feed/update/${urn}/` : null,
      content: text?.innerText.trim() || '', authorName: null, authorHandle: null,
      tweetedAt: null, hasMedia: false, mediaTypes: [], repostedBy: null,
      quoted: null, thumbnailUrl: null, capturedAt: new Date().toISOString(), decision: null,
    };
  }
  window.bonsaiLinkedIn = { selector, extract };
})();
