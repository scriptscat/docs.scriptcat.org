// 右侧目录在正文之外渲染，用事件通知正文「全部展开 / 收起」。
const EVENT = "changelog:expand";
// 记下已全部展开的版本：切走再切回来，条目仍是展开的，目录里的按钮要对得上。
const expanded = new Set<string>();

export const isExpanded = (version: string) => expanded.has(version);

export function expandAll(version: string, open: boolean): void {
  if (open) expanded.add(version);
  else expanded.delete(version);
  document.dispatchEvent(new CustomEvent(EVENT, { detail: { version, open } }));
}

export function onExpandAll(version: string, listener: (open: boolean) => void): () => void {
  const handle = (event: Event) => {
    const { detail } = event as CustomEvent<{ version: string; open: boolean }>;
    if (detail.version === version) listener(detail.open);
  };
  document.addEventListener(EVENT, handle);
  return () => document.removeEventListener(EVENT, handle);
}
