// 把更新日志从平铺的 Markdown 改排成 src/components/changelog 里的组件。
// 必须放在 beforeDefaultRemarkPlugins：这样图片、站内链接仍由 Docusaurus 自己的插件处理，
// 失效链接检查也照常生效。
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { sectionAnchor } from "./anchors.mjs";
import { describeAuthor, readContributors } from "./contributors.mjs";
import { compareVersions, formatDate } from "./format.mjs";
import { readHighlights } from "./highlights.mjs";
import { layoutSection } from "./layout.mjs";
import { isBlank, parseChangelog, toText } from "./parse.mjs";
import { listVersions } from "./versions.mjs";

const CHANNELS = { "index.md": "stable", "beta-changelog.md": "beta" };
const COMPONENTS = ["ChangelogPage", "Release", "ReleaseIntro", "ReleaseHighlights", "Highlight", "ReleaseSection", "EntryList", "EntryCards", "MoreEntries", "Entry", "EntryBody", "EntryExtra", "EntryShots"];
const SUMMARY_LENGTH = 80;

export const channelOf = (path) => (basename(dirname(path ?? "")) === "change" ? CHANNELS[basename(path)] : undefined);

export function changelogRemark({ locale }) {
  const parse = (code) => this.parse(code).children;

  return (tree, file) => {
    const channel = channelOf(file.path);
    if (!channel) return;

    const { preamble, releases } = parseChangelog(tree);
    const highlights = readHighlights(dirname(file.path), parse);
    for (const release of releases) release.highlights = highlights.get(release.version) ?? [];
    const contributors = readContributors();
    const meta = {
      channel,
      stable: channel === "beta" ? newerStable(file.path, releases) : null,
      releases: releases.map((release) => describe(release, locale, contributors)),
    };
    const page = element("ChangelogPage", [
      ...preamble.filter((node) => node.type !== "mdxjsEsm"),
      ...releases.map((release, i) => renderRelease(release, meta.releases[i], parse)),
    ]);
    // 右侧目录在正文之外渲染，只能从 toc 取数据，所以元数据放在那里，正文引用同一份。
    page.attributes = parse("<A meta={toc[0].changelog} />")[0].attributes;

    tree.children = [
      ...preamble.filter((node) => node.type === "mdxjsEsm"),
      ...parse(`import { ${COMPONENTS.join(", ")} } from "@site/src/components/changelog";`),
      ...parse(`export const toc = ${JSON.stringify([{ value: "", id: "", level: 2, changelog: meta }])};`),
      page,
    ];
  };
}

function newerStable(path, releases) {
  const file = join(dirname(path), "index.md");
  if (!existsSync(file) || !releases.length) return null;
  const [latest] = listVersions(readFileSync(file, "utf8"));
  return latest && compareVersions(latest.version, releases[0].version) > 0 ? latest.version : null;
}

const countEntries = (release) => release.sections.reduce((sum, section) => sum + section.entries.length, 0);

function describe(release, locale, contributors) {
  const seen = new Map();
  const sections = release.sections.map((section) => {
    const base = section.category ?? "section";
    const nth = (seen.get(base) ?? 0) + 1;
    seen.set(base, nth);
    return { key: nth > 1 ? `${base}-${nth}` : base, category: section.category, title: section.title, count: section.entries.length };
  });
  const count = countEntries(release);
  return {
    version: release.version,
    date: release.date,
    dateLabel: formatDate(release.date, locale),
    count,
    summary: summarize(release),
    authors: [...new Set(release.sections.flatMap((s) => s.entries.flatMap((e) => e.authors)))].map((login) => describeAuthor(login, contributors)),
    highlights: release.highlights.length,
    sections,
    folded: release.sections.some((section) => layoutSection(section, count).rest.length > 0),
  };
}

function summarize(release) {
  const first = release.sections.flatMap((s) => s.entries)[0];
  const source = release.intro.length ? toText(release.intro[0]) : first ? [first.title, first.body.map(toText).join("")].filter(Boolean).join("：") : "";
  const line = [...source.replace(/\s+/g, " ").trim()]; // 按字符截断，不切断 emoji
  return line.length > SUMMARY_LENGTH ? `${line.slice(0, SUMMARY_LENGTH).join("")}…` : line.join("");
}

const element = (name, children, attributes = {}, parse) => ({
  type: "mdxJsxFlowElement",
  name,
  attributes: Object.keys(attributes).length
    ? parse(`<A ${Object.entries(attributes).map(([key, value]) => `${key}={${JSON.stringify(value)}}`).join(" ")} />`)[0].attributes
    : [],
  children,
});

function renderRelease(release, info, parse) {
  const el = (name, children, attributes) => element(name, children, attributes, parse);

  const shots = (images) => el("EntryShots", images);
  const heading = ({ title, refs }) => ({ ...(title && { title }), ...(refs.length && { refs }) });

  const parts = (e) => [...(e.body.length ? [el("EntryBody", e.body)] : []), ...(e.extra.length ? [el("EntryExtra", e.extra)] : [])];
  const entry = (e) => el("Entry", [...parts(e), ...(e.images.length ? [shots(e.images)] : [])], heading(e));
  const card = (e) => el("Entry", [shots(e.images), ...parts(e)], heading(e));
  const blocks = (list) => list.map((block) => (block.type === "node" ? block.node : el("EntryList", block.entries.map(entry))));

  const sections = release.sections.map((section, i) => {
    const { cards, shown, rest } = layoutSection(section, info.count);
    const hidden = rest.reduce((sum, block) => sum + (block.entries?.length ?? 0), 0);
    return el(
      "ReleaseSection",
      [
        ...(cards.length ? [el("EntryCards", cards.map(card))] : []),
        ...blocks(shown),
        ...(rest.length ? [el("MoreEntries", blocks(rest), { count: hidden })] : []),
      ],
      { anchor: sectionAnchor(release.version, info.sections[i].key), index: i }
    );
  });
  const highlights = release.highlights.map((h) => el("Highlight", h.nodes.map((node) => showable(node, shots)), heading(h)));
  return el(
    "Release",
    [
      ...(release.intro.length ? [el("ReleaseIntro", release.intro)] : []),
      ...(highlights.length ? [el("ReleaseHighlights", highlights, { anchor: sectionAnchor(release.version, "highlights") })] : []),
      ...sections,
    ],
    { version: release.version }
  );
}

/** 单独成段的图片可以点开放大；小标题降级，排在亮点标题之下。 */
function showable(node, shots) {
  if (node.type === "heading") return { ...node, depth: Math.min(node.depth + 2, 6) };
  if (node.type !== "paragraph") return node;
  const images = node.children.filter((child) => child.type === "image");
  return images.length && node.children.every((child) => child.type === "image" || isBlank(child)) ? shots(images) : node;
}
