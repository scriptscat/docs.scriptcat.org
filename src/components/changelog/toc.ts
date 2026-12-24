import type { ChangelogMeta } from "./types";

/** 更新日志页的数据搭在 toc 导出上（见 plugins/changelog/remark.mjs）；其他文档返回 undefined。 */
export const changelogOf = (toc: readonly unknown[]): ChangelogMeta | undefined =>
  (toc[0] as { changelog?: ChangelogMeta } | undefined)?.changelog;
