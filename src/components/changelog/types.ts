export type Category =
  | "feature" | "gmapi" | "editor" | "fix" | "perf" | "ui"
  | "security" | "i18n" | "refactor" | "changed" | "removed" | "other";

export interface SectionMeta {
  key: string;
  category: Category | null;
  title: string | null;
  count: number;
}

export interface Author {
  login: string;
  /** static/img/contributors 里的文件名；没有时显示首字母。 */
  avatar?: string;
  /** 账号已注销，不加链接。 */
  gone?: true;
}

export interface ReleaseMeta {
  version: string;
  date: string | null;
  dateLabel: string | null;
  count: number;
  /** 功能亮点的数量，没有时为 0。 */
  highlights: number;
  summary: string;
  authors: Author[];
  sections: SectionMeta[];
  /** 有没有收起的条目，决定要不要显示「展开全部」。 */
  folded: boolean;
}

/** 由 plugins/changelog/remark.mjs 在构建时生成。 */
export interface ChangelogMeta {
  channel: "stable" | "beta";
  /** 仅 Beta 页：最新正式版比最新 Beta 更新时，它的版本号。 */
  stable: string | null;
  releases: ReleaseMeta[];
}

export interface Ref {
  kind: "issue" | "pull" | "commit";
  label: string;
  url: string;
}
