const parts = (version) => {
  const [numbers, pre] = version.split(/-(.*)/s);
  return { numbers: numbers.split(".").map(Number), pre };
};

export function compareVersions(a, b) {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.numbers.length, y.numbers.length); i++) {
    const diff = (x.numbers[i] ?? 0) - (y.numbers[i] ?? 0);
    if (diff) return diff;
  }
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return x.pre.localeCompare(y.pre, "en", { numeric: true });
}

// 在构建时算好，避免 Node 与浏览器的排版差异导致水合不一致。
// 历法和数字固定下来，好与左侧列表里的 MM-DD 对得上。
export function formatDate(date, locale) {
  if (!date) return null;
  return new Intl.DateTimeFormat(`${locale}-u-ca-gregory-nu-latn`, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}
