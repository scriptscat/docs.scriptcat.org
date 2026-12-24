/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */

// @ts-check

// 必须用 import / export 写法：Docusaurus 只对 ESM 写法的文件每种语言重新求值，
// module.exports 写法会被 Node 缓存，后面的语言都会拿到第一种语言的版本列表。
import { changelogSidebarItems } from "./plugins/changelog/sidebar.mjs";
import { defaultLocale } from "./scripts/check-config.json";

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  use: [
    "use/use",
    "use/script_installation",
    "use/sync",
    "use/QA",
    {
      type: "category",
      label: "从其它管理器迁移",
      items: [
        "use/from-other/migrate-from-tampermonkey",
        "use/from-other/migrate-from-violentmonkey",
      ],
    },
    "use/open-dev",
    {
      type: "category",
      label: "命令行与 AI 接入",
      link: { type: "doc", id: "use/sctl" },
      items: ["use/external-access", "use/sctl-browser"],
    },
    {
      type: "category",
      label: "服务协议",
      items: [
        "use/policy/disclaimer",
        "use/policy/privacy",
        "use/policy/privacy_website",
        "use/policy/privacy_sctl",
      ],
    },
    // use/install_comple and script_installation (top-level) are hidden
    // extension-flow pages, intentionally not listed in any sidebar.
  ],
  dev: [
    "dev/index",
    "dev/ai",
    "use/vscode",
    "dev/background",
    "dev/cloudcat",
    "dev/subscribe",
    "dev/config",
    "dev/api",
    "dev/cat-api",
    {
      type: "category",
      label: "Agent 智能助手",
      link: { type: "doc", id: "dev/agent/index" },
      items: [
        "dev/agent/agent-conversation",
        "dev/agent/agent-dom",
        "dev/agent/agent-skill-install",
        "dev/agent/agent-skill",
        "dev/agent/agent-task",
        "dev/agent/agent-model",
        "dev/agent/agent-opfs",
        "dev/agent/agent-mcp",
        "dev/agent/agent-skill-dev",
        "dev/agent/agent-builtin-tools",
      ],
    },
    "dev/meta",
  ],
  // 页面条目只用来归属侧栏（导航高亮、面包屑），不显示；实际显示的是版本列表。
  // 各版本介绍页的内容已并入更新日志，网址保留：扩展里写死了 /docs/change/v0.17/。
  change: [
    ...changelogSidebarItems(process.env.DOCUSAURUS_CURRENT_LOCALE ?? defaultLocale),
    ...["index", "beta-changelog", "v1.5", "v1.4", "v1.3", "v1.2", "v1.1", "v0.17", "v0.16"].map((name) => ({
      type: /** @type {const} */ ("doc"),
      id: `change/${name}`,
      className: "hidden",
    })),
  ],
};

export default sidebars;
