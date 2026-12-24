import type { CSSProperties } from "react";
import { translate } from "@docusaurus/Translate";
import type { Category, SectionMeta } from "./types";

// 颜色在正式版和 Beta 保持一致，方便辨认；避开 Beta 主题的红色。
const LOOK: Record<Category, { icon: string; color: string; label: () => string }> = {
  feature: { icon: "lucide:sparkles", color: "#1296db", label: () => translate({ id: "changelog.category.feature", message: "新功能" }) },
  gmapi: { icon: "lucide:braces", color: "#e39a2d", label: () => translate({ id: "changelog.category.gmapi", message: "GM API" }) },
  editor: { icon: "lucide:square-pen", color: "#5470e0", label: () => translate({ id: "changelog.category.editor", message: "编辑器" }) },
  fix: { icon: "lucide:bug", color: "#d6569c", label: () => translate({ id: "changelog.category.fix", message: "修复" }) },
  perf: { icon: "lucide:zap", color: "#d6ae0c", label: () => translate({ id: "changelog.category.perf", message: "性能优化" }) },
  ui: { icon: "lucide:palette", color: "#a273e6", label: () => translate({ id: "changelog.category.ui", message: "界面" }) },
  security: { icon: "lucide:shield-check", color: "#2ea56f", label: () => translate({ id: "changelog.category.security", message: "安全" }) },
  i18n: { icon: "lucide:languages", color: "#17a3a6", label: () => translate({ id: "changelog.category.i18n", message: "国际化" }) },
  refactor: { icon: "lucide:recycle", color: "#6f8f5f", label: () => translate({ id: "changelog.category.refactor", message: "重构与兼容" }) },
  changed: { icon: "lucide:refresh-cw", color: "#5b93c9", label: () => translate({ id: "changelog.category.changed", message: "变更" }) },
  removed: { icon: "lucide:trash-2", color: "#8c7468", label: () => translate({ id: "changelog.category.removed", message: "移除" }) },
  other: { icon: "lucide:ellipsis", color: "#93a0ad", label: () => translate({ id: "changelog.category.other", message: "其他" }) },
};

/** 「功能亮点」不是更新条目的分类，颜色跟随主题。 */
export const HIGHLIGHTS = "highlights";
const highlightsLook = () => ({
  icon: "lucide:sparkle",
  style: { "--cl-category": "var(--ifm-color-primary)" } as CSSProperties,
  label: translate({ id: "changelog.highlights", message: "功能亮点" }),
});

/** 小节的图标、颜色和名称；没有归类的小节用原标题和默认图标。 */
export function lookOf(section: Pick<SectionMeta, "key" | "category" | "title">) {
  if (section.key === HIGHLIGHTS) return highlightsLook();
  const look = LOOK[section.category ?? "other"];
  return {
    icon: look.icon,
    style: { "--cl-category": look.color } as CSSProperties,
    label: section.category || !section.title ? look.label() : section.title,
  };
}
