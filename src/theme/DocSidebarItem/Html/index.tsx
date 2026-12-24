import type { JSX } from "react";
import Html from "@theme-original/DocSidebarItem/Html";
import type HtmlType from "@theme/DocSidebarItem/Html";
import type { WrapperProps } from "@docusaurus/types";
import ReleaseNav, { type ReleaseNavData } from "@site/src/components/changelog/ReleaseNav";

type Props = WrapperProps<typeof HtmlType>;

// 更新日志的侧栏不是文档列表，而是版本列表：sidebars.js 里用 html 条目占位，数据放在 customProps。
export default function DocSidebarItemHtmlWrapper(props: Props): JSX.Element | null {
  const data = props.item.customProps?.changelog as ReleaseNavData | undefined;
  // 手机抽屉只在点了「链接」类条目后才收起，这里照链接上报
  if (data) return <ReleaseNav {...data} onNavigate={() => props.onItemClick?.({ type: "link", label: "", href: "" })} />;
  return <Html {...props} />;
}
