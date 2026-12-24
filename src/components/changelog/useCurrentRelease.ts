import { useLocation } from "@docusaurus/router";
import useIsBrowser from "@docusaurus/useIsBrowser";
import { resolveAnchor } from "@site/plugins/changelog/anchors.mjs";
import type { ChangelogMeta } from "./types";

/**
 * 当前显示第几个版本，由地址里的锚点决定。
 * 静态 HTML 不知道锚点，一律是最新版本，水合之后再切换。
 */
export function useCurrentRelease(meta: ChangelogMeta): number {
  const { hash } = useLocation();
  const isBrowser = useIsBrowser();
  if (!isBrowser) return 0;
  const versions = meta.releases.map((r) => r.version);
  return versions.indexOf(resolveAnchor(hash, versions));
}
