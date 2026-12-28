import { chromium } from 'playwright-core';
import fs from 'node:fs';

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
const axe = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const base = 'http://127.0.0.1:4173';
const violations = [];

const scan = async (label) => {
  await page.waitForTimeout(200);
  await page.addScriptTag({ content: axe });
  const results = await page.evaluate(async () =>
    window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }),
  );
  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.length,
    sample: violation.nodes[0]?.target?.join(' '),
    message: violation.nodes[0]?.failureSummary?.split('\n')[0],
  }));
  if (summary.length) violations.push({ label, violations: summary });
  console.log(label.padEnd(24), summary.length ? JSON.stringify(summary) : '0 violations');
};

const fillCaptcha = async () => {
  const code = (await page.locator('.login-captcha-code').textContent())?.trim() ?? '';
  await page.locator('#login-captcha').fill(code);
};

const login = async (role) => {
  const admin = role === 'admin';
  await page.locator('#login-username').fill(admin ? 'admin' : 'qa-user');
  await page.locator('#login-password').fill('qa-pass');
  await fillCaptcha();
  await page.locator('.login-submit').click();
  await page.locator(admin ? '.hero-panel' : '.user-dashboard').waitFor();
};

await page.goto(base + '/login', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await scan('login');

await login('user');
for (const route of ['/', '/home', '/apps', '/apis', '/approvals']) {
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await scan('user ' + route);
}
await page.goto(base + '/apps?new=1', { waitUntil: 'networkidle' });
await page.locator('.modal').waitFor();
await scan('user upload modal');
await page.locator('.modal').getByRole('button', { name: /关闭/ }).first().click().catch(() => {});
await page.goto(base + '/apps?app=APP-001', { waitUntil: 'networkidle' });
await page.locator('.drawer').waitFor();
await scan('user app drawer');
await page.locator('button[aria-label="关闭详情"]').click();
await page.keyboard.press('Meta+k');
await page.locator('.palette').waitFor();
await scan('user command palette');
await page.keyboard.press('Escape');

await page.locator('button[aria-label="退出登录"]').click();
await page.locator('.login-page').waitFor();
await login('admin');
for (const route of ['/', '/home', '/apps', '/apis', '/approvals', '/gateway', '/identity', '/audit', '/system/menu', '/system/permission']) {
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await scan('admin ' + route);
}
await page.goto(base + '/approvals?id=AP-20261224-018', { waitUntil: 'networkidle' });
await page.locator('.approval-detail-card').waitFor();
await scan('admin approval detail');
await page.goto(base + '/apps?app=APP-004', { waitUntil: 'networkidle' });
await page.locator('.drawer').waitFor();
await scan('admin unshared app drawer');
await page.goto(base + '/apis?api=INSTRUMENT_PROFILE_GET', { waitUntil: 'networkidle' });
await page.locator('.drawer').waitFor();
await scan('admin API drawer');
await page.goto(base + '/system/menu', { waitUntil: 'networkidle' });
await page.locator('.sys-table').waitFor();
await page.getByRole('button', { name: /新增菜单/ }).first().click();
await page.locator('.modal').waitFor();
await scan('admin menu editor');
await page.locator('.modal').getByRole('button', { name: '取消' }).click();
await page.goto(base + '/system/permission', { waitUntil: 'networkidle' });
await page.locator('.perm-layout').waitFor();
await page.locator('.perm-role-card', { hasText: '质控业务管理员' }).click();
await page.waitForTimeout(200);
await scan('admin role permissions');
await page.locator('.perm-tab', { hasText: '成员授权' }).click();
await scan('admin role members');

await browser.close();
if (violations.length) {
  console.error('\nA11Y VIOLATIONS:', JSON.stringify(violations, null, 2));
  process.exitCode = 1;
} else {
  console.log('\nALL A11Y CHECKS PASSED');
}
