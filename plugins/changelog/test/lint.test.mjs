import test from "node:test";
import assert from "node:assert/strict";
import { countRendered, lint } from "../lint.mjs";
import { LOGS, readLog } from "./helpers.mjs";

const errors = (markdown) => lint(markdown, {}).errors.map((p) => p.line);
const warnings = (markdown, known = {}) => lint(markdown, known).warnings.map((p) => p.message);

test("版本标题：没有日期的老版本不算错", () => {
  assert.deepEqual(errors("## 1.5.2 (2026-11-16)\n\n- 甲\n\n## v0.1.0\n\n- 乙\n"), []);
});

test("版本标题：日期格式不对、日期不存在、版本号认不出、版本重复都算错，并给出行号", () => {
  assert.deepEqual(errors("## 1.0.0 (2026/01/02)\n\n## 1.0.1 2026-01-02\n\n## 1.0.2 (2026-02-30)\n\n## 新版本\n\n## 1.0.3\n\n## 1.0.3 (2026-01-02)\n\n## 1.0.4-2026-01-02\n"), [1, 3, 5, 7, 11, 13]);
});

test("代码块里的井号不算标题", () => {
  assert.deepEqual(errors("## 1.0.0\n\n```bash\n## 不是标题\n```\n"), []);
});

test("不认识的小节名、没有头像的账号只提示，同一项只提示一次", () => {
  const found = warnings("## 1.0.0\n\n### 🐛 Bug 修复\n\n- 甲 (by @new-guy)\n- 乙 (by @new-guy, @CodFrm)\n\n### 奇怪的小节\n\n- 丙\n", { CodFrm: "CodFrm.png" });
  assert.equal(found.length, 2);
  assert.match(found[0], /@new-guy/);
  assert.match(found[1], /奇怪的小节/);
});

test("现有四份日志没有错误", () => {
  for (const name of Object.keys(LOGS)) assert.deepEqual(lint(readLog(name), {}).errors, [], name);
});

test("从构建出的 HTML 里数每个版本的条目，属性带不带引号都行", () => {
  const html = '<article aria-label="1.1.0" data-version="1.1.0"><li class="a" data-entry=""><li data-entry class=b></article><article data-version=1.0.0-beta hidden=""><li data-entry=""><p>data-entry</p></article><footer>';
  assert.deepEqual([...countRendered(html)], [["1.1.0", 2], ["1.0.0-beta", 1]]);
});
