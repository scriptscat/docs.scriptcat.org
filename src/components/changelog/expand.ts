// 右侧目录在正文之外渲染，用事件通知正文「全部展开 / 收起」。
const EVENT = "changelog:expand";

export const expandAll = (version: string, open: boolean) =>
  document.dispatchEvent(new CustomEvent(EVENT, { detail: { version, open } }));

export function onExpandAll(version: string, listener: (open: boolean) => void): () => void {
  const handle = (event: Event) => {
    const { detail } = event as CustomEvent<{ version: string; open: boolean }>;
    if (detail.version === version) listener(detail.open);
  };
  document.addEventListener(EVENT, handle);
  return () => document.removeEventListener(EVENT, handle);
}
