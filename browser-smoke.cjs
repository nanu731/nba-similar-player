// Run with Playwright available to Node. The target defaults to local index.html.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

async function exercise(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 840 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(process.argv[2] || pathToFileURL(path.join(__dirname, 'index.html')).href);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.match').count(), 5);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator('#choose').click();
  await page.locator('#search').fill('jokic');
  await page.locator('#search').press('Enter');
  assert.match(await page.locator('#selected').innerText(), /Joki/);
  await page.locator('.match').last().click();
  const comparison = await page.locator('#comparison').innerText();
  await page.reload();
  assert.equal(await page.locator('#comparison').innerText(), comparison);
  await page.locator('#recenter').click();
  await page.goBack();
  assert.equal(await page.locator('#comparison').innerText(), comparison);
  await page.locator('.stats-table .term').first().click();
  await page.locator('#full-def').click();
  assert.equal(await page.evaluate(() => document.activeElement.id.startsWith('def-')), true);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Player selection, ranking, sharing, Back and definitions passed at '+width+'px.');
}
(async () => {
  const browser = await chromium.launch(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {});
  try {
    for (const width of [320, 390, 768, 1440]) await exercise(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
