# 版本记录

从 v4.0.0 起，每个原型交付版本都会保存源码、构建产物、截图和验证记录到 `versions/<版本号>/`。

## v5.4.0 · 2026-12-29

**定位**：按 RuoYi-Vue3 的「系统管理」完整模块重做后台管理，替换上一版自创的「菜单管理 / 权限管理」两页。

### 新增

- **系统管理 13 个模块**（`/system/*`）：用户管理、角色管理、菜单管理、部门管理、组织管理、岗位管理、字典管理、参数设置、通知公告、日志管理（操作日志 / 登录日志）、文件管理、客户端管理、接口密钥管理；侧栏「系统管理」分组带「日志管理」二级菜单（可展开/收起，折叠态直接展示子项）。
- **通用列表页范式 `SysCrud`**（`src/components/system/SysCrud.tsx`）：搜索区（label + 输入/下拉 + 搜索/重置）、工具栏（新增/修改/删除/导出/显示搜索/刷新）、复选框列、状态开关、行操作（查看/修改/删除/自定义）、分页（共 N 条 / 每页条数 / 上下页）、编辑弹窗、查看弹窗、删除确认、CSV 导出；所有系统管理页共用。
- **系统管理种子数据 `SYS_DATA_SEED`**（`src/data.ts`）：6 个用户、10 个部门、10 个组织、5 个岗位、5 个字典类型 + 14 个字典数据、5 个参数、4 条通知公告、10 条操作日志、8 条登录日志、6 个文件、4 个客户端、3 个接口密钥。
- **上下文通用增删改**：`saveSysRecord(collection, record, isNew)` 与 `removeSysRecords(collection, ids)`，自动生成 id 并写入安全审计；`sysConfigs` 内置参数与 `U-001` 管理员账号受删除保护。
- **角色管理**：角色列表（搜索 / 新增 / 修改 / 删除 / 启停用 / 内置保护）+ 编辑弹窗（角色名称、权限字符、显示顺序、状态、备注 + 菜单权限树）+ 数据权限弹窗（5 档 + 自定组织）+ 分配用户弹窗（勾选账号调整所属角色）。
- **菜单权限树联动修正**：勾选连带勾选整棵子树并补齐祖先；取消勾选只移除自身子树并清理已无授权下级的祖先；父节点部分勾选显示半选态（横线）。

### 调整

- 导航（`src/lib/nav.ts`）：`PageMeta` 支持 `children`，`NAVIGATION` 支持嵌套分组；页面定义扩展为 22 项（新增 13 个系统管理页面，移除 `/system/permission`）。
- 路由（`src/App.tsx`）：13 个系统管理页面全部由 `RequirePath` 包裹；`/system/permission` 路由移除，旧地址回落工作台。
- 菜单种子（`src/data.ts`）：`buildSystemMenus()` 生成 `DIR-SYSTEM` 下的目录 / 菜单 / 按钮权限标识（`system:user:*`、`system:role:*`、`system:menu:*` …），全部标记为内置受保护；`ROLE-ADMIN` 通过 `ALL_MENU_IDS` 自动获得全部新权限。
- 演示状态：`STORAGE_VERSION` 由 5 升至 6，`DemoState` 新增 `sys: SysData`，首次打开按新结构初始化。
- 删除旧文件：`src/pages/system/MenuManagePage.tsx`、`src/pages/system/PermissionManagePage.tsx`。
- 样式（`src/styles-system.css`）：补充搜索区、工具栏、复选表格、状态标签、分页、详情栅格、字典弹窗、侧栏二级菜单等样式；对比度保持 WCAG AA。
- 版本号升为 `5.4.0`（`package.json`、`package-lock.json`、侧栏与页脚版本标记）。

### 验证

- `npm run qa:v5`：18 组交互检查通过（新增用户管理增删改查、角色权限树/数据权限/分配用户、日志管理二级菜单；管理路由扩展至 22 条）。
- `npm run qa:a11y`：41 个界面状态，axe-core WCAG A/AA 0 违规。
- `npm run build`：TypeScript 检查与生产构建通过。
- `npm run qa:capture`：刷新 `docs/screenshots/`（26 张，新增 system-user / system-role / system-dept / system-dict / system-log / system-apikey）。

### 产物

- 版本包：`versions/v5.4.0/kmqcmp-prototype-v5.4.0.zip`
- 发布说明：`versions/v5.4.0/RELEASE_NOTES.md`

## v5.3.1 · 2026-12-29

**定位**：命名统一修正——`kmqcp` → `kmqcmp`（原型目录、包名、仓库名、Pages 地址、文档与代码标识符）。

### 调整

- 本地项目目录：`DeepSeekProject/kmqcp-prototype` → `DeepSeekProject/kmqcmp-prototype`。
- `package.json` / `package-lock.json` 包名 `kmqcp-prototype` → `kmqcmp-prototype`。
- GitHub 仓库：`chimochiu/kmqcp-prototype` → `chimochiu/kmqcmp-prototype`；GitHub Pages 地址随之变为 **https://chimochiu.github.io/kmqcmp-prototype/**（工作流 `VITE_BASE="/${GITHUB_REPOSITORY#*/}/"` 为动态取值，仓库改名后自动适配，无需改 YAML）。
- 代码标识符：`STORAGE_KEY` 由 `kmqcp_demo_v1` 改为 `kmqcmp_demo_v1`（演示状态重新初始化，不影响功能）。
- 文档：`README.md` 的在线地址、仓库地址、本地路径、目录树、部署说明；`vite.config.ts` 注释；`CHANGELOG.md` 中的历史 Pages 地址同步为 `kmqcmp`。
- 版本号升为 `5.3.1`（`package.json`、`package-lock.json`、侧栏与页脚版本标记）。

### 验证

- `npm run qa:v5`：17 组交互检查通过。
- `npm run qa:a11y`：25 个界面状态，axe-core WCAG A/AA 0 违规。
- `npm run build`：TypeScript 检查与生产构建通过。
- 仓库改名后推送 `main`，Actions「Deploy to GitHub Pages」成功；线上冒烟：新地址可访问、登录无角色选项卡、Logo 正常、`admin` 导航含菜单管理/权限管理。

### 产物

- 版本包：`versions/v5.3.1/kmqcmp-prototype-v5.3.1.zip`
- 发布说明：`versions/v5.3.1/RELEASE_NOTES.md`

## v5.3.0 · 2026-12-28

**定位**：生成新系统 Logo、登录页去角色选项卡（按账号自动分角色）、内置 RuoYi 式「菜单管理 / 权限管理」。

### 新增

- **系统 Logo**：按 `docs/prompts/brand-logo.prompt.txt` 生成品牌图标（圆角方形绿渐变 `#00A693 → #007D6C`、白色六边形轮廓 + 心电脉冲、右上橙色圆点 `#F39423`），输出 `public/brand-logo.png`（512×512，透明圆角）与 `public/brand-logo.webp`；`BrandMark` 改为渲染该图标，`index.html` favicon 同步替换。
- **菜单管理** `/system/menu`：RuoYi `sys_menu` 模型（目录 M / 菜单 C / 按钮 F），5 个目录 + 10 个菜单 + 13 个按钮权限共 28 项；KPI 条、关键字搜索（保留命中项及祖先）、类型筛选、树表展开折叠、显示/状态开关、新增/修改/新增下级/删除（级联回收下级与角色授权）、权限标识唯一校验、内置项保护。
- **权限管理** `/system/permission`：RuoYi `sys_role` 模型（平台超级管理员 / 质控业务管理员 / 数据服务管理员 / 普通用户）；角色列表 + 详情四指标，三个 Tab：菜单与按钮权限树（父子联动、半选、全选/全不选）、数据权限（全部 / 自定 / 本部门 / 本部门及以下 / 仅本人 + 自定组织）、成员授权（内置账号 + 授权成员增删）。
- `src/pages/system/`、`src/styles-system.css`：系统管理页面与样式。
- `src/types.ts` 新增 `SystemMenu` / `Role` / `MenuType` / `DataScopeType` 等类型；`src/data.ts` 新增 `SYSTEM_MENU_SEED`、`ROLE_SEED`。
- `src/lib/nav.ts` 新增 RBAC 链路：`visibleMenuIds` → `allowedPathsFor(账号 → 角色 → menuIds → 可见菜单)` → 导航 / 路由守卫；`countRolePermissions` 统计角色权限点。
- `AppContext` 新增 `saveMenu` / `removeMenu` / `toggleMenuStatus` / `toggleMenuVisible` / `saveRole` / `removeRole` / `setRoleMenus` / `setRoleDataScope` / `addRoleMembers` / `removeRoleMember`，全部写入安全审计；`STORAGE_VERSION` 升至 5。

### 调整

- **登录页去角色选项卡**：删除「普通用户登录 / 平台管理员登录」双卡片与 `role` 选择逻辑，改为按登录账号自动识别角色并进入对应工作台；新增提示条「按账号权限自动进入对应工作台」；登录按钮文案统一为「登录」。
- **登录卡下移**：`styles-login-reference.css` 顶部留白改为 `clamp(128px, 22vh, 232px)`，卡片整体下移，品牌区与卡片间距略收紧。
- **路由守卫改为按权限放行**：`AdminOnly` 替换为 `RequirePath`，`/home`、`/apps`、`/apis`、`/approvals`、`/gateway`、`/identity`、`/audit`、`/system/menu`、`/system/permission` 均按角色菜单权限判定，无权限重定向回工作台。
- 侧栏新增「系统管理」分组（菜单管理 / 权限管理）；普通用户「应用管理」组显示为「我的工作」（我的应用 / 我的申请）。
- 修复权限页指标辅助文字对比度（`#7b8490 → #5f6b76`，WCAG AA 通过）。
- 版本号升为 `5.3.0`（`package.json`、`package-lock.json`、侧栏与页脚版本标记）。

### 验证

- `npm run qa:v5`：17 组交互检查通过（新增菜单管理、权限管理、权限变更实时生效三组）。
- `npm run qa:a11y`：登录页 + 普通用户 5 页 + 管理员 10 页 + 弹层/详情，共 25 个界面状态；axe-core WCAG A/AA 0 违规。
- `npm run build`：TypeScript 检查与生产构建通过。
- `npm run qa:capture`：重新生成 21 张文档截图（新增 `system-menu.png`、`system-permission.png`）。

### 产物

- 版本包：`versions/v5.3.0/kmqcmp-prototype-v5.3.0.zip`
- 发布说明：`versions/v5.3.0/RELEASE_NOTES.md`
- Logo：`public/brand-logo.png`、`public/brand-logo.webp`
- 方案：`docs/prompts/brand-logo.prompt.txt`

## v5.2.0 · 2026-12-28

**定位**：登录页换用新生成的全幅系统背景图（玻璃实验台主视觉）。

### 新增

- 按 `docs/prompts/login-background.v2.prompt.txt` 生成 16:9 登录背景图 `public/login-background-art-v2.webp`（1672×941，约 60 KB）：浅水青底、中左玻璃实验台主视觉（六边形细胞 / 样品瓶 / 微孔板 / 卫星实验室节点）、右侧渐隐留白承接登录卡。
- `docs/prompts/login-background.v2.prompt.txt`：在 v1 方案基础上按实际版式收紧构图约束（左上 0–32%×0–30% 留白、主视觉 26–50%×42–76%、58% 以后渐隐为浅色）。
- `.artwork/archive/`：保存候选图与旧版登录素材（`login-lab-art.webp`、`login-background-art-v1.png`），`.artwork/` 已在 `.gitignore` 中。

### 调整

- `LoginPage` 登录场景图改用 `login-background-art-v2.webp`；`styles-login-reference.css` 的场景图由「左侧定宽 + 双向蒙版」改为全幅 `object-fit: cover` 左对齐铺满，并叠加右侧浅水青渐隐遮罩（`::after`）保证白色登录卡对比度。
- 页面兜底背景与 ≤900px 断点背景改为浅水青渐变；≤1180px 图像左对齐（`object-position: 0%`）；≤620px 仍隐藏场景图。
- 登录卡边框与投影略加深，适配更浅的背景；页脚与品牌字色保持不变。
- 版本号升为 `5.2.0`（`package.json`、`package-lock.json`、侧栏与页脚版本标记）。
- 移除 `public/` 中不再使用的 `login-lab-art.webp` 与 `login-background-art-v1.png`（归档至 `.artwork/archive/`）。

### 验证

- `npm run qa:v5`：14 组交互检查通过。
- `npm run qa:a11y`：20 个界面状态，axe-core WCAG A/AA 0 违规。
- `npm run build`：TypeScript 检查与生产构建通过。
- 登录页在 1440 / 1920 / 1280 / 1024 / 768 / 390 宽度截图检查，无横向溢出。
- `npm run qa:capture`：重新生成 19 张文档截图。

### 产物

- 版本包：`versions/v5.2.0/kmqcmp-prototype-v5.2.0.zip`
- 发布说明：`versions/v5.2.0/RELEASE_NOTES.md`
- 背景图：`public/login-background-art-v2.webp`

### 部署与演示登录（GitHub Pages）

- 新增 `.github/workflows/deploy.yml`：推送 `main` 自动构建并发布 `dist/` 到 GitHub Pages；Vite `base` 通过 `VITE_BASE` 注入，构建附带 `404.html` SPA 回退，深链可直达。
- 清掉默认账号密码：移除 `DEMO_PASSWORD`、`Account.password` 及「填入演示账号」入口；登录表单默认空白，任意账号密码 + 验证码即可登录，角色按登录页所选身份决定（`CHANGELOG`/README/QA 脚本同步更新）。
- 打包产物地址：https://chimochiu.github.io/kmqcmp-prototype/

## v5.1.0 · 2026-12-25

**定位**：参考图登录页改版 + 界面文案整理。

### 新增

- 按用户提供的登录参考图重做 `LoginPage`：青蓝渐变背景、左侧金域医学品牌与实验室灯塔场景、右侧白色登录卡。
- 新增 `public/login-lab-art.webp` 与 `src/styles-login-reference.css`，在 `src/main.tsx` 中加载参考图登录页样式。
- 登录页顶部品牌区使用用户提供的官方「金域医学 KingMed Diagnostics」透明 logo（`public/kingmed-logo.png`），替换手绘占位图形；桌面和移动端均可见。
- 登录页新增图形验证码（点击刷新、提交校验、表单错误提示会得到验证码错误信息）。
- README 的登录章节、截图与 `CHANGELOG` 更新到 v5.1.0。

### 调整

- 首页重点区主标题改为「集团质控管理平台」；登录页/侧栏/页脚的品牌副标题统一为「集团质控管理平台」。
- 界面移除 AI Coding 字样，统一使用「质控应用」等业务语言；导航和应用广场仍保留独立的「应用广场」菜单名称。
- 版本号升级为 `5.1.0`（`package.json`、`package-lock.json`、侧栏版本标记、页脚）。
- QA 登录流程改为读取并填入验证码；`qa/capture-docs.mjs`、`qa/a11y.mjs`、`qa/v5-qa.mjs` 同步调整。测试内容不变，仍覆盖角色路由、上传、审批、网关与审计闭环。

### 验证

- `npm run qa:v5`：14 组交互检查通过。
- `npm run qa:a11y`：20 个界面状态，axe-core WCAG A/AA 0 违规。
- `npm run build`：TypeScript 检查与生产构建通过。
- `npm run qa:capture`：重新生成 19 张文档截图。

### 产物

- 版本包：`versions/v5.1.0/kmqcmp-prototype-v5.1.0.zip`
- 发布说明：`versions/v5.1.0/RELEASE_NOTES.md`
- 截图：`docs/screenshots/`

## v5.0.0 · 2026-12-25

**定位**：RuoYi 式系统外壳 + 金域新色卡版本。

### 新增

- 参考 RuoYi-Vue3（v3.9.3）的布局与交互结构，重写系统外壳：深色侧栏、白色顶栏、面包屑、多标签页、可收起导航和窄屏抽屉。
- 居中系统登录页（`LoginPage` 重写）；保留普通用户 / 平台管理员的独立入口、记住账号和演示账号填入。
- `src/styles-v5.css`：系统外壳、页面规范化、新色卡和响应式覆盖。
- 多标签页支持点击切换与关闭，首页标签固定；当前路由与菜单高亮同步。

### 调整

- 色彩按新一轮金域色卡统一：`#00A693`、`#007D6C`、`#F39423`、`#1F2D2C`、`#5A6B6A`、`#F6F8F8`。
- 管理页标题收敛为紧凑的「标题 + 说明 + 操作区」；工作台、应用广场与登录页保留金域绿渐变重点区。
- 导航继续按普通用户 / 平台管理员区分，不恢复阶段化文案；原有业务路由与交互保持可用。
- QA 脚本更名为 `qa:v5` / `qa/v5-qa.mjs`；版本号升级为 `5.0.0`，重新生成本轮截图与版本包。

### 验证

- `npm run qa:v5`：14 组交互检查通过。
- `npm run qa:a11y`：20 个界面状态，axe-core WCAG A/AA 0 违规。
- `npm run build`：TypeScript 检查与生产构建通过。

### 产物

- 版本包：`versions/v5.0.0/kmqcmp-prototype-v5.0.0.zip`
- 发布说明：`versions/v5.0.0/RELEASE_NOTES.md`
- 截图：`docs/screenshots/`

## v4.0.0 · 2026-12-25

**定位**：角色化登录、普通用户工作台、应用广场与正式导航版本。

### 新增

- `/login` 双角色登录页：普通用户 / 平台管理员分开入口；会话保存在浏览器本地，退出后回到登录页。
- 普通用户工作台 `UserDashboard`：只看自己的应用使用情况、自己的数据申请与已获授权的 API。
- 应用广场 `/home`：展示已审批发布并共享的 AI Coding 应用，支持搜索、分类筛选、查看详情和启动计数。
- 顶部右侧统一身份栏：头像、姓名、所属子公司、角色、退出登录。
- 平台管理员可在「应用管理」的应用抽屉中点击「审核通过并共享」，新上传的 `APP-009` 也会进入 `/home` 应用广场。
- 正式按角色区分的导航菜单：普通用户 5 项，平台管理员 8 项。

### 调整

- 删除智能体上传、类型选择、运行方式和服务身份入口；只保留 AI Coding 应用上传。
- 上传向导改为「基础信息 → 上传应用包 → 确认登记」，记录应用包文件名。
- 移除「一期能力」「平台底座」「下一步」「建设路线」等原型阶段信息，删除建设路线页面与菜单。
- 应用状态、共享状态和门户启动数打通：只有 `shared=true` 且 `status=running` 的应用出现在应用广场。
- 页面标题、标题栏和登录页统一采用 KMQCMP 品牌。
- 版本从 `0.1.0` 升级为 `4.0.0`，QA 脚本升级为 v4 三件套（端到端、可访问性、截图）。

### 验证

- `npm run qa:v4`：14 组检查通过。
- `npm run qa:a11y`：20 个界面/状态，axe-core WCAG A/AA 0 违规。
- `npm run build`：TypeScript 检查与生产构建通过。
- 普通用户/管理员路由在 1440 / 1280 / 1024 / 768 / 390 宽度无横向溢出。

### 产物

- 版本包：`versions/v4.0.0/kmqcmp-prototype-v4.0.0.zip`
- 发布说明：`versions/v4.0.0/RELEASE_NOTES.md`
- 截图：`docs/screenshots/`
- 构建：`dist/`

### 继承

沿用前三轮已完成的建设范围：KMQCMP 品牌名、金域主色体系、32 家子公司简称主数据、应用/接口/审批/网关/审计联动、字段级授权过滤、敏感字段脱敏与演示数据重置。
