import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await context.newPage();
const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', (err) => errors.push('PAGEERROR: ' + err.message));

const base = 'http://127.0.0.1:4173';
const password = 'demo-pass';
const log = (step) => console.log('\n✓ ' + step);
const assert = (condition, message) => { if (!condition) throw new Error('ASSERT: ' + message); };
const pathname = () => new URL(page.url()).pathname;
const navLabels = async () => (await page.locator('.nav-item').allInnerTexts()).map((text) => text.trim().split('\n')[0]);
const bodyText = () => page.locator('body').innerText();
const fillCaptcha = async () => {
  const code = (await page.locator('.login-captcha-code').textContent())?.trim() ?? '';
  await page.locator('#login-captcha').fill(code);
};

await page.goto(base + '/', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
assert(pathname() === '/login', 'unauthenticated root should redirect to /login');
assert((await page.locator('.login-panel h2').innerText()).includes('登录 KMQCMP'), 'login panel renders');
assert((await page.locator('.login-role-card').count()) === 0, 'login no longer offers role selection cards');
assert((await page.locator('.login-role-tabs, .kmlas-login-tabs').count()) === 0, 'role tab strip is removed from the login page');
assert((await page.locator('.kmlas-role-note').innerText()).includes('按账号权限自动进入对应工作台'), 'login explains the role is derived from the account');
assert(
  await page.locator('.kmlas-card-brand img').first().evaluate((img) => img.complete && img.naturalWidth > 0),
  'generated brand logo image renders in the login card',
);
assert(
  await page.locator('.kmlas-parent-lockup img').evaluate((img) => img.complete && img.naturalWidth === 800),
  'official KingMed logo is loaded in the login brand lockup',
);
assert(!(await bodyText()).includes('智能体'), 'login page must not mention agents');
log('unauthenticated guard and account-based login render (no role tabs, generated logo)');

assert(
  (await page.locator('#login-username').inputValue()) === '' && (await page.locator('#login-password').inputValue()) === '',
  'login form starts empty with no pre-filled credentials',
);
await page.locator('.login-submit').click();
await page.locator('.login-error').waitFor();
assert((await page.locator('.login-error').innerText()).includes('请输入登录账号'), 'empty credentials show an inline error');
await page.locator('#login-username').fill('qc-user');
await page.locator('#login-password').fill(password);
await fillCaptcha();
await page.locator('.login-submit').click();
await page.locator('.user-dashboard').waitFor();
assert(pathname() === '/', 'user lands on the personal workspace');
assert((await page.locator('.user-hero h1').innerText()).includes('江岚'), 'user dashboard greets the logged-in user');
assert((await page.locator('.user-hero').innerText()).includes('普通用户'), 'user workspace identifies the role');
const identityText = await page.locator('.topbar-identity').innerText();
assert(identityText.includes('江岚') && identityText.includes('广州金域'), 'top-right shows name and subsidiary');
assert((await navLabels()).join('|') === '工作台|应用广场|我的应用|我的申请|数据接口中心', 'ordinary user sees the scoped navigation');
assert(!(await bodyText()).includes('智能体'), 'user workspace must not mention agents');
assert((await page.locator('.kpi-card').count()) === 4, 'user workspace has four usage KPIs');
assert((await page.locator('.user-app-row').count()) === 1, 'user sees only their own application');
assert((await page.locator('.user-app-usage-card').innerText()).includes('室内质控异常分析助手'), 'user sees app usage for their own app');
assert((await page.locator('.user-request-list .user-request-row').count()) === 2, 'user sees their own API requests');
await page.screenshot({ path: 'qa/screens/v5-user-dashboard.png', fullPage: true });
log('ordinary user workspace: own app usage, own API requests, name/subsidiary top-right');

await page.locator('.nav-item', { hasText: '应用广场' }).click();
await page.locator('.hub-hero').waitFor();
assert(pathname() === '/home', 'application hub is reachable from navigation');
assert((await page.locator('.hub-app-card').count()) === 5, 'hub displays the five approved shared apps');
assert((await page.locator('.hub-app-card .badge-success').count()) >= 5, 'hub cards carry shared badges');
assert((await page.locator('.hub-app-card').first().innerText()).includes('立即使用'), 'shared apps offer an immediate-use action');
assert(!(await bodyText()).includes('智能体'), 'hub must not mention agents');
assert(!(await page.locator('.topbar-identity').innerText()).includes('管理员'), 'ordinary user is not identified as admin');

const launchValueBefore = await page.locator('.hub-hero-stats > div').nth(2).locator('strong').innerText();
await page.locator('.hub-app-card').first().getByRole('button', { name: /立即使用/ }).click();
await page.locator('.toast').waitFor();
assert((await page.locator('.toast').first().innerText()).includes('已通过统一入口打开'), 'launch action records a portal launch');
await page.waitForFunction(
  (before) => document.querySelector('.hub-hero-stats > div:nth-child(3) strong')?.textContent !== before,
  launchValueBefore,
);
assert(await page.locator('.hub-hero-stats > div').nth(2).locator('strong').innerText() !== launchValueBefore, 'launch counter increases');
log('hub shows shared apps and immediate use increments portal launches');

const search = page.getByRole('searchbox', { name: '搜索共享应用' });
await search.fill('分子');
await page.waitForTimeout(120);
assert((await page.locator('.hub-app-card').count()) === 1, 'hub search narrows shared apps');
assert((await page.locator('.hub-app-card').innerText()).includes('分子诊断质控助手'), 'hub search returns matching app');
await search.fill('不存在的共享应用');
await page.locator('.hub-empty').waitFor();
assert((await page.locator('.hub-empty').innerText()).includes('没有找到匹配的应用'), 'hub shows a designed empty state');
await page.getByRole('button', { name: '清空搜索' }).click();
assert((await page.locator('.hub-app-card').count()) === 5, 'clearing search restores all shared apps');
const firstCategory = page.locator('.hub-cat').nth(1);
await firstCategory.click();
assert((await firstCategory.getAttribute('class'))?.includes('is-active'), 'category chip can be selected');
await page.locator('.hub-cat', { hasText: '全部' }).click();
assert((await page.locator('.hub-app-card').count()) === 5, 'category reset restores all shared apps');

await page.locator('.hub-app-card', { hasText: '室内质控异常分析助手' }).getByRole('button', { name: /查看.*的详情/ }).click();
await page.locator('.drawer').waitFor();
const drawerText = await page.locator('.drawer').innerText();
assert(drawerText.includes('室内质控异常分析助手') && drawerText.includes('已共享至应用广场'), 'shared app drawer explains sharing scope');
assert(drawerText.includes('启动应用') && !(await page.locator('.drawer').getByRole('button', { name: '在线调试' }).count()), 'ordinary user sees launch rather than gateway debug');
await page.getByRole('button', { name: '关闭详情' }).click();
await page.waitForTimeout(120);
log('hub search, category filter, empty state, and shared app detail work');

await page.locator('.nav-item', { hasText: '我的应用' }).click();
await page.locator('.page-title', { hasText: '我的应用' }).waitFor();
assert((await page.locator('.apps-table tbody tr').count()) === 1, 'user app catalogue is scoped to own applications');
await page.locator('.apps-table tbody tr').first().getByRole('button').first().click().catch(async () => {
  await page.locator('.apps-table tbody tr').first().click();
});
await page.locator('.drawer').waitFor();
assert((await page.locator('.drawer').innerText()).includes('室内质控异常分析助手'), 'own application detail opens');
await page.getByRole('button', { name: '关闭详情' }).click();

await page.locator('.nav-item', { hasText: '我的申请' }).click();
await page.locator('.page-title', { hasText: '我的申请' }).waitFor();
assert((await page.locator('.approval-list-item').count()) === 1, 'my applications page opens on my pending request');
const tabs = (await page.locator('.approval-tab').allInnerTexts()).map((text) => text.replace(/\s+/g, ' ').trim());
assert(tabs.some((text) => text.includes('审批中')) && tabs.some((text) => text.includes('已通过')) && tabs.some((text) => text.includes('全部申请')), 'ordinary user sees progress-oriented approval tabs');
assert((await page.getByRole('button', { name: /通过申请|驳回申请/ }).count()) === 0, 'ordinary user cannot decide requests');
await page.locator('.approval-tab', { hasText: '全部申请' }).click();
assert((await page.locator('.approval-list-item').count()) === 2, 'all-requests tab lists only my two requests');
await page.locator('.approval-list-item', { hasText: '仪器档案查询' }).click();
await page.locator('.approval-detail-card').waitFor();
const approvalText = await page.locator('.approval-detail-card').innerText();
assert(approvalText.includes('江岚') && approvalText.includes('申请正在审批中'), 'own request detail shows applicant and pending state');
assert(!approvalText.includes('智能体') && !approvalText.includes('服务身份'), 'approval detail uses application-only language');
log('ordinary user only sees own API requests and cannot approve them');

await page.goto(base + '/gateway', { waitUntil: 'networkidle' });
await page.locator('.user-dashboard').waitFor();
assert(pathname() === '/', 'ordinary user is redirected away from the admin gateway');
assert((await page.locator('.nav-item', { hasText: '统一 API 网关' }).count()) === 0, 'ordinary user navigation has no admin gateway item');
log('admin-only routes and menu items are blocked for ordinary users');

await page.locator('button[aria-label="退出登录"]').click();
await page.locator('.login-page').waitFor();
assert(pathname() === '/login', 'logout returns to the login page');
await page.locator('#login-username').fill('qc-user');
await page.locator('#login-password').fill(password);
await fillCaptcha();
await page.locator('.login-submit').click();
await page.locator('.user-dashboard').waitFor();

await page.locator('.user-hero-actions .btn-lime').click();
const createModal = page.locator('.modal');
await createModal.waitFor();
assert((await createModal.innerText()).includes('上传质控应用'), 'user can open the quality-control application upload flow');
assert(!(await createModal.innerText()).includes('智能体'), 'upload flow contains no agent option');
assert((await createModal.locator('.kind-option, .runtime-option').count()) === 0, 'legacy kind/runtime controls are removed');
await page.locator('#app-name').fill('质控问答验证助手');
await page.locator('#app-desc').fill('用于验证普通用户上传质控应用、查看使用统计并申请数据权限的演示应用。');
await page.getByRole('button', { name: /下一步/ }).click();
await page.locator('#app-package').waitFor({ state: 'attached' });
assert((await createModal.locator('input[type="file"]').count()) === 1, 'upload flow provides an application package picker');
await page.locator('#app-package').setInputFiles({ name: 'demo-qc-bot.zip', mimeType: 'application/zip', buffer: Buffer.from('demo application package') });
await page.getByRole('button', { name: /下一步/ }).click();
await page.locator('.review-card').waitFor();
assert((await page.locator('.review-card').innerText()).includes('demo-qc-bot.zip'), 'upload review shows the application package');
await page.locator('.wizard-body .check-line input').check();
await page.getByRole('button', { name: /提交登记/ }).click();
await page.locator('.created-state').waitFor();
const createdText = await page.locator('.created-state').innerText();
assert(createdText.includes('质控问答验证助手') && createdText.includes('APP-009'), 'upload creates a new quality-control app as APP-009');
assert(createdText.includes('应用包') && createdText.includes('demo-qc-bot.zip'), 'created state records the uploaded artifact');
assert(createdText.includes('配置中') || createdText.includes('待'), 'new app starts before publication');
await page.screenshot({ path: 'qa/screens/v5-upload-created.png', fullPage: true });
await page.getByRole('button', { name: '完成', exact: true }).click();
await page.locator('.modal').waitFor({ state: 'detached' });
assert((await page.locator('.page-title').innerText()).includes('我的应用'), 'after upload the user stays in their application catalogue');
assert((await page.locator('.apps-table tbody tr').count()) === 2, 'uploaded application appears in my apps');
log('ordinary user completes package upload and gets a new APP-009 record');

await page.locator('.nav-item', { hasText: '工作台' }).click();
await page.locator('.user-dashboard').waitFor();
const firstKpi = await page.locator('.kpi-card').first().innerText();
assert(firstKpi.includes('2'), 'user dashboard reflects the newly uploaded app');
assert((await page.locator('.user-app-row').count()) === 2, 'personal usage list includes both of the user’s apps');
await page.locator('.nav-item', { hasText: '应用广场' }).click();
await page.locator('.hub-hero').waitFor();
assert((await page.locator('.hub-app-card').count()) === 5, 'unapproved new upload is not published to the shared hub');
assert(!(await page.locator('.hub-grid').innerText()).includes('质控问答验证助手'), 'configuring app stays out of the shared hub');
log('upload feeds personal workspace counts but is not shared before publication');

await page.locator('button[aria-label="退出登录"]').click();
await page.locator('.login-page').waitFor();
assert(
  (await page.locator('#login-username').inputValue()) === '' && (await page.locator('#login-password').inputValue()) === '',
  'login form stays blank after logout (no pre-filled account)',
);
await page.locator('#login-username').fill('admin');
await page.locator('#login-password').fill(password);
await fillCaptcha();
await page.locator('.login-submit').click();
await page.locator('.hero-panel').waitFor();
assert(
  (await navLabels()).join('|') === '工作台|应用广场|应用管理|授权审批|数据接口中心|统一 API 网关|身份与权限|安全审计|用户管理|角色管理|菜单管理|部门管理|组织管理|岗位管理|字典管理|参数设置|通知公告|日志管理|文件管理|客户端管理|接口密钥管理',
  'admin sees the full governance navigation including system management',
);
const adminIdentity = await page.locator('.topbar-identity').innerText();
assert(adminIdentity.includes('林知夏') && adminIdentity.includes('集团质量管理部') && adminIdentity.includes('平台管理员'), 'admin top-right shows name, subsidiary and role');
assert(!(await bodyText()).includes('一期能力') && !(await bodyText()).includes('建设路线') && !(await bodyText()).includes('平台底座'), 'admin workspace has no phase or roadmap menu wording');
assert(!(await bodyText()).includes('智能体'), 'admin workspace must not mention agents');
const menuGroups = await page.locator('.ry-menu-label').allInnerTexts();
assert(menuGroups.join('|') === '总览|应用管理|数据服务|安全与组织|系统管理', 'sidebar groups use the formal RuoYi-style menu structure');
const crumbText = await page.locator('.ry-breadcrumb').innerText();
assert(crumbText.includes('首页') && crumbText.includes('工作台'), 'topbar breadcrumb reflects the current page');
assert(await page.locator('.ry-tags-view').isVisible(), 'multi-tab view is visible below the topbar');
await page.getByRole('button', { name: '收起侧边栏' }).click();
await page.waitForFunction(() => {
  const width = document.querySelector('.ry-sidebar')?.getBoundingClientRect().width ?? 999;
  return width < 100;
});
const collapsedWidth = await page.locator('.ry-sidebar').evaluate((el) => el.getBoundingClientRect().width);
assert(collapsedWidth < 100, 'sidebar collapses into the compact icon rail');
await page.getByRole('button', { name: '展开侧边栏' }).click();
await page.waitForFunction(() => {
  const width = document.querySelector('.ry-sidebar')?.getBoundingClientRect().width ?? 0;
  return width > 200;
});
await page.locator('.nav-item', { hasText: '授权审批' }).click();
await page.locator('.ry-tag', { hasText: '授权审批' }).waitFor();
assert((await page.locator('.ry-tag').count()) >= 2, 'visiting a menu adds a closable page tag');
await page.getByRole('button', { name: '关闭 授权审批' }).click();
await page.waitForTimeout(150);
assert(!page.url().includes('/approvals'), 'closing the active tag returns to the previous tag');
await page.screenshot({ path: 'qa/screens/v5-admin-dashboard.png', fullPage: true });
log('admin account is recognised automatically and shows governance navigation plus identity in top-right');

await page.goto(base + '/home', { waitUntil: 'networkidle' });
await page.locator('.hub-hero').waitFor();
assert((await page.locator('.hub-app-card').count()) === 5, 'admins also get the shared application hub');
await page.goto(base + '/approvals?id=AP-20261224-018', { waitUntil: 'networkidle' });
await page.locator('.approval-detail-card').waitFor();
assert((await page.locator('.approval-detail-card').innerText()).includes('待审批'), 'admin opens the seeded pending request');
await page.getByRole('button', { name: /通过申请/ }).click();
await page.locator('#decision-comment').fill('范围与用途清晰，同意开通，限广州金域中心实验室使用。');
await page.getByRole('button', { name: /确认通过/ }).click();
await page.locator('.approval-tabs .approval-tab.is-active', { hasText: '授权台账' }).waitFor();
const decidedText = await page.locator('.approval-detail-card').innerText();
assert(decidedText.includes('授权已生效') && decidedText.includes('已同步至统一 API 网关'), 'admin approval takes effect and records gateway sync');
assert(decidedText.includes('林知夏'), 'approval records the administrator decider');
log('admin approval changes request state and syncs authorization');

await page.goto(base + '/apps?app=APP-001', { waitUntil: 'networkidle' });
await page.locator('.drawer').waitFor();
assert((await page.locator('.drawer').innerText()).includes('仪器档案查询'), 'approved API appears in the app drawer');
assert((await page.locator('.drawer').innerText()).includes('已共享至应用广场'), 'admin drawer keeps sharing visibility');
await page.getByRole('button', { name: '关闭详情' }).click();

await page.goto(base + '/apis?api=INSTRUMENT_PROFILE_GET', { waitUntil: 'networkidle' });
await page.locator('.drawer').waitFor();
await page.locator('.drawer-footer .btn-ghost').click();
await page.locator('.debug-modal').waitFor();
await page.getByRole('button', { name: /发起模拟调用/ }).click();
await page.locator('.result-banner').waitFor({ timeout: 5000 });
assert((await page.locator('.result-banner').innerText()).includes('200 · 调用成功'), 'approved API can be debugged successfully');
await page.locator('.result-actions .text-link').click();
await page.waitForURL('**/audit?q=*');
await page.locator('.drawer').waitFor();
assert((await page.locator('.drawer').innerText()).includes('仪器档案查询'), 'gateway debug trace links to its audit detail');
log('approved API debugs successfully and its trace opens in the audit page');

await page.goto(base + '/apps?app=APP-009', { waitUntil: 'networkidle' });
await page.locator('.drawer').waitFor();
assert((await page.locator('.drawer').innerText()).includes('尚未共享'), 'uploaded app starts unshared');
const publishButton = page.getByRole('button', { name: '审核通过并共享' });
assert((await publishButton.count()) === 1, 'admin can review and share an uploaded app');
await publishButton.click();
await page.waitForFunction(() => document.querySelector('.drawer')?.textContent?.includes('已共享至应用广场'));
assert((await page.locator('.drawer').innerText()).includes('运行中'), 'reviewed app becomes running');
await page.goto(base + '/home', { waitUntil: 'networkidle' });
await page.locator('.hub-hero').waitFor();
assert((await page.locator('.hub-app-card').count()) === 6, 'approved shared app appears on the hub');
assert((await page.locator('.hub-app-card', { hasText: '质控问答验证助手' }).count()) === 1, 'new shared app card is present');
log('admin review publishes uploaded app to the shared hub');

// ---- 系统管理：RuoYi 模型（用户/角色/菜单/部门/组织/岗位/字典/参数/公告/日志/文件/客户端/接口密钥）
await page.goto(base + '/system/user', { waitUntil: 'networkidle' });
await page.locator('.sys-crud-table').waitFor();
assert((await page.locator('.sys-crud-table tbody tr').count()) === 6, 'user management lists the six seeded accounts');
await page.locator('#sys-q-username').fill('zhouzi');
await page.locator('.sys-search-form .btn-primary').click();
await page.waitForTimeout(150);
assert((await page.locator('.sys-crud-table tbody tr').count()) === 1, 'user search narrows by account');
await page.locator('.sys-search-form .btn-ghost').click();
await page.waitForTimeout(150);
assert((await page.locator('.sys-crud-table tbody tr').count()) === 6, 'reset restores the full user list');

await page.locator('.sys-toolbar-left .btn-primary').click();
await page.locator('.modal').waitFor();
await page.locator('#sys-f-username').fill('linzhi');
await page.locator('#sys-f-name').fill('林知');
await page.locator('#sys-f-deptId').selectOption({ index: 1 });
await page.locator('#sys-f-phone').fill('13800001001');
await page.locator('#sys-f-roleId').selectOption({ label: '普通用户' });
await page.locator('.modal').getByRole('button', { name: '确定', exact: true }).click();
await page.locator('.modal').waitFor({ state: 'detached' });
await page.waitForTimeout(200);
assert((await page.locator('.sys-crud-table tbody tr', { hasText: 'linzhi' }).count()) === 1, 'a new user is appended to the user table');
const newUserRow = page.locator('.sys-crud-table tbody tr', { hasText: 'linzhi' }).first();
await newUserRow.locator('.sys-switch').click();
await page.waitForTimeout(200);
assert(!((await newUserRow.locator('.sys-switch').getAttribute('class')) ?? '').includes('is-on'), 'user status switch disables the account');
await newUserRow.locator('.sys-check-col input').check();
await page.locator('.sys-toolbar-left .sys-btn-danger').click();
await page.locator('.modal').getByRole('button', { name: '确定删除' }).click();
await page.locator('.modal').waitFor({ state: 'detached' });
await page.waitForTimeout(200);
assert((await page.locator('.sys-crud-table tbody tr', { hasText: 'linzhi' }).count()) === 0, 'deleting a user removes the row');
await page.screenshot({ path: 'qa/screens/v5-system-user.png', fullPage: true });
log('user management: search, reset, create, status switch and delete');

await page.goto(base + '/system/menu', { waitUntil: 'networkidle' });
await page.locator('.sys-table').waitFor();
assert((await page.locator('.sys-table tbody tr').count()) >= 70, 'menu tree lists directories, menus and button permissions');
await page.locator('#menu-q-name').fill('网关');
await page.waitForTimeout(200);
assert(
  (await page.locator('.sys-table tbody tr').count()) === 2
    && (await page.locator('.sys-table tbody tr').first().innerText()).includes('数据服务'),
  'menu search keeps matched rows together with their ancestor directory',
);
await page.locator('#menu-q-name').fill('');
await page.waitForTimeout(150);
assert((await page.locator('.sys-table tbody tr').count()) >= 70, 'clearing the search restores the full menu tree');

const builtinMenuRow = page.locator('.sys-table tbody tr', { hasText: '菜单管理' }).first();
assert(await builtinMenuRow.locator('.sys-switch').first().isDisabled(), 'builtin menu switches are protected');
assert(await builtinMenuRow.locator('.sys-link.danger').isDisabled(), 'builtin menus cannot be deleted');

await page.locator('.sys-toolbar-left .btn-primary').click();
await page.locator('#menu-name').fill('质控看板');
await page.locator('#menu-path').fill('/system/qc-board');
await page.locator('#menu-perms').fill('system:qcboard:list');
await page.locator('.modal').getByRole('button', { name: '确定新增' }).click();
await page.locator('.modal').waitFor({ state: 'detached' });
await page.waitForTimeout(250);
assert((await page.locator('.sys-table tbody tr', { hasText: '质控看板' }).count()) === 1, 'a new menu is appended to the tree');

await page.locator('.sys-toolbar-left .btn-primary').click();
await page.locator('#menu-name').fill('重复权限校验');
await page.locator('#menu-path').fill('/system/dup');
await page.locator('#menu-perms').fill('system:qcboard:list');
await page.locator('.modal').getByRole('button', { name: '确定新增' }).click();
await page.locator('.sys-form-error').waitFor();
assert((await page.locator('.sys-form-error').innerText()).includes('已被其他菜单使用'), 'duplicate permission keys are rejected');
await page.getByRole('button', { name: '取消' }).click();

const createdMenuRow = page.locator('.sys-table tbody tr', { hasText: '质控看板' }).first();
await createdMenuRow.locator('.sys-link.danger').click();
await page.locator('.modal').getByRole('button', { name: '确认删除' }).click();
await page.locator('.modal').waitFor({ state: 'detached' });
await page.waitForTimeout(200);
assert((await page.locator('.sys-table tbody tr', { hasText: '质控看板' }).count()) === 0, 'deleting a menu removes it from the tree');
await page.screenshot({ path: 'qa/screens/v5-system-menu.png', fullPage: true });
log('menu management: tree, search, builtin protection, create/validate/delete');

await page.goto(base + '/system/role', { waitUntil: 'networkidle' });
await page.locator('.sys-table').waitFor();
assert((await page.locator('.sys-table tbody tr').count()) === 4, 'role page lists the four built-in roles');
const userRoleRow = page.locator('.sys-table tbody tr', { hasText: '普通用户' }).first();
await userRoleRow.getByRole('button', { name: '修改' }).click();
await page.locator('.perm-tree').waitFor();
assert((await page.locator('.perm-tree-row').count()) >= 40, 'role editor renders the full menu and button permission tree');
const apiGrantNode = page.locator('.perm-tree-row', { hasText: '数据接口中心' }).first();
assert(((await apiGrantNode.locator('.perm-check').getAttribute('class')) ?? '').includes('is-checked'), 'ordinary user role is granted the data API center');
await apiGrantNode.locator('.perm-check').click();
await page.locator('.modal').getByRole('button', { name: '保存修改' }).click();
await page.locator('.modal').waitFor({ state: 'detached' });
await page.waitForTimeout(250);
await page.screenshot({ path: 'qa/screens/v5-system-role.png', fullPage: true });

await userRoleRow.getByRole('button', { name: '数据权限' }).click();
await page.locator('.perm-scope-option').first().waitFor();
assert((await page.locator('.perm-scope-option').count()) === 5, 'data scope offers the five RuoYi data scope options');
await page.locator('.modal').getByRole('button', { name: '取消' }).click();
await page.locator('.modal').waitFor({ state: 'detached' });

await userRoleRow.getByRole('button', { name: '分配用户' }).click();
await page.locator('.perm-member-picker').waitFor();
assert((await page.locator('.perm-pick-row').count()) >= 3, 'member picker lists the platform accounts');
await page.locator('.modal').getByRole('button', { name: '取消' }).click();
await page.locator('.modal').waitFor({ state: 'detached' });
log('role management: role list, menu permission tree, data scope and member assignment');

// 日志管理二级菜单
await page.goto(base + '/system/log/oper', { waitUntil: 'networkidle' });
await page.locator('.page-title', { hasText: '操作日志' }).waitFor();
assert((await page.locator('.ry-submenu-item').count()) === 2, 'log management expands into operation and login logs');
assert((await page.locator('.ry-submenu-item.is-active').innerText()).includes('操作日志'), 'operation log is highlighted in the submenu');
await page.locator('.ry-submenu-item', { hasText: '登录日志' }).click();
await page.locator('.page-title', { hasText: '登录日志' }).waitFor();
assert(pathname() === '/system/log/login', 'submenu navigates to the login log page');
log('nested log management submenu expands and switches between operation and login logs');

const adminRoutes = ['/', '/home', '/apps', '/apis', '/approvals', '/gateway', '/identity', '/audit',
  '/system/user', '/system/role', '/system/menu', '/system/dept', '/system/org', '/system/post',
  '/system/dict', '/system/config', '/system/notice', '/system/log/oper', '/system/log/login',
  '/system/file', '/system/client', '/system/apikey'];
const overflow = [];
for (const route of adminRoutes) {
  await page.goto(base + route, { waitUntil: 'networkidle' });
  for (const width of [1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 950 });
    await page.waitForTimeout(60);
    const data = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    if (data.scrollWidth > data.innerWidth + 1) overflow.push({ route, width, ...data });
  }
}
await page.setViewportSize({ width: 1440, height: 950 });
assert(overflow.length === 0, 'admin routes must not overflow horizontally: ' + JSON.stringify(overflow));
log('admin routes stay within the viewport from desktop to mobile');

await page.locator('button[aria-label="退出登录"]').click();
await page.locator('.login-page').waitFor();
await page.locator('#login-username').fill('qc-user');
await page.locator('#login-password').fill(password);
await fillCaptcha();
await page.locator('.login-submit').click();
await page.locator('.user-dashboard').waitFor();
assert(
  (await navLabels()).join('|') === '工作台|应用广场|我的应用|我的申请',
  'revoking a menu permission narrows the ordinary user navigation',
);
await page.goto(base + '/apis', { waitUntil: 'networkidle' });
await page.locator('.user-dashboard').waitFor();
assert(pathname() === '/', 'route guard blocks a page that was revoked from the role permissions');
await page.goto(base + '/system/menu', { waitUntil: 'networkidle' });
await page.locator('.user-dashboard').waitFor();
assert(pathname() === '/', 'ordinary user cannot reach the system management pages');
log('role permission changes take effect on the sidebar, route guard and system pages');
const userRoutes = ['/', '/home', '/apps', '/apis', '/approvals'];
for (const route of userRoutes) {
  await page.goto(base + route, { waitUntil: 'networkidle' });
  for (const width of [1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 950 });
    await page.waitForTimeout(60);
    const data = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    if (data.scrollWidth > data.innerWidth + 1) overflow.push({ route: 'user ' + route, width, ...data });
  }
}
await page.setViewportSize({ width: 1440, height: 950 });
assert(overflow.length === 0, 'user routes must not overflow horizontally: ' + JSON.stringify(overflow));
log('user routes stay within the viewport from desktop to mobile');

await page.goto(base + '/', { waitUntil: 'networkidle' });
await page.keyboard.press('Meta+k');
await page.locator('.palette').waitFor();
await page.locator('.palette-search input').fill('质控结果');
await page.waitForTimeout(200);
assert((await page.locator('.palette-item').count()) >= 1, 'global search returns API results for users');
await page.keyboard.press('Escape');

assert(errors.length === 0, 'console had errors: ' + JSON.stringify(errors));
console.log('\nALL V5 CHECKS PASSED');
await browser.close();
