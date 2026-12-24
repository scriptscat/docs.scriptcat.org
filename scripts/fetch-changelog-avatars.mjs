#!/usr/bin/env node
// 下载更新日志里出现过、仓库里还没有的贡献者头像。发版写完日志后运行一次，把结果一起提交。
// 单个账号失败只提示，页面会先显示首字母；返回 404 的账号视为已注销，记为 null，
// 想重新尝试时把它从 plugins/changelog/contributors.json 里删掉。
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { AVATAR_DIR, MANIFEST, allAuthors, downloadMissing, readContributors } from "../plugins/changelog/contributors.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const known = readContributors();
const { found, failed } = await downloadMissing(allAuthors(ROOT), known);

mkdirSync(join(ROOT, AVATAR_DIR), { recursive: true });
for (const [login, image] of found) {
  known[login] = image?.name ?? null;
  if (image) writeFileSync(join(ROOT, AVATAR_DIR, image.name), image.data);
  console.log(image ? `新增 ${login}` : `${login} 已注销，只显示首字母`);
}
if (found.size) {
  const sorted = Object.fromEntries(Object.entries(known).sort(([a], [b]) => a.localeCompare(b, "en")));
  writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);
}
for (const { login, reason } of failed) console.warn(`跳过 ${login}：${reason}`);
if (!found.size && !failed.length) console.log("没有新的贡献者。");
