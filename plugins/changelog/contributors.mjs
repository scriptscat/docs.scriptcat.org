// 贡献者头像。图片存在仓库里，读者不用连 GitHub，构建也不联网；
// 只有 `pnpm run changelog:avatars` 会下载。
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { SIGNATURE } from "./parse.mjs";

export const AVATAR_DIR = "static/img/contributors";
/** 账号 → 图片文件名；null 表示账号已注销。没有记录的账号还没下载过。 */
export const MANIFEST = new URL("./contributors.json", import.meta.url);
export const readContributors = () => JSON.parse(readFileSync(MANIFEST, "utf8"));

export const describeAuthor = (login, known) => ({
  login,
  ...(known[login] && { avatar: known[login] }),
  ...(known[login] === null && { gone: true }),
});

const CHANGE_DIRS = ["docs/change", "i18n/en/docusaurus-plugin-content-docs/current/change"];

// 与 parse.mjs 识别的写法一致：`(by @a, @b)`，以及早期的 `by @a`、跟在编号后面或单独一行的 `(@a)`，账号可以带链接
const BY = new RegExp(String.raw`${SIGNATURE.source}|\bby \[?(@[\w-]+)|(?:^|[)\]])\s*\(\[?(@[\w-]+)(?=\]|\))`, "gm");

/** 一段 Markdown 原文里署名的账号，按出现顺序，可能重复。 */
export const authorsIn = (markdown) =>
  [...markdown.matchAll(BY)].flatMap((m) => [...(m[1] ?? m[2] ?? m[3]).matchAll(/@([\w-]+)/g)].map(([, login]) => login));

/** 各份日志里出现过的所有账号。 */
export function allAuthors(root) {
  const logins = new Set();
  for (const dir of CHANGE_DIRS) {
    for (const name of readdirSync(join(root, dir)).filter((n) => n.endsWith(".md"))) {
      for (const login of authorsIn(readFileSync(join(root, dir, name), "utf8"))) logins.add(login);
    }
  }
  return [...logins].sort((a, b) => a.localeCompare(b, "en"));
}

const LOGIN = /^[a-z\d][a-z\d-]*$/i;
// 按文件头判断格式：GitHub 返回的 content-type 不一定对
const SIGNATURES = { png: /^\x89PNG/, jpeg: /^\xff\xd8\xff/, gif: /^GIF8/, webp: /^RIFF....WEBP/s };
const formatOf = (data) => Object.keys(SIGNATURES).find((format) => SIGNATURES[format].test(data.toString("latin1", 0, 12)));

async function download(login, get) {
  if (!LOGIN.test(login)) throw new Error("不是合法的 GitHub 账号名");
  const response = await get(`https://github.com/${login}.png?size=64`, { signal: AbortSignal.timeout(20_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub 返回 ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  const format = formatOf(data);
  if (!format) throw new Error("返回的不是图片");
  return { name: `${login}.${format}`, data };
}

/** @returns 找到的（login → {name, data}，已注销为 null）和失败的（下次再试） */
export async function downloadMissing(logins, known, get = fetch) {
  const missing = logins.filter((login) => !(login in known));
  const results = await Promise.allSettled(missing.map((login) => download(login, get)));
  const found = new Map();
  const failed = [];
  results.forEach(({ status, value, reason }, i) => {
    if (status === "fulfilled") found.set(missing[i], value);
    else failed.push({ login: missing[i], reason: reason.message });
  });
  return { found, failed };
}
