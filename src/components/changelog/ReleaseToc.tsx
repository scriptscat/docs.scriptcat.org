import { useEffect, useRef, useState } from "react";
import type { JSX } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Translate, { translate } from "@docusaurus/Translate";
import { sectionAnchor } from "@site/plugins/changelog/anchors.mjs";
import { Icon } from "../Icon";
import { HIGHLIGHTS, lookOf } from "./categories";
import { expandAll, isExpanded } from "./expand";
import { Version } from "./Version";
import { scrollToCenter } from "./scroll";
import { useActiveSection } from "./useActiveSection";
import { useCurrentRelease } from "./useCurrentRelease";
import type { ChangelogMeta, ReleaseMeta, SectionMeta } from "./types";
import styles from "./nav.module.css";

const namedSections = (release: ReleaseMeta): SectionMeta[] => [
  ...(release.highlights ? [{ key: HIGHLIGHTS, category: null, title: null, count: release.highlights }] : []),
  ...release.sections.filter((s) => s.title || s.category),
];

function SectionLinks({ release, active }: { release: ReleaseMeta; active: string | undefined }): JSX.Element {
  return (
    <>
      {namedSections(release).map((section) => {
        const anchor = sectionAnchor(release.version, section.key);
        const look = lookOf(section);
        return (
          <Link
            key={anchor}
            to={`#${anchor}`}
            className={clsx(anchor === active && styles.current)}
            aria-current={anchor === active ? "true" : undefined}
            style={look.style}
          >
            <Icon icon={look.icon} />
            <span>{look.label}</span>
            <small>{section.count}</small>
          </Link>
        );
      })}
    </>
  );
}

const anchorsOf = (release: ReleaseMeta) => namedSections(release).map((s) => sectionAnchor(release.version, s.key));

/** 右侧：当前版本的内容目录。 */
export function ReleaseToc({ meta }: { meta: ChangelogMeta }): JSX.Element {
  const release = meta.releases[useCurrentRelease(meta.releases)];
  const active = useActiveSection(anchorsOf(release));
  return (
    <nav className={clsx(styles.toc, "thin-scrollbar")} aria-label={translate({ id: "changelog.toc", message: "本版本内容" })}>
      <p>
        <Translate id="changelog.toc.title" values={{ version: <Version>{release.version}</Version> }}>
          {"{version} 的内容"}
        </Translate>
      </p>
      <SectionLinks release={release} active={active} />
      <ExpandAll key={release.version} release={release} />
    </nav>
  );
}

function ExpandAll({ release }: { release: ReleaseMeta }): JSX.Element | null {
  const [open, setOpen] = useState(() => isExpanded(release.version));
  if (!release.folded) return null;
  const toggle = () => {
    expandAll(release.version, !open);
    setOpen(!open);
  };
  return (
    <button type="button" aria-expanded={open} onClick={toggle}>
      <Icon icon="lucide:chevrons-up-down" />
      {open ? <Translate id="changelog.collapseAll">收起条目</Translate> : <Translate id="changelog.expandAll">展开全部条目</Translate>}
    </button>
  );
}

/** 窄屏：吸顶的横向小节导航，当前小节自动滚到可见处。 */
export function SectionTabs({ release }: { release: ReleaseMeta }): JSX.Element | null {
  const active = useActiveSection(anchorsOf(release));
  const bar = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const node = bar.current;
    const link = node?.querySelector<HTMLElement>("[aria-current]");
    if (!node || !link) return;
    scrollToCenter(node, link);
  }, [active]);

  useEffect(() => {
    const node = bar.current;
    if (!node) return;
    const update = () => setMore(node.scrollWidth - node.clientWidth - Math.abs(node.scrollLeft) > 4);
    update();
    node.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      node.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [release]);

  if (namedSections(release).length < 2) return null;
  return (
    <nav ref={bar} className={clsx(styles.tabs, more && styles.tabsMore)} aria-label={translate({ id: "changelog.toc", message: "本版本内容" })}>
      <SectionLinks release={release} active={active} />
    </nav>
  );
}
