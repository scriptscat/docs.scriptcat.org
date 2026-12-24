import test from "node:test";
import assert from "node:assert/strict";
import { layoutSection } from "../layout.mjs";
import { resolveAnchor, sectionAnchor } from "../anchors.mjs";
import { compareVersions, formatDate } from "../format.mjs";

const entries = (n, withImage = []) => Array.from({ length: n }, (_, i) => ({ id: i, images: withImage.includes(i) ? [{}] : [] }));
const section = (list, category = "fix") => ({ category, entries: list, blocks: [{ type: "entries", entries: list }] });
const count = (blocks) => blocks.flatMap((b) => b.entries ?? []).length;
const shape = (s, total) => {
  const { cards, shown, rest } = layoutSection(s, total);
  return [cards.length, count(shown), count(rest)];
};

test("收起：小版本每节先显示 6 条，剩余不超过 2 条时不收起", () => {
  assert.deepEqual(shape(section(entries(8)), 30), [0, 8, 0]);
  assert.deepEqual(shape(section(entries(9)), 30), [0, 6, 3]);
});

test("收起：超过 30 条的版本，新功能 6 条，其他小节 4 条", () => {
  assert.deepEqual(shape(section(entries(12), "feature"), 31), [0, 6, 6]);
  assert.deepEqual(shape(section(entries(6)), 31), [0, 6, 0]);
  assert.deepEqual(shape(section(entries(7)), 31), [0, 4, 3]);
});

test("配图：只有 1 条带图时留在原位，2 条以上排成卡片且不会被收起", () => {
  assert.deepEqual(shape(section(entries(5, [2])), 5), [0, 5, 0]);
  const s = section(entries(12, [1, 11]));
  assert.deepEqual(shape(s, 12), [2, 6, 4]);
  assert.deepEqual(layoutSection(s, 12).cards.map((e) => e.id), [1, 11]);
});

test("列表之间的其他内容保持先后顺序，收起后不丢", () => {
  const [a, b] = [entries(5), entries(5)];
  const s = { category: "other", entries: [...a, ...b], blocks: [{ type: "entries", entries: a }, { type: "node", node: "说明" }, { type: "entries", entries: b }, { type: "node", node: "结尾" }] };
  const { shown, rest } = layoutSection(s, 10);
  assert.deepEqual(shown.map((x) => x.entries?.length ?? x.node), [5, "说明", 1]);
  assert.deepEqual(rest.map((x) => x.entries?.length ?? x.node), [4, "结尾"]);
});

test("锚点：版本号、版本内小节、认不出时回到最新", () => {
  const versions = ["1.5.2", "1.5.0", "1.5.0-beta", "1.5.0-beta.5"];
  assert.equal(resolveAnchor("#1.5.0", versions), "1.5.0");
  assert.equal(resolveAnchor("#1.5.0-beta.5", versions), "1.5.0-beta.5");
  assert.equal(resolveAnchor("#v1.5.0", versions), "1.5.0");
  assert.equal(resolveAnchor(`#${sectionAnchor("1.5.0-beta", "fix")}`, versions), "1.5.0-beta");
  for (const hash of ["", "#", "#152-2026-11-16", "#9.9.9", "#%E0%A4%A"]) assert.equal(resolveAnchor(hash, versions), "1.5.2", hash);
});

test("版本比较：正式版高于同号的 Beta", () => {
  assert.ok(compareVersions("1.5.2", "1.5.0-beta.5") > 0);
  assert.ok(compareVersions("1.5.0", "1.5.0-beta.5") > 0);
  assert.ok(compareVersions("1.6.0-beta", "1.5.2") > 0);
  assert.ok(compareVersions("1.10.0", "1.9.0") > 0);
  assert.equal(compareVersions("1.5.2", "1.5.2"), 0);
});

test("日期：按语言排版，统一用公历和阿拉伯数字，不受时区影响", () => {
  const tz = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
  assert.equal(formatDate("2026-11-16", "zh-Hans"), "2026年11月16日");
  assert.equal(formatDate("2026-11-16", "en"), "November 16, 2026");
  assert.match(formatDate("2026-11-16", "fa"), /2026/);
  process.env.TZ = tz ?? "";
  assert.equal(formatDate(null, "en"), null);
});
