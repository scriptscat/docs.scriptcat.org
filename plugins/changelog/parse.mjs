// 把更新日志的 Markdown 语法树整理成「版本 → 小节 → 条目」。只识别结构、不改写内容：
// 认不出来的东西原样保留，绝不丢弃。写作规则见 CONTRIBUTING.md。
import { categoryOf } from "./categories.mjs";

const REPO = "https://github.com/scriptscat/scriptcat";
const EMOJI = /^(?:[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]+\s*)+/u;
const VERSION = /^v?(\d+\.\d+[\w.-]*?)\s*(?:\((\d{4}-\d{2}-\d{2})\))?$/;

export const toText = (node) => node.value ?? (node.children ?? []).map(toText).join("");

export const stripEmoji = (s) => s.replace(EMOJI, "");
/** 段落里的空白和换行：取走图片后只剩这些，就不用留下空段落。 */
export const isBlank = (node) => node.type === "break" || (node.type === "text" && !node.value.trim());

const isLegacyAnchor = (node) =>
  (node.name === "a" && !node.children.length) ||
  (node.type === "paragraph" && node.children.length > 0 && node.children.every(isLegacyAnchor));

export function parseVersionHeading(title) {
  const m = title.trim().match(VERSION);
  return m && { version: m[1], date: m[2] ?? null };
}

export function parseChangelog(tree) {
  const preamble = [];
  const releases = [];
  let release;
  let section;

  for (const node of tree.children) {
    if (isLegacyAnchor(node)) continue;
    if (node.type === "heading" && node.depth === 2) {
      const title = toText(node).trim();
      release = { ...(parseVersionHeading(title) ?? { version: title, date: null }), intro: [], sections: [] };
      section = null;
      releases.push(release);
    } else if (!release) {
      preamble.push(node);
    } else if (node.type === "heading" && node.depth === 3) {
      section = newSection(release, stripEmoji(toText(node).trim()));
    } else if (node.type === "list" && !node.ordered) {
      section ??= newSection(release, null);
      const entries = node.children.map(parseEntry);
      section.entries.push(...entries);
      section.blocks.push({ type: "entries", entries });
    } else if (section) {
      section.blocks.push({ type: "node", node });
    } else {
      release.intro.push(node);
    }
  }
  return { preamble, releases };
}

function newSection(release, title) {
  const section = { title, category: title && categoryOf(title), entries: [], blocks: [] };
  release.sections.push(section);
  return section;
}

/** 介绍页的小节标题：去掉 emoji，末尾的编号单独取出。 */
export function parseHeading(node) {
  // 标题里的编号常常紧跟着文字，没有空格
  const body = node.children.map((child) => (child.type === "text" ? { ...child, value: `${child.value} ` } : child));
  trimStart(body);
  const { refs } = takeTail(body);
  return { title: body.map(toText).join("").replace(/\s+/g, " ").trim(), refs };
}

// ---- 条目 ----

export function parseEntry(item) {
  const images = [];
  const [first, ...rest] = item.children.map((child) => takeImages(child, images)).filter(Boolean);
  const isText = first?.type === "paragraph";
  const body = isText ? [...first.children] : [];
  const extra = isText || !first ? rest : [first, ...rest];

  trimStart(body);
  const { refs, authors } = takeTail(body);
  return { title: takeTitle(body), body, extra, images, refs, authors };
}

function takeImages(node, images) {
  if (node.type !== "paragraph") return node;
  const children = node.children.filter((child) => {
    if (child.type === "image") images.push(child);
    return child.type !== "image";
  });
  if (children.length === node.children.length) return node;
  return children.every(isBlank) ? null : { ...node, children };
}

function trimStart(body) {
  if (body[0]?.type === "text") body[0] = { ...body[0], value: stripEmoji(body[0].value.trimStart()) };
}

function setLastText(body, value) {
  body.pop();
  if (value) body.push({ type: "text", value });
}

const refOf = (node) => {
  if (node?.type !== "link") return null;
  const label = toText(node);
  if (/^#\d+$/.test(label)) return { kind: /\/pull\/\d+/.test(node.url) ? "pull" : "issue", label: label.slice(1), url: node.url };
  if (/^[0-9a-f]{7,40}$/.test(label)) return { kind: "commit", label: label.slice(0, 7), url: node.url };
  return null;
};

/** `(by @a, @b)`，每一位都要带 @：`(by default)` 是正文。 */
export const SIGNATURE = /\(by (@[\w-]+(?:[\s,，、]+@[\w-]+)*)\)/;

// 早期日志还有 `by @a`，以及跟在编号后面的 `(@a)`
const BY_TEXT = new RegExp(String.raw`\s*${SIGNATURE.source}\s*$|\s*\bby (@[\w-]+)\s*$|(?<=[)\]])\s*\((@[\w-]+)\)\s*$`);

/** 早期日志里带链接的作者：`by [@a](…)` 或 `([@a](…))`。 */
function takeLinkedAuthor(body) {
  const closed = body.at(-1)?.type === "text" && /^\)\s*$/.test(body.at(-1).value);
  const at = body.length - (closed ? 2 : 1);
  const login = body[at]?.type === "link" && toText(body[at]).match(/^@([\w-]+)$/)?.[1];
  const lead = body[at - 1]?.type === "text" && body[at - 1].value.match(closed ? /\s*\($/ : /\s*\bby $/);
  if (!login || !lead) return null;
  body.length = at;
  setLastText(body, body[at - 1].value.slice(0, lead.index));
  return login;
}

// 编号和作者写在条目末尾，从后往前逐个取；历史写法很杂，见 test/parse.test.mjs。
function takeTail(body) {
  const refs = [];
  const authors = [];
  for (;;) {
    const last = body.at(-1);
    if (last?.type === "text") {
      const by = last.value.match(BY_TEXT);
      if (by) {
        authors.unshift(...by.slice(1).find(Boolean).match(/[\w-]+/g));
        setLastText(body, last.value.slice(0, by.index));
        continue;
      }
      const hash = last.value.match(/\s*[([]([0-9a-f]{7,40})[)\]]\s*$/);
      if (hash) {
        refs.unshift({ kind: "commit", label: hash[1].slice(0, 7), url: `${REPO}/commit/${hash[1]}` });
        setLastText(body, last.value.slice(0, hash.index));
        continue;
      }
    }
    const linked = takeLinkedAuthor(body);
    if (linked) {
      authors.unshift(linked);
      continue;
    }
    const group = takeRefGroup(body);
    if (!group) break;
    refs.unshift(...group);
  }
  const last = body.at(-1);
  if (last?.type === "text") setLastText(body, last.value.trimEnd());
  return { refs, authors: [...new Set(authors)] };
}

// 取末尾连续的一组编号，如 `#1 (#2, #3)` 或 `[abc1234]`。连同两边的括号、逗号一起去掉，只在括号成对时才算：
// 范围「#1 ~ #9」、「（重做 #704）」这样括号里还有别的文字的，以及紧跟在文字后面的编号，都留在正文。
function takeRefGroup(body) {
  let end = body.length;
  let removed = ""; // 随编号一起去掉的文字
  if (body[end - 1]?.type === "text") {
    if (!/^[\s,，)）\]]*$/.test(body[end - 1].value)) return null;
    removed = body[--end].value;
  }
  const refs = [];
  let taken = null; // 到目前为止能完整取下的部分
  for (let ref; (ref = refOf(body[end - 1])); ) {
    refs.unshift(ref);
    end--;
    const before = body[end - 1]?.type === "text" ? body[end - 1].value : "";
    const kept = before.replace(/[\s,，(（[]+$/, "");
    const attached = before !== "" && !/[\s(（[]$/.test(before);
    if (!attached && !kept.endsWith("~") && isPaired(before.slice(kept.length) + removed)) {
      taken = { refs: [...refs], end: before ? end - 1 : end, kept };
    }
    if (!before) continue;
    if (!/^[\s,，()（）[\]]*$/.test(before)) break;
    removed = before + removed;
    end--;
  }
  if (!taken) return null;
  body.length = taken.end;
  if (taken.kept) body.push({ type: "text", value: taken.kept });
  return taken.refs;
}

const countOf = (s, chars) => [...s].filter((c) => chars.includes(c)).length;
const isPaired = (s) => countOf(s, ")）]") <= countOf(s, "(（[");

// 「短标题：说明」。标题里有标点或代码、太长、没有说明时不拆。
function takeTitle(body) {
  const first = body[0];
  if (first?.type !== "text") return null;
  const m = first.value.match(/^([^：:，。；\n]{2,16})：\s*/u) ?? first.value.match(/^(?!\p{Ll})([^：:,.;，。；\n]{2,40}): +/u);
  if (!m) return null;
  const rest = first.value.slice(m[0].length);
  if (!rest && body.length === 1) return null;
  if (rest) body[0] = { type: "text", value: rest };
  else body.shift();
  return m[1].trim();
}
