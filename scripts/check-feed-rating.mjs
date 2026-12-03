// @ts-check
/* global chrome, document, getComputedStyle */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import puppeteer from 'puppeteer';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const ext = resolve('extension');
const version = JSON.parse(readFileSync('package.json','utf8')).version;
const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') { res.end(); return; }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  if (req.url === '/filter') res.end(JSON.stringify({decisions: body.posts.map(/** @param {{postId:string,isPromoted:boolean}} p */ p => ({postId:p.postId,hide:(body.filters.hideAds && p.isPromoted) || body.filters.mutedWords.includes('fixture post'),reason:p.isPromoted?'ad':'muted:fixture post'}))}));
  else if (req.url === '/detect') {
    await new Promise(r => setTimeout(r, 250));
    res.end(JSON.stringify({results:body.items.map(/** @param {{post_id:string}} p */ p => ({post_id:p.post_id,label:'AI',confidence:0.85}))}));
  } else res.end(JSON.stringify({ok:true,items:[]}));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(undefined)));
const address = server.address();
assert(address && typeof address !== 'string');
const api = `http://127.0.0.1:${address.port}`;
const browser = await puppeteer.launch({headless:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`]});
try {
  const target = await browser.waitForTarget(t => t.type() === 'service_worker');
  const worker = await target.worker();
  assert(worker);
  await worker.evaluate(async () => {
    await chrome.storage.local.set({bonsaiConfig:{apiBaseUrl:'',experimentalAiDetector:false},bonsaiOnboarded:true,bonsaiCoachSeen:true});
  });
  /** @type {string[]} */
  const errors = [];
  const page = await browser.newPage();
  page.on('pageerror', e => { errors.push(String(e)); console.error(e); });
  page.on('console', m => { if(m.type()==='error') errors.push(m.text()); });
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (!req.isNavigationRequest()) { void req.respond({status:204,body:""}); return; }
    const linked = req.url().includes('linkedin.com');
    const body = req.url().includes('/notifications/') ? `<main><div data-testid="lazy-column"><div><div id="notice-text">Fixture comment notification</div><a href="/feed/?highlightedUpdateUrn=123" aria-labelledby="notice-text">Open</a></div></div></main>` : linked
      ? `<div data-testid="mainFeed"><div role="listitem">Suggested people</div><div role="listitem" componentkey="update-card-focusfixtureFeedType_MAIN_FEED_RELEVANCE"><div><a href="/in/reposter/"><p>Another Person</p></a> likes this</div><a href="https://www.linkedin.com/in/fixture/"><div aria-label="Fixture Author Premium Profile 1st"><p><span>Fixture Author</span></p><p>• 1st</p></div></a><time datetime="2026-12-01T12:00:00Z"></time><span data-testid="expandable-text-box">Fixture post</span><video poster="https://example.org/poster.png"></video><a href="https://example.org/article"><h3>Article title</h3></a><button id="native">Like</button></div></div><script type="application/json">{"duplicateDetection":{"dedupeId":"urn:li:ugcPost:123","semanticId":"fixture"}}</script>`
      : `<div><article role="article"><div data-testid="User-Name">Test @test</div><a href="/test/status/123"><time datetime="2026-12-02T00:00:00Z">Today</time></a><div data-testid="tweetText">X fixture</div><div role="group"></div></article></div>`;
    void req.respond({status:200,contentType:'text/html',body:`<!doctype html><html><body style="padding-bottom:100vh">${body}</body></html>`});
  });
  for (const host of ['https://x.com/home','https://www.linkedin.com/feed/']) {
    await page.bringToFront();
    await page.goto(host);
    await page.waitForSelector('.bonsai-thumb--yes');
    assert.equal(await page.$$eval('.bonsai-header', es => es.length),1);
    assert.equal(await page.$eval('.bonsai-version', el => el.textContent), 'v' + version);
    await page.click('.bonsai-thumb--yes');
    const id = host.includes('linkedin') ? 'linkedin_ugcPost_123' : '123';
    await worker.waitForFunction(async (postId) => {
      const data = await chrome.storage.local.get('bonsaiCaptures');
      return /** @type {BonsaiCapture[]} */ (data.bonsaiCaptures || []).some(c => c.postId===postId && c.decision==='yes');
    }, {}, id);
    if (host.includes('linkedin')) {
      const capture = await worker.evaluate(async () => /** @type {BonsaiCapture[]} */ ((await chrome.storage.local.get('bonsaiCaptures')).bonsaiCaptures).find(c => c.postId === 'linkedin_ugcPost_123'));
      assert.equal(capture?.authorName, 'Fixture Author');
      assert.equal(capture?.authorHandle, 'https://www.linkedin.com/in/fixture/');
      assert.equal(capture?.tweetedAt, '2026-12-01T12:00:00.000Z');
      assert.deepEqual(capture?.mediaTypes, ['video']);
      assert.equal(capture?.thumbnailUrl, 'https://example.org/poster.png');
      assert.match(capture?.content || '', /Article title/);
      assert.match(capture?.content || '', /https:\/\/example.org\/article/);
    }
    if (host.includes('linkedin')) {
      await page.evaluate(() => {
        const photo = document.createElement('img');
        photo.src = 'https://example.org/post-image.jpg';
        document.querySelector('video')?.replaceWith(photo);
      });
    }
    await page.click('.bonsai-thumb--no');
    await worker.waitForFunction(async postId => {
      const data = await chrome.storage.local.get('bonsaiCaptures');
      return /** @type {BonsaiCapture[]} */ (data.bonsaiCaptures).some(c => c.postId === postId && c.decision === 'no');
    }, {}, id);
    if (host.includes('linkedin')) {
      const records = await worker.evaluate(async () => /** @type {BonsaiCapture[]} */ ((await chrome.storage.local.get('bonsaiCaptures')).bonsaiCaptures));
      const photo = records.find(c => c.postId === id);
      assert.deepEqual(photo?.mediaTypes, ['image']);
      assert.equal(photo?.thumbnailUrl, 'https://example.org/post-image.jpg');
    }
    await page.click('.bonsai-footer__remove');
    await worker.waitForFunction(async postId => {
      const data = await chrome.storage.local.get('bonsaiCaptures');
      return !/** @type {BonsaiCapture[]} */ (data.bonsaiCaptures).some(c => c.postId === postId);
    }, {}, id);
    await page.click('.bonsai-thumb--yes');
    await worker.waitForFunction(async postId => {
      const data = await chrome.storage.local.get('bonsaiPendingDeletes');
      return !/** @type {string[]} */ (data.bonsaiPendingDeletes || []).includes(postId);
    }, {}, id);
    if(host.includes('linkedin')) {
      await worker.evaluate(async api => {
        await chrome.storage.local.set({bonsaiConfig:{apiBaseUrl:api,detectorBaseUrl:api,experimentalAiDetector:true},bonsaiUser:{sub:'fixture',email:'fixture@example.org',token:'fixture'},bonsaiFilters:{hideAds:true,mutedWords:['fixture']}});
      }, api);
      await page.evaluate(() => {
        const comment = document.createElement('div');
        comment.setAttribute('componentkey','CommentComponentReference_urn:li:comment:(activity:123,456)');
        comment.style.cssText = 'display:flex;width:min(100%, 440px)';
        comment.innerHTML = '<i style="flex:none;width:36px"></i><div style="flex:1;min-width:0;display:flex;flex-direction:column"><a href="/in/commenter/"><p>Comment Author</p></a><span data-testid="expandable-text-box">Comment text</span></div>';
        document.querySelector('[componentkey]')?.appendChild(comment);
      });
      const commentSelector = '[componentkey^="CommentComponentReference_"]';
      await page.waitForSelector(commentSelector + ' .bonsai-thumb--no');
      assert.ok(await page.$eval(commentSelector, el => {
        const body = el.querySelector('[data-testid="expandable-text-box"]').getBoundingClientRect();
        const controls = el.querySelector('.bonsai-header').getBoundingClientRect();
        return body.width >= el.clientWidth - 37 && controls.top >= body.bottom;
      }), 'comment keeps its native width and rating controls sit below the text');
      await page.$eval(commentSelector + ' .bonsai-thumb--no', el => el.scrollIntoView({block:'center'}));
      await page.click(commentSelector + ' .bonsai-thumb--no');
      await worker.waitForFunction(async () => {
        const records = /** @type {BonsaiCapture[]} */ ((await chrome.storage.local.get('bonsaiCaptures')).bonsaiCaptures);
        return records.some(c => c.postId === 'linkedin_comment_456' && c.content === 'Comment text' && c.authorName === 'Comment Author' && c.decision === 'no') &&
          records.some(c => c.postId === 'linkedin_ugcPost_123' && c.decision === 'yes');
      });
      await page.click(commentSelector + ' .bonsai-footer__remove');
      await page.waitForSelector('a[href$="/in/fixture/"] p:last-child .bonsai-ai-tag--ai');
      assert.equal(await page.$('a[href$="/reposter/"] .bonsai-ai-tag'), null);
      await worker.evaluate(() => chrome.storage.local.set({bonsaiFilters:{hideAds:true,mutedWords:['fixture post']}}));
      await page.waitForSelector('[data-bonsai-hidden-reason="muted:fixture post"]');
      await worker.evaluate(() => chrome.storage.local.set({bonsaiFilters:{hideAds:true,mutedWords:[]}}));
      await page.waitForFunction(() => !document.querySelector('.bonsai-hidden'));
      assert.equal(await page.$eval('.bonsai-ai-tag--ai', el => el.textContent), 'AI: 85%');
      await page.evaluate(() => {
        const label = document.createElement('p'); label.textContent = 'Promoted';
        document.querySelector('[componentkey]')?.prepend(label);
      });
      await page.waitForSelector('.bonsai-hidden');
      assert.equal(await page.$eval('.bonsai-hidden', el => getComputedStyle(el).display !== 'none'), true);
      await page.click('.bonsai-hidden__show');
      await page.waitForSelector('.bonsai-thumb--yes', {visible:true});
      await worker.evaluate(async () => {
        const store = await chrome.storage.local.get('bonsaiConfig');
        await chrome.storage.local.set({bonsaiConfig:{.../** @type {BonsaiConfig} */ (store.bonsaiConfig),experimentalAiDetector:false},bonsaiFilters:{hideAds:false,mutedWords:[]}});
      });
      await page.waitForFunction(() => !document.querySelector('.bonsai-ai-tag'));
      await page.reload();
      await page.waitForSelector('.bonsai-thumb--yes.is-active');
      await page.evaluate(() => {
        const post = document.querySelector('[componentkey]');
        post?.setAttribute('componentkey','update-card-focusunknownFeedType_MAIN_FEED_RELEVANCE');
      });
      await page.waitForFunction(() => !document.querySelector('.bonsai-header'));
    }
  }
  const ids = await worker.evaluate(async () => /** @type {BonsaiCapture[]} */ ((await chrome.storage.local.get('bonsaiCaptures')).bonsaiCaptures).map(c=>c.postId));
  assert.deepEqual(ids.sort(), ['123','linkedin_ugcPost_123'].sort());
  await page.goto('https://www.linkedin.com/notifications/');
  const group = '[aria-label="Rate this notification"]';
  await page.waitForSelector(group);
  await page.click(group + ' .bonsai-thumb--yes');
  await worker.waitForFunction(async () => {
    const records = /** @type {BonsaiCapture[]} */ ((await chrome.storage.local.get('bonsaiCaptures')).bonsaiCaptures);
    return records.some(c => c.postId?.startsWith('linkedin_notice_') && c.decision === 'yes' && c.content === 'Fixture comment notification');
  });
  await page.reload();
  await page.waitForSelector(group + ' .bonsai-thumb--yes.is-active');
  await page.click(group + ' .bonsai-thumb--no');
  await page.click('.bonsai-footer__remove');
  await worker.waitForFunction(async () => {
    const rows = /** @type {BonsaiCapture[]} */ ((await chrome.storage.local.get('bonsaiCaptures')).bonsaiCaptures);
    return rows.length === 2 && !rows.some(c => c.postId?.startsWith('linkedin_notice_'));
  });
  assert.deepEqual(errors,[]);
  console.log('Feed rating: X + LinkedIn save, identity isolation, restoration and recycled-card checks passed.');
} finally { await browser.close(); server.close(); }
