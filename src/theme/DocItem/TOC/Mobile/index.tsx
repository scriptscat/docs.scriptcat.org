import type { JSX } from "react";
import Mobile from "@theme-original/DocItem/TOC/Mobile";
import type MobileType from "@theme/DocItem/TOC/Mobile";
import type { WrapperProps } from "@docusaurus/types";
import { useDoc } from "@docusaurus/plugin-content-docs/client";
import { changelogOf } from "@site/src/components/changelog/toc";

type Props = WrapperProps<typeof MobileType>;

// 更新日志在正文里有自己的吸顶小节导航，不需要折叠目录。
export default function DocItemTOCMobileWrapper(props: Props): JSX.Element | null {
  return changelogOf(useDoc().toc) ? null : <Mobile {...props} />;
}
