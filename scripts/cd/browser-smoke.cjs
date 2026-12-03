// Read-only production smoke. No registration, orders or payment mutations.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.BREWLITE_PLAYWRIGHT_MODULE || 'playwright');
async function run() {
  const web = process.env.WEB_URL;
  const api = process.env.API_URL;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    // Confirm the browser actually uses the intended production API.
    const response = page.waitForResponse(r => r.url() === `${api}/products` && r.request().method() === 'GET' && r.ok(), { timeout: 90000 });
    await Promise.all([response, page.goto(`${web}/menu`, { timeout: 90000 })]);
    await page.getByRole('region', { name: 'Danh sách đồ uống' }).getByRole('link', { name: 'Xem chi tiết' }).first().waitFor({ timeout: 90000 });
    assert.equal(new URL(page.url()).origin, web);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log('PRODUCTION BROWSER MENU PASS');
  } finally { await browser.close(); }
}
run().catch(error => { console.error('Production browser smoke failed:', error.message); process.exitCode = 1; });
