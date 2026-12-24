// 更新日志小节的分类。aliases 覆盖中英文日志里出现过的所有写法（去掉 emoji 后比较），
// 显示名称在 src/components/changelog/categories.tsx 里翻译。
export const CATEGORIES = {
  feature: ["主要新功能", "Major New Features", "Added", "New feature:"],
  gmapi: ["GM API 变更", "GM API Changes"],
  editor: ["编辑器", "Editor"],
  fix: ["Bug 修复", "Bug Fixes", "Fixed", "Bugs fixed:", "Fined"],
  perf: ["性能优化", "Performance Improvements", "Perf"],
  ui: ["UI 改进", "UI Improvements"],
  security: ["安全性改进", "Security Improvements"],
  i18n: ["国际化", "Internationalization", "Localization"],
  refactor: ["重构与兼容性", "Refactoring & Compatibility"],
  changed: ["Changed", "功能改进", "Feature Improvements"],
  removed: ["Removed"],
  other: ["其它", "Others", "Miscellaneous", "Misc"],
};

const BY_ALIAS = new Map(Object.entries(CATEGORIES).flatMap(([id, names]) => names.map((n) => [n.toLowerCase(), id])));

export const categoryOf = (title) => BY_ALIAS.get(title.trim().toLowerCase()) ?? null;
