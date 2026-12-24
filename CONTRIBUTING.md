# 贡献指南 / Contributing Guide

> EN summary: file path = doc ID = published URL, no `id:`/`sidebar_position:` frontmatter, no number-prefixed filenames, `title:` is the only page-title source (no body `# H1`), images live in a sibling `<doc-name>.assets/` folder, and every `docs/**/*.md` needs a mirror in each locale docs tree unless an explicit single-source fallback is configured. Run `pnpm run check` before opening a PR — it enforces all of this. For locale-aware code conventions see [agents/i18n.md](./agents/i18n.md).

本文档记录本仓库的**文档结构**约定，帮助人类贡献者和 AI Agent 在不读遍全部历史讨论的情况下，正确地新增/修改文档。

改动 `src/` 下的 React 代码或 `docusaurus.config.js` 之前，另见 [agents/i18n.md](./agents/i18n.md)——那里记录了多语言相关的代码约定（不要写死语言名、原生 `<a>` 要补 baseUrl、文案一律走 `<Translate>` 等），每条都对应一个真实踩过的坑。

## 核心约定

| 关注点 | 唯一来源 |
|---|---|
| URL / doc ID | 文件路径本身（不使用 `id:`、不使用数字前缀） |
| 页面标题 / 侧边栏文字 / `<title>` | frontmatter `title:`（可选 `sidebar_label:` 用于侧边栏简称） |
| 侧边栏排序 | `sidebars.js`，三个 sidebar（`use`/`dev`/`change`）均为显式列表 |
| 图片 | `<文档名>.assets/` 同级目录 |
| 内部链接 | 指向 `.md` 文件的相对路径（构建时会校验） |
| URL 不变契约 | 提交的 `scripts/url-inventory.txt`，每次 PR 由 CI 校验 |

**为什么这样做**：过去 `id:`/`sidebar_position:`/数字前缀/`README.md` 四种机制同时存在，导致侧边栏文字和页面标题可能不一致（例如"VSCode 扩展开发脚本" vs 页面实际标题"使用 VSCode 开发脚本"），且文件名与 URL 无法直接对应。现在文件路径就是 URL，看文件名就知道页面在哪。

## 新增一篇文档

1. 在 `docs/<section>/` 下创建 `xxx.md`（不要加数字前缀，不要用 `README.md`——除非确实是该目录的落地页，此时用 `index.md`）。
2. frontmatter 只写 `title:`（必需）和可选的 `sidebar_label:`；不要写 `id:` 或 `sidebar_position:`。
3. 正文**不要**再写一个 `# 标题` 作为 H1——`title:` 会自动渲染为页面标题。
4. 在 `sidebars.js` 对应的数组里加一行 `"section/xxx"`（除非这是一个故意不出现在侧边栏的隐藏页面，如 `use/install_comple`）。
5. 在 `i18n/<locale>/docusaurus-plugin-content-docs/current/<section>/xxx.md` 为各非默认 locale 创建镜像，路径和文件名必须完全一致；`scripts/check-config.json` 中声明的单一来源 fallback 路径除外。
6. 图片放在规范源文档的 `<文档名>.assets/` 下。纯 UI 截图等语言无关的图片不要复制：复用中文图片时写 `@site/docs/<section>/xxx.assets/foo.png`，复用英文图片时写 `@site/i18n/en/docusaurus-plugin-content-docs/current/<section>/xxx.assets/foo.png`。只有图片中的可见内容确实完成本地化时，才在该 locale 下保留独立二进制。
7. 跑一次 `pnpm run build && pnpm run check`，确认全部检查通过。

## 更新日志

`docs/change/index.md`（正式版）和 `docs/change/beta-changelog.md`（Beta）照常写 Markdown，构建时由 `plugins/changelog/` 自动排成版本列表、小节图标、编号标签、贡献者头像和图片卡片。格式写错多半不会让构建失败，只会显示得不对，所以请按下面的规则写。

只维护中文源 `docs/change/` 和英文源 `i18n/en/.../change/`：`zh-Hant` 路由复用中文源，其他翻译 locale 复用英文源。fallback 关系以 `scripts/check-config.json` 为准，不要恢复会漂移的 locale 副本。sctl 相关文档同样只维护中文和英文两套源，回退方式与更新日志相同：`use/sctl.md`（sctl 入门）、`use/external-access.md`（外部接入）、`use/sctl-browser.md`（sctl Browser 使用说明）、`use/policy/privacy_sctl.md`（sctl Browser 商店隐私政策）和 `dev/ai.md`（用 AI 开发脚本）。中英文的条目数量、顺序、编号、作者和配图要一致。

### 版本

```markdown
## 1.6.0 (2026-12-24)

一两句话概括这个版本。它也会作为摘要显示在相邻版本的卡片上。

### 🚀 主要新功能

- ✨ 脚本回收站：删除的脚本先进入回收站，可以还原或彻底删除 [#1500](https://github.com/scriptscat/scriptcat/issues/1500) ([#1585](https://github.com/scriptscat/scriptcat/pull/1585)) (by @CodFrm)
```

- 新版本写在最前面。版本标题固定为 `## 版本号 (YYYY-MM-DD)`，页面锚点就是版本号（`/docs/change/#1.6.0`，扩展的更新通知用的就是它），不用再写 `<a name>`。
- 左侧的版本列表自动生成，不用改 `sidebars.js`。

### 小节

标题用下表的写法（emoji 可有可无），页面据此显示统一的名称、图标和颜色。其他标题会原样显示、用默认图标。完整的对照表见 `plugins/changelog/categories.mjs`。

| 中文 | 英文 |
|---|---|
| 🚀 主要新功能 | 🚀 Major New Features |
| 🧩 GM API 变更 | 🧩 GM API Changes |
| ⚡️ 性能优化 | ⚡️ Performance Improvements |
| 🧑‍💻 编辑器 | 🧑‍💻 Editor |
| 🐛 Bug 修复 | 🐛 Bug Fixes |
| ♻️ 重构与兼容性 | ♻️ Refactoring & Compatibility |
| 🎨 UI 改进 | 🎨 UI Improvements |
| 🔒 安全性改进 | 🔒 Security Improvements |
| 🌐 国际化 | 🌐 Internationalization |
| 其它 | Others |

### 条目

- 一条一行，写用户能感知的结果。重要的写在前面：条目多的小节只先显示前几条，其余收起。
- 内容较多时写成「短标题：说明」。短标题限中文 16 个字、英文 40 个字符，里面不能有逗号、句号和行内代码，否则整句照常显示。中文用全角 `：`，英文用 `: `。
- 末尾的顺序固定为：描述 → issue → `([#PR](…))` → `(by @账号)`。问题反馈链接用 `/issues/`，合并请求用 `/pull/`，图标按链接区分。
- `(by @…)` 写 GitHub 账号，不写昵称；多位写成 `(by @a, @b)`。账号汇总成版本号下面的头像。
- 出现新的贡献者时运行 `pnpm run changelog:avatars`，把 `static/img/contributors/` 和 `plugins/changelog/contributors.json` 的改动一起提交。只有这条命令会联网；没有头像时页面显示首字母。

### 配图

图片空一行、缩进两格写在条目下面，补充说明也同样缩进另起一段。每张图都要写替代文字。

```markdown
- ✨ 网络规则管理：按域名移除响应头、屏蔽或重定向请求 ([#1598](https://github.com/scriptscat/scriptcat/pull/1598)) (by @CodFrm)

  ![网络规则列表](v1.6.assets/network-rules-list.png)

  ![编辑网络规则](v1.6.assets/network-rules-edit.png)
```

同一小节里只有一条带图时，图片显示在该条下面；有两条以上时，这些条目排成卡片放在小节最前面，卡片只显示第一张，点开可以看全部。

### 功能亮点（介绍页）

有多个功能值得图文介绍的大版本，另写一篇 `change/vX.Y.md`，每个二级标题是一个亮点，自动显示在 `X.Y.0` 的更新列表之前。

- 整篇都没有图片时不显示亮点；只有列表的小节（如「其它改进」）也不算。
- 要把某个小节放到别的版本，在标题下面写 `{/* changelog: 1.4.0-beta.1 */}`。只在 Beta 提供的功能要这样指定到 Beta 版本，指定后没有图片也会显示。
- 介绍页本身仍有网址，但不在侧栏显示：把它加进 `sidebars.js` 的 `change` 列表末尾那组隐藏页面，并更新路由基线（见下一节）。

## 加载不变的 URL（改动前必须确认不受影响）

以下 URL 被扩展程序硬编码调用，**任何重构都不能改变它们**：

- `/docs/script_installation/`
- `/docs/use/install_comple/`（`install_comple` 是历史拼写，故意保留，不是笔误）
- `/uninstall/`
- `/docs/change/v0.17/`

`scripts/check-url-inventory.mjs` 会在每次 `pnpm run build` 后对比 `scripts/url-inventory.txt`；如果你的改动导致路由变化，CI 会失败并列出具体差异。**新增**路由是允许的（比如加一个 redirect），但需要在同一个 PR 里用 `node scripts/check-url-inventory.mjs --write` 更新这个文件，让 review 能看到你有意添加了什么。

## 翻译术语

完整的 20-locale 术语对照集中维护在 [agents/i18n-terminology.md](./agents/i18n-terminology.md)，不要在多个文件中复制会漂移的大型术语表。品牌名、API 名称和代码标识符保持不翻译。

英文标题结构应尽量与中文一一对应（标题层级、顺序一致），这样跨语言的锚点链接更容易对齐；注意 Docusaurus 生成的锚点是基于**渲染后的英文标题文本**，不是中文锚点的直接翻译（例如 `## Scheduled Script (\`@crontab\`)` 生成的锚点是 `#scheduled-script-crontab`，需要用构建产物核实，不要凭感觉猜。

## 本地检查命令

```bash
pnpm run build          # 构建 docusaurus.config.js 中声明的全部 locale，断链/断锚点均为 throw
pnpm run check           # 依次跑 URL / fallback 产物 / i18n 覆盖率 / frontmatter / 更新日志检查
pnpm run check:urls       # 单独跑 URL 不变契约检查
pnpm run check:fallbacks  # 单独检查 production build 中的 locale 单一来源 fallback
pnpm run check:i18n       # 单独跑所有 locale 的文档配对及 fallback 例外检查
pnpm run check:i18n-ui    # 检查非默认 code.json 键集合和术语表列结构
pnpm run check:frontmatter # 单独跑 title/id/sidebar_position/H1 规范检查
pnpm run check:changelog  # 检查版本标题写法，核对构建出的页面没有漏掉条目；不认识的小节名、缺头像只提示
pnpm run test             # 更新日志转换的单元测试
```
