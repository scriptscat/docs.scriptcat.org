import test from "node:test";
import assert from "node:assert/strict";
import { parseChangelog } from "../parse.mjs";
import { LOGS, readLog, text, toTree } from "./helpers.mjs";

const PR = "https://github.com/scriptscat/scriptcat/pull/";
const ISSUE = "https://github.com/scriptscat/scriptcat/issues/";
const parse = (md) => parseChangelog(toTree(md));
const entryOf = (line) => {
  const [release] = parse(`## 1.0.0 (2026-01-02)\n\n### 🐛 Bug 修复\n\n${line}\n`).releases;
  return release.sections[0].entries[0];
};

test("版本标题：版本号、日期，兼容 v 前缀、缺空格和无日期", () => {
  const { releases } = parse("## 1.5.2 (2026-11-16)\n\n## 0.10.0-alpha(2022-10-27)\n\n## v0.7.5 (2021-12-08)\n\n## v0.6.4\n");
  assert.deepEqual(
    releases.map((r) => [r.version, r.date]),
    [["1.5.2", "2026-11-16"], ["0.10.0-alpha", "2022-10-27"], ["0.7.5", "2021-12-08"], ["0.6.4", null]]
  );
});

test("首个版本之前的内容原样保留，旧锚点标签去掉", () => {
  const { preamble, releases } = parse('<Spotlight slot="docs-banner" />\n\n<a name="1.0.0"></a>\n\n## 1.0.0 (2026-01-02)\n\n总结一句。\n');
  assert.deepEqual(preamble.map((n) => n.name), ["Spotlight"]);
  assert.equal(text(releases[0].intro), "总结一句。");
});

test("小节名中英文与新旧写法归到同一类，不认识的保留原名", () => {
  const titles = ["🐛 Bug 修复", "🐛 Bug Fixes", "Fixed", "Bugs fixed:", "🚀 主要新功能", "✨ Major New Features", "🧑‍💻 编辑器", "⚡️ Performance Improvements", "🌐 Localization", "🧪 实验功能"];
  const [release] = parse(`## 1.0.0 (2026-01-02)\n\n${titles.map((t) => `### ${t}\n\n- a\n`).join("\n")}`).releases;
  assert.deepEqual(release.sections.map((s) => s.category), ["fix", "fix", "fix", "fix", "feature", "feature", "editor", "perf", "i18n", null]);
  assert.equal(release.sections.at(-1).title, "实验功能");
});

test("没有小节标题的老版本，条目仍然保留", () => {
  const [release] = parse("## v0.6.4\n\n- 修复一个问题\n- 修复另一个问题\n").releases;
  assert.equal(release.sections.length, 1);
  assert.equal(release.sections[0].title, null);
  assert.equal(release.sections[0].entries.length, 2);
});

test("条目：去掉 emoji，取出编号和作者", () => {
  const entry = entryOf(`- 🐛 修复 \`GM_info\` 报错 [#1846](${ISSUE}1846) ([#1855](${PR}1855), [#1856](${PR}1856)) (by @CodFrm, @cyfung1031)`);
  assert.equal(text(entry.body), "修复 GM_info 报错");
  assert.deepEqual(entry.refs, [
    { kind: "issue", label: "1846", url: `${ISSUE}1846` },
    { kind: "pull", label: "1855", url: `${PR}1855` },
    { kind: "pull", label: "1856", url: `${PR}1856` },
  ]);
  assert.deepEqual(entry.authors, ["CodFrm", "cyfung1031"]);
});

test("条目：多组「编号 + 作者」依次合并", () => {
  const entry = entryOf(`- 🐛 修复滚动 ([#1263](${PR}1263)) (by @a) ([#1259](${PR}1259)) (by @b)`);
  assert.equal(text(entry.body), "修复滚动");
  assert.deepEqual(entry.refs.map((r) => r.label), ["1263", "1259"]);
  assert.deepEqual(entry.authors, ["a", "b"]);
});

test("条目：提交号，带链接或纯文本", () => {
  const url = "https://github.com/scriptscat/scriptcat/commit/db0559e32462d391136d455c64fd425413723484";
  assert.deepEqual(entryOf(`- ✨ 清空选项\n  [[db0559e](${url})]`).refs, [{ kind: "commit", label: "db0559e", url }]);
  assert.deepEqual(entryOf("- 🐛 修复合约不一致 (7bbd6d18) (by @CodFrm)").refs, [
    { kind: "commit", label: "7bbd6d1", url: "https://github.com/scriptscat/scriptcat/commit/7bbd6d18" },
  ]);
});

test("条目：早期写法的作者（不带括号、不带 by、带链接）和方括号里的纯文本提交号", () => {
  const sha = "https://github.com/scriptscat/scriptcat/commit/";
  const pull = `([#411](${PR}411))`;
  const cases = {
    [`快捷输入 ${pull} by @DreamNya [[79cb27c](${sha}79cb27ca)]`]: ["快捷输入", ["411", "79cb27c"], ["DreamNya"]],
    [`顶级 await by @DreamNya [#258](${PR}258) [[3a37af2](${sha}3a37af2d)]`]: ["顶级 await", ["258", "3a37af2"], ["DreamNya"]],
    [`宽度问题 ${pull} [[3eb84b5](${sha}3eb84b51)] by [@duo](https://github.com/duo)`]: ["宽度问题", ["411", "3eb84b5"], ["duo"]],
    [`支持 i18n ${pull} ([@LiWeny16](https://github.com/LiWeny16))`]: ["支持 i18n", ["411"], ["LiWeny16"]],
    [`默认不带上\n  origin([\`70399b3\`](${sha}70399b3b))\n  (@CodFrm)`]: ["默认不带上\norigin", ["70399b3"], ["CodFrm"]],
    [`只取一次 ${pull} [3a8a464]`]: ["只取一次", ["411", "3a8a464"], []],
  };
  for (const [line, [body, refs, authors]] of Object.entries(cases)) {
    const entry = entryOf(`- ✨ ${line}`);
    assert.deepEqual([text(entry.body), entry.refs.map((r) => r.label), entry.authors], [body, refs, authors], line);
  }
});

test("条目：括号里的 @ 标签不是作者", () => {
  const entry = entryOf("- ✨ 支持新的元数据 (@connect)");
  assert.equal(text(entry.body), "支持新的元数据 (@connect)");
  assert.deepEqual(entry.authors, []);
});

test("条目：(by …) 里不是 @账号 时是正文，不是作者", () => {
  for (const line of ["Tab bar is hidden (by default)", "由服务端控制 (by design, 见 @connect)"]) {
    const entry = entryOf(`- ✨ ${line}`);
    assert.equal(text(entry.body), line);
    assert.deepEqual(entry.authors, []);
  }
  assert.deepEqual(entryOf("- ✨ 甲 (by @a、@b @c)").authors, ["a", "b", "c"]);
});

test("条目：括号里还有别的文字时，编号留在原处，不拆散括号", () => {
  const entry = entryOf(`- 🐛 兼容性（重做 [#704](${PR}704)） ([#925](${PR}925)) (by @a)`);
  assert.equal(text(entry.body), "兼容性（重做 #704）");
  assert.deepEqual(entry.refs.map((r) => r.label), ["925"]);
});

test("条目：编号范围不是两个编号，原样留在正文", () => {
  const entry = entryOf(`- 🐛 加固同步 ([#1374](${PR}1374) ~ [#1395](${PR}1395)) (by @a)`);
  assert.equal(text(entry.body), "加固同步 (#1374 ~ #1395)");
  assert.deepEqual(entry.refs, []);
  assert.deepEqual(entry.authors, ["a"]);
});

test("条目：正文中间的链接不会被当成编号", () => {
  const entry = entryOf(`- ✨ 通过 [sctl](https://github.com/scriptscat/sctl) 接入，见 [#12](${ISSUE}12) 的说明`);
  assert.deepEqual(entry.refs, []);
  assert.equal(text(entry.body), "通过 sctl 接入，见 #12 的说明");
});

test("短标题：中文全角冒号、英文冒号加空格", () => {
  const zh = entryOf("- ✨ 脚本回收站：删除的脚本先进入回收站");
  assert.equal(zh.title, "脚本回收站");
  assert.equal(text(zh.body), "删除的脚本先进入回收站");
  const en = entryOf("- ✨ Script recycle bin: deleted scripts go to the bin first");
  assert.equal(en.title, "Script recycle bin");
  assert.equal(text(en.body), "deleted scripts go to the bin first");
});

test("短标题：过长、含标点、含代码或没有说明时整句照常显示", () => {
  for (const line of [
    "这是一个明显超过十六个字所以不能当作标题的句子：说明",
    "修复同步，以及其他问题：说明",
    "修复 `@run-at`：说明",
    "只有标题：",
    "Fixed, among others: something",
    "feat: something",
    "This sentence is definitely longer than forty characters: detail",
  ]) {
    assert.equal(entryOf(`- 🐛 ${line}`).title, null, line);
  }
});

test("条目：图片与补充段落从正文里分出来", () => {
  const entry = entryOf(`- ✨ 外部接入：统一接入 ([#1573](${PR}1573)) (by @a)\n\n  补充说明。\n\n  ![架构](v1.5.assets/a.svg)\n\n  ![列表](v1.5.assets/b.png)`);
  assert.equal(entry.title, "外部接入");
  assert.equal(text(entry.body), "统一接入");
  assert.equal(text(entry.extra), "补充说明。");
  assert.deepEqual(entry.images.map((n) => [n.alt, n.url]), [["架构", "v1.5.assets/a.svg"], ["列表", "v1.5.assets/b.png"]]);
  assert.deepEqual(entry.refs.map((r) => r.label), ["1573"]);
});

test("条目：紧跟在下一行的图片、嵌套列表也能识别", () => {
  const entry = entryOf("- ✨ 新界面 (by @a)\n  ![桌面](a.png)\n  - 子项一\n  - 子项二");
  assert.equal(text(entry.body), "新界面");
  assert.deepEqual(entry.authors, ["a"]);
  assert.equal(entry.images.length, 1);
  assert.equal(entry.extra[0].type, "list");
});

test("与图片同段的带链接图片不丢", () => {
  const entry = entryOf("- ✨ 甲\n\n  ![a](a.png) [![b](b.png)](https://example.com)");
  assert.equal(entry.images.length, 1);
  assert.deepEqual(entry.extra[0].children.filter((n) => n.type === "link").map((n) => n.children[0].alt), ["b"]);
});

test("包着图片的 <a> 不是旧锚点，编号列表不拆成条目，都原样保留", () => {
  const [release] = parse('## 1.0.0 (2026-01-02)\n\n<a href="https://example.com"><img src="a.png" /></a>\n\n### Added\n\n1. 一\n2. 二\n').releases;
  assert.equal(release.intro.length, 1);
  assert.deepEqual(release.sections[0].blocks.map((b) => [b.type, b.node?.ordered]), [["node", true]]);
});

test("小节里列表以外的内容按原位置保留", () => {
  const [release] = parse("## 1.0.0 (2026-01-02)\n\n### Added\n\n说明段落\n\n- 一\n\n```js\ncode\n```\n").releases;
  assert.deepEqual(release.sections[0].blocks.map((b) => b.type), ["node", "entries", "node"]);
});

// 与真实日志对照：逐字比较，保证重新排版没有丢字
const letters = (s) => s.replace(/[^\p{L}\p{N}]/gu, "");
const BY = /\(by ([^()]+)\)|\bby (@[\w-]+)|(?<=[)\]]\s*)\((@[\w-]+)\)/g;
// 提交号统一显示 7 位，比较时原文也截短
const nodeText = (n) => {
  if (n.type === "image") return n.alt;
  const value = n.value ?? (n.children ?? []).map(nodeText).join("");
  return n.type === "link" && /\/commit\//.test(n.url) ? value.slice(0, 7) : value;
};
const sorted = (s) => [...s].sort().join("");

for (const name of Object.keys(LOGS)) {
  test(`真实日志 ${name}：每一条都在，且一字不少`, () => {
    const md = readLog(name);
    const tree = toTree(md);
    const source = [];
    let started = false;
    for (const node of tree.children) {
      if (node.type === "heading" && node.depth === 2) started = true;
      if (started && node.type === "list") source.push(...node.children);
    }
    const expected = source.map(nodeText);
    const { releases } = parseChangelog(tree);
    const entries = releases.flatMap((r) => r.sections.flatMap((s) => s.entries));

    assert.equal(releases.length, (md.match(/^## /gm) ?? []).length);
    assert.equal(new Set(releases.map((r) => r.version)).size, releases.length);
    assert.equal(entries.length, expected.length);
    entries.forEach((e, i) => {
      const rendered = [e.title ?? "", ...[e.body, e.extra, e.images].flat().map(nodeText), ...e.refs.map((r) => r.label)].join("");
      const original = expected[i].replace(BY, "").replace(/\(([0-9a-f]{7})[0-9a-f]+\)/g, "$1");
      const authors = [...expected[i].matchAll(BY)].flatMap((m) => (m[1] ?? m[2] ?? m[3]).split(/[,，]/).map((n) => n.trim().replace("@", "")));
      assert.equal(sorted(letters(rendered)), sorted(letters(original)), `第 ${i + 1} 条：${expected[i].slice(0, 80)}`);
      assert.deepEqual(e.authors, [...new Set(authors)], `第 ${i + 1} 条作者：${expected[i].slice(0, 80)}`);
      assert.doesNotMatch(text(e.body), /\bby @|\(by |\n\(@/, `作者未识别：${expected[i].slice(0, 80)}`);
    });
  });
}
