// 取语言标签的主子标签用于匹配：zh-Hans -> zh、ru-RU -> ru
const primarySubtag = (tag) => tag.split("-")[0].toLowerCase();
const scriptOf = (tag) => new Intl.Locale(tag).maximize().script;

/**
 * 按优先级顺序挑出站点支持的语言，都不支持时返回 undefined。
 * @param {readonly string[]} locales 站点语言
 * @param {readonly string[]} preferred 浏览器语言，优先的在前
 * @returns {string | undefined}
 */
export function pickLocale(locales, preferred) {
  for (const lang of preferred) {
    const matches = locales.filter((locale) => primarySubtag(locale) === primarySubtag(lang));
    if (matches.length > 1) {
      // 同一语言有多个版本（简体、繁体）时比较文字；浏览器给的常是地区，
      // maximize() 会补出对应的文字：zh-TW、zh-HK -> Hant，zh-CN -> Hans
      const script = scriptOf(lang);
      return matches.find((locale) => scriptOf(locale) === script) ?? matches[0];
    }
    if (matches.length === 1) return matches[0];
  }
  return undefined;
}
