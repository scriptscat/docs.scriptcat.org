// 版本用版本号作锚点（扩展的更新通知就是这样链接的），版本内的小节再加 `--小节`。
const SEPARATOR = "--";

/** @param {string} version @param {string} key */
export const sectionAnchor = (version, key) => `${version}${SEPARATOR}${key}`;

/**
 * 锚点对应哪个版本；认不出来时是最新版本。
 * @param {string} hash
 * @param {string[]} versions 从新到旧
 * @returns {string}
 */
export function resolveAnchor(hash, versions) {
  let anchor = "";
  try {
    anchor = decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    // 残缺的百分号编码，当作没有锚点
  }
  const version = anchor.split(SEPARATOR)[0].replace(/^v(?=\d)/, "");
  return versions.includes(version) ? version : versions[0];
}
