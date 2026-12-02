// @ts-check
/* global chrome, document */
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const ext = resolve('extension');
const version = JSON.parse(readFileSync('package.json','utf8')).version;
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
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if(m.type()==='error') errors.push(m.text()); });
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (!req.isNavigationRequest()) { void req.respond({status:204,body:""}); return; }
    const linked = req.url().includes('linkedin.com');
    const body = linked
      ? `<div data-testid="mainFeed"><div role="listitem">Suggested people</div><div role="listitem" componentkey="update-card-focusfixtureFeedType_MAIN_FEED_RELEVANCE"><a href="https://www.linkedin.com/in/fixture/"><p>Fixture Author</p></a><time datetime="2026-12-01T12:00:00Z"></time><span data-testid="expandable-text-box">Fixture post</span><video poster="https://example.org/poster.png"></video><a href="https://example.org/article"><h3>Article title</h3></a><button id="native">Like</button></div></div><script type="application/json">{"duplicateDetection":{"dedupeId":"urn:li:ugcPost:123","semanticId":"fixture"}}</script>`
      : `<div><article role="article"><div data-testid="User-Name">Test @test</div><a href="/test/status/123"><time datetime="2026-12-02T00:00:00Z">Today</time></a><div data-testid="tweetText">X fixture</div><div role="group"></div></article></div>`;
    void req.respond({status:200,contentType:'text/html',body:`<!doctype html><html><body>${body}</body></html>`});
  });
  for (const host of ['https://x.com/home','https://www.linkedin.com/feed/']) {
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
    await page.click('.bonsai-thumb--no');
    await worker.waitForFunction(async postId => {
      const data = await chrome.storage.local.get('bonsaiCaptures');
      return /** @type {BonsaiCapture[]} */ (data.bonsaiCaptures).some(c => c.postId === postId && c.decision === 'no');
    }, {}, id);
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
  assert.deepEqual(errors,[]);
  console.log('Feed rating: X + LinkedIn save, identity isolation, restoration and recycled-card checks passed.');
} finally { await browser.close(); }
