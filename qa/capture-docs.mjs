import { chromium } from 'playwright-core';

const base = 'http://127.0.0.1:4173';
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});

const shot = async (page, name, options = {}) => {
  await page.waitForTimeout(280);
  await page.screenshot({ path: `docs/screenshots/${name}.png`, ...options });
  console.log('shot', name);
};

const fillCaptcha = async (page) => {
  const code = (await page.locator('.login-captcha-code').textContent())?.trim() ?? '';
  await page.locator('#login-captcha').fill(code);
};

const login = async (page, role) => {
  const admin = role === 'admin';
  await page.locator('#login-username').fill(admin ? 'admin' : 'qa-user');
  await page.locator('#login-password').fill('qa-pass');
  await fillCaptcha(page);
  await page.locator('.login-submit').click();
  await page.locator(admin ? '.hero-panel' : '.user-dashboard').waitFor();
};

// Desktop user + admin pages on a clean demo state.
const desktop = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 1 });
const page = await desktop.newPage();
await page.goto(base + '/login', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await shot(page, 'login');
await login(page, 'user');
await shot(page, 'user-dashboard');
await page.goto(base + '/home', { waitUntil: 'networkidle' });
await page.locator('.hub-hero').waitFor();
await shot(page, 'home');
await page.goto(base + '/apps', { waitUntil: 'networkidle' });
await page.locator('.page-title', { hasText: '我的应用' }).waitFor();
await shot(page, 'user-apps');
await page.goto(base + '/approvals', { waitUntil: 'networkidle' });
await page.locator('.page-title', { hasText: '我的申请' }).waitFor();
await shot(page, 'user-approvals');

await page.locator('button[aria-label="退出登录"]').click();
await page.locator('.login-page').waitFor();
await login(page, 'admin');
for (const [route, name, ready] of [
  ['/', 'dashboard', '.hero-panel'],
  ['/home', 'home-admin', '.hub-hero'],
  ['/apps', 'apps', '.page-title'],
  ['/apis', 'apis', '.page-title'],
  ['/approvals', 'approvals', '.approval-detail-card'],
  ['/gateway', 'gateway', '.page-title'],
  ['/identity', 'identity', '.page-title'],
  ['/audit', 'audit', '.page-title'],
  ['/system/user', 'system-user', '.sys-crud-table'],
  ['/system/role', 'system-role', '.sys-table'],
  ['/system/menu', 'system-menu', '.sys-table'],
  ['/system/dept', 'system-dept', '.sys-table'],
  ['/system/dict', 'system-dict', '.sys-crud-table'],
  ['/system/log/oper', 'system-log', '.sys-crud-table'],
  ['/system/apikey', 'system-apikey', '.sys-crud-table'],
]) {
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await page.locator(ready).first().waitFor();
  await shot(page, name);
}
await desktop.close();

// Approval → gateway debug → audit trace screenshot sequence.
const flow = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 1 });
const p = await flow.newPage();
await p.goto(base + '/login', { waitUntil: 'networkidle' });
await login(p, 'admin');
await p.goto(base + '/approvals?id=AP-20261224-018', { waitUntil: 'networkidle' });
await p.locator('.approval-detail-card').waitFor();
await p.getByRole('button', { name: /通过申请/ }).click();
await p.locator('#decision-comment').fill('范围与用途清晰，同意开通，限临床生化使用。');
await p.getByRole('button', { name: /确认通过/ }).click();
await p.locator('.approval-tabs .approval-tab.is-active', { hasText: '授权台账' }).waitFor();
await shot(p, 'approval-approved');
await p.goto(base + '/apis?api=INSTRUMENT_PROFILE_GET', { waitUntil: 'networkidle' });
await p.locator('.drawer').waitFor();
await p.locator('.drawer-footer .btn-ghost').click();
await p.locator('.debug-modal').waitFor();
await p.getByRole('button', { name: /发起模拟调用/ }).click();
await p.locator('.result-banner').waitFor({ timeout: 5000 });
await shot(p, 'gateway-debug');
await p.locator('.result-actions .text-link').click();
await p.waitForURL('**/audit?q=*');
await p.locator('.drawer').waitFor();
await shot(p, 'audit-trace-detail');
await flow.close();

// Mobile snapshots.
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const m = await mobile.newPage();
await m.goto(base + '/login', { waitUntil: 'networkidle' });
await shot(m, 'login-mobile');
await login(m, 'user');
await shot(m, 'user-dashboard-mobile');
await m.goto(base + '/home', { waitUntil: 'networkidle' });
await m.locator('.hub-hero').waitFor();
await shot(m, 'home-mobile');
await mobile.close();

await browser.close();
