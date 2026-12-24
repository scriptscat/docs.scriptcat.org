// 一个小节里哪些条目排成图片卡片、哪些直接显示、哪些先收起。
const BIG_RELEASE = 30; // 超过这个条数的版本收得更紧
const SHOWN = 6;
const SHOWN_IN_BIG = 4;
const MIN_HIDDEN = 3; // 只剩一两条就不值得多点一次

export function layoutSection(section, releaseCount) {
  const pictured = section.entries.filter((e) => e.images.length);
  const cards = pictured.length > 1 ? pictured : [];
  const listed = section.entries.length - cards.length;

  const limit = releaseCount > BIG_RELEASE && section.category !== "feature" ? SHOWN_IN_BIG : SHOWN;
  const fold = listed - limit >= MIN_HIDDEN;

  const shown = [];
  const rest = [];
  let taken = 0;
  for (const block of section.blocks) {
    const full = () => fold && taken >= limit;
    if (block.type === "node") {
      (full() ? rest : shown).push(block);
      continue;
    }
    for (const entry of block.entries) {
      if (cards.includes(entry)) continue;
      const target = full() ? rest : shown;
      taken++;
      const last = target.at(-1);
      if (last?.source === block) last.entries.push(entry);
      else target.push({ type: "entries", entries: [entry], source: block });
    }
  }
  return { cards, shown, rest };
}
