import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseIntroPage, readHighlights, targetsIn } from "../highlights.mjs";
import { ROOT, compile, find, attr, metaOf, readLog, LOGS, text, toTree } from "./helpers.mjs";

const page = (markdown, name = "v1.5.md") => parseIntroPage(toTree(markdown).children, name).map((h) => [h.version, h.title, h.refs.map((r) => r.label)]);
const PIC = "![图](a.png)";

test("每个二级标题是一个亮点，默认归到 X.Y.0；去掉 emoji，标题里的编号单独取出", () => {
  assert.deepEqual(page(`开头说明\n\n## 💥 回收站[#1585](https://github.com/scriptscat/scriptcat/pull/1585)\n\n说明\n\n${PIC}\n\n## 支持 \`@unwrap\` 标签\n\n说明\n`), [
    ["1.5.0", "回收站", ["1585"]],
    ["1.5.0", "支持 @unwrap 标签", []],
  ]);
});

test("整篇都没有图片时没有亮点", () => {
  assert.deepEqual(page("## 甲\n\n说明\n\n## 乙\n\n说明\n"), []);
});

test("只有列表的汇总小节和空小节不算亮点", () => {
  assert.deepEqual(page(`## 甲\n\n${PIC}\n\n## 空\n\n## 其它改进\n\n- 一\n- 二\n`).map((h) => h[1]), ["甲"]);
});

test("注释可以把小节指定给别的版本，指定后没有图片也算亮点", () => {
  assert.deepEqual(page("## Agent\n\n{/* changelog: 1.4.0-beta.1 */}\n\n说明\n\n## 乙\n\n说明\n", "v1.4.md"), [["1.4.0-beta.1", "Agent", []]]);
});

test("列出注释里指定的版本，其他注释不算", () => {
  assert.deepEqual(targetsIn("## 甲\n\n{/* changelog: 1.4.0-beta.1 */}\n\n{/* 备注 */}\n\n正文提到 changelog: 1.0.0\n"), ["1.4.0-beta.1"]);
});

test("版本号标题只用来分组，它下面的三级标题是亮点；普通小节里的三级标题是正文", () => {
  assert.deepEqual(page(`## v0.17.0-alpha\n\n- 要点\n\n## v0.17.0-beta.4\n\n### 甲\n\n${PIC}\n\n### 乙\n\n${PIC}\n\n## 丙\n\n说明\n\n### 细节\n\n说明\n`, "v0.17.md").map((h) => h.slice(0, 2)), [["0.17.0", "甲"], ["0.17.0", "乙"], ["0.17.0", "丙"]]);
});

const titlesByVersion = (log) => {
  const tree = compile(readLog(log), join(ROOT, LOGS[log]));
  return Object.fromEntries(find(tree, "ReleaseHighlights").map((node) => [attr(node, "anchor").split("--")[0], find(node, "Highlight").map((h) => attr(h, "title"))]));
};

test("现有介绍页的内容出现在对应的版本", () => {
  const zh = titlesByVersion("zh stable");
  assert.deepEqual(Object.keys(zh), ["1.5.0", "1.3.0", "1.2.0", "0.17.0", "0.16.2", "0.16.1"]);
  assert.equal(zh["1.5.0"].length, 11);
  assert.equal(zh["1.5.0"][0], "外部接入：用 sctl 连接命令行与 AI 客户端");
  assert.ok(Object.values(zh).flat().every((title) => !title.includes("#")));
  assert.deepEqual([zh["1.2.0"].length, zh["0.17.0"].length, zh["0.16.2"].length, zh["0.16.1"].length], [5, 3, 2, 1]);
  assert.deepEqual(titlesByVersion("zh beta"), { "1.4.0-beta.1": ["Agent 智能助手"] });
  assert.deepEqual(titlesByVersion("en beta"), { "1.4.0-beta.1": ["Agent"] });
  const en = titlesByVersion("en stable");
  assert.deepEqual(Object.keys(en), ["1.5.0", "1.3.0", "1.2.0"]);
  for (const v of Object.keys(en)) assert.equal(en[v].length, zh[v].length, v);
});

test("亮点里单独成段的图片可以放大，元数据里有亮点数量", () => {
  const tree = compile(readLog("zh stable"), join(ROOT, LOGS["zh stable"]));
  const node = find(tree, "ReleaseHighlights")[0];
  assert.equal(find(node, "EntryShots").length, 5);
  assert.match(text(node.children), /控制权始终在浏览器里/);
  const { releases } = metaOf(tree);
  assert.deepEqual(releases.filter((r) => r.highlights).map((r) => [r.version, r.highlights]).slice(0, 2), [["1.5.0", 11], ["1.3.0", 4]]);
});

test("介绍页可以用站点支持的写法：标题 id、带标题的提示框、CRLF 换行", () => {
  const dir = mkdtempSync(join(tmpdir(), "cl-"));
  writeFileSync(join(dir, "v1.6.md"), `---\ntitle: v1.6\n---\n\n开头说明\n\n## 回收站 {#recycle-bin}\n\n:::tip 小提示\n\n说明\n\n:::\n\n${PIC}\n`.replaceAll("\n", "\r\n"));
  let source;
  const highlights = readHighlights(dir, (code) => toTree((source = code)).children);
  assert.deepEqual([...highlights].map(([version, list]) => [version, list.map((h) => h.title)]), [["1.6.0", ["回收站"]]]);
  assert.match(source, /^:::tip\[小提示\]$/m);
});

test("亮点里与图片同段的带链接图片不丢", () => {
  const dir = mkdtempSync(join(tmpdir(), "cl-"));
  mkdirSync(join(dir, "change"));
  writeFileSync(join(dir, "change", "v1.0.md"), "## 甲\n\n![a](a.png) [![b](b.png)](https://example.com)\n");
  const tree = compile("## 1.0.0\n\n- a\n", join(dir, "change", "index.md"));
  assert.match(JSON.stringify(find(tree, "Highlight")[0]), /b\.png/);
});

test("没有介绍页的目录返回空", () => {
  assert.equal(readHighlights("/不存在", () => null).size, 0);
});
