import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listVersions } from "../versions.mjs";
import { LOGS, ROOT, compile, readLog, text } from "./helpers.mjs";

const find = (node, name, out = []) => {
  if (node.name === name) out.push(node);
  (node.children ?? []).forEach((child) => find(child, name, out));
  return out;
};
const attr = (node, name) => {
  const a = node.attributes.find((x) => x.name === name);
  return typeof a?.value === "object" && a.value ? JSON.parse(a.value.value) : a?.value;
};

// 元数据放在 toc 导出里，正文与右侧目录共用
const metaOf = (tree) => JSON.parse(tree.children.find((n) => n.type === "mdxjsEsm" && n.value.startsWith("export const toc")).value.replace(/^export const toc = |;$/g, ""))[0].changelog;

test("只处理更新日志，其他文档原样通过", () => {
  const tree = compile("# 标题\n\n## 1.0.0 (2026-01-02)\n", "/x/docs/use/use.md");
  assert.equal(tree.children[0].type, "heading");
});

for (const [name, file] of Object.entries(LOGS)) {
  test(`${name}：转换后每个版本的条目数与元数据一致，并与侧栏的统计相同`, () => {
    const tree = compile(readLog(name), join(ROOT, file));
    const [page] = find(tree, "ChangelogPage");
    const meta = metaOf(tree);
    const releases = find(page, "Release");
    assert.equal(meta.channel, name.includes("beta") ? "beta" : "stable");
    assert.equal(releases.length, meta.releases.length);
    releases.forEach((node, i) => {
      assert.equal(attr(node, "version"), meta.releases[i].version);
      assert.equal(find(node, "Entry").length, meta.releases[i].count, meta.releases[i].version);
      assert.equal(find(node, "MoreEntries").length > 0, meta.releases[i].folded, meta.releases[i].version);
    });
    assert.deepEqual(listVersions(readLog(name)).map((r) => [r.version, r.date, r.count]), meta.releases.map((r) => [r.version, r.date, r.count]));
    assert.equal(find(page, "GithubStar").length, 1);
  });
}

test("Beta 页得知最新正式版的版本号", () => {
  const dir = join(mkdtempSync(join(tmpdir(), "cl-")), "change");
  mkdirSync(dir);
  writeFileSync(join(dir, "index.md"), "## 1.5.2 (2026-11-16)\n\n- a\n");
  const tree = compile("## 1.5.0-beta.5 (2026-10-15)\n\n- a\n", join(dir, "beta-changelog.md"));
  assert.equal(metaOf(tree).stable, "1.5.2");
});

test("条目里的行内代码和链接仍是 Markdown 节点，交给站点原有流程处理", () => {
  const tree = compile("## 1.0.0 (2026-01-02)\n\n### Fixed\n\n- 修复 `GM_info`，见 [文档](/docs/use/use/)\n", "/x/docs/change/index.md");
  const [body] = find(tree, "EntryBody");
  assert.deepEqual(body.children.map((n) => n.type), ["text", "inlineCode", "text", "link"]);
  assert.equal(text(body.children), "修复 GM_info，见 文档");
});
