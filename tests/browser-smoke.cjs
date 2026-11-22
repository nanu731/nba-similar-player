// Run with Playwright available to Node. The target defaults to local index.html.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");

async function exercise(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 840 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(
    process.argv[2] ||
      pathToFileURL(path.join(__dirname, "..", "index.html")).href,
  );
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator(".match").count(), 5);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  const originalPlayer = await page.locator("#selected").innerText();
  const surprise = page.getByRole("button", {
    name: "Surprise me: choose a random player",
  });
  const surpriseBox = await surprise.boundingBox();
  assert.ok(surpriseBox.width >= 44 && surpriseBox.height >= 44);
  await surprise.focus();
  await surprise.press("Enter");
  const randomPlayer = await page.locator("#selected").innerText();
  assert.notEqual(randomPlayer, originalPlayer);
  assert.equal(await page.locator(".match").count(), 5);
  assert.ok(
    (await page.locator("#announce").textContent()).includes(randomPlayer),
  );
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "surprise",
  );
  assert.ok(
    await page
      .locator(".pixel-ball")
      .evaluate((el) => el.getAnimations().length > 0),
  );
  await page.reload();
  assert.equal(await page.locator("#selected").innerText(), randomPlayer);
  await page.goBack();
  assert.equal(await page.locator("#selected").innerText(), originalPlayer);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await surprise.focus();
  await surprise.press("Space");
  assert.notEqual(
    await page.locator("#selected").innerText(),
    originalPlayer,
  );
  assert.equal(
    await page
      .locator(".pixel-icon")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  for (let i = 0; i < 5; i++) {
    const previous = await page.locator("#selected").innerText();
    await surprise.click();
    assert.notEqual(await page.locator("#selected").innerText(), previous);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#choose").click();
  await page.locator("#search").fill("Steph Curry");
  assert.equal(await page.locator("#roster button").count(), 1);
  assert.match(await page.locator("#roster").innerText(), /Stephen Curry/);
  await page.locator("#search").fill("jokic");
  await page.locator("#search").press("Enter");
  assert.match(await page.locator("#selected").innerText(), /Joki/);
  await page.locator(".match").last().click();
  const comparison = await page.locator("#comparison").innerText();
  await page.reload();
  assert.equal(await page.locator("#comparison").innerText(), comparison);
  await page.locator("#recenter").click();
  await page.goBack();
  assert.equal(await page.locator("#comparison").innerText(), comparison);
  await page.locator(".stats-table .term").first().click();
  await page.locator("#full-def").click();
  assert.equal(
    await page.evaluate(() => document.activeElement.id.startsWith("def-")),
    true,
  );
  // Find an actual pair that rounds to the same tenth, then verify independent controls.
  const testCase = await page.evaluate(() => {
    for (const player of NBA_DATA.players) {
      const nearest = NBA_MODEL.rank(player).slice(0, 5);
      const i = nearest.findIndex(
        (m, i) =>
          i > 0 && m.score.toFixed(1) === nearest[i - 1].score.toFixed(1),
      );
      if (i > 0)
        return { name: player.name, i, twin: nearest[i].player.name };
    }
  });
  assert.ok(testCase);
  await page.locator("#choose").click();
  await page.locator("#search").fill(testCase.name);
  await page.locator("#search").press("Enter");
  const choices = page.locator("#map .map-choice");
  const labels = await choices.locator(".map-score").allTextContents();
  assert.equal(
    labels[testCase.i].split(" · ")[1],
    labels[testCase.i - 1].split(" · ")[1],
  );
  const hit = choices.nth(testCase.i).locator(".label-hit");
  const target = await hit.boundingBox();
  assert.ok(target.width >= 44 && target.height >= 44);
  await hit.click();
  assert.ok(
    (await page.locator("#comparison").innerText()).includes(testCase.twin),
  );
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Player selection, ranking, sharing, Back and definitions passed at " +
      width +
      "px.",
  );
}
(async () => {
  const browser = await chromium.launch(
    process.env.BROWSER_CHANNEL
      ? { channel: process.env.BROWSER_CHANNEL }
      : {},
  );
  try {
    for (const width of [320, 390, 768, 1440]) await exercise(browser, width);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
