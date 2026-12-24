import { Children, createContext, isValidElement, useContext, useEffect, useId, useRef, useState } from "react";
import type { JSX, ReactNode } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Translate, { translate } from "@docusaurus/Translate";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
import { useHistory, useLocation } from "@docusaurus/router";
import { Icon } from "../Icon";
import { lookOf } from "./categories";
import { onExpandAll } from "./expand";
import { CHANNEL_PATH } from "./ReleaseNav";
import { SectionTabs } from "./ReleaseToc";
import { usePlural } from "./usePlural";
import { useCurrentRelease } from "./useCurrentRelease";
import type { ChangelogMeta, Ref, ReleaseMeta } from "./types";
import styles from "./styles.module.css";

const PageContext = createContext<{ meta: ChangelogMeta; current: number } | null>(null);
const ReleaseContext = createContext<ReleaseMeta | null>(null);

const BETA_DOWNLOADS = [
  { name: "Chrome", icon: "logos:chrome", href: "https://chromewebstore.google.com/detail/%E8%84%9A%E6%9C%AC%E7%8C%AB-beta/jaehimmlecjmebpekkipmpmbpfhdacom" },
  { name: "Edge", icon: "logos:microsoft-edge", href: "https://microsoftedge.microsoft.com/addons/detail/%E8%84%9A%E6%9C%AC%E7%8C%AB-beta/nimmbghgpcjmeniofmpdfkofcedcjpfi" },
  { name: "Firefox", icon: "logos:firefox", href: "https://addons.mozilla.org/firefox/addon/scriptcat-pre/" },
  { name: "Release", icon: "lucide:github", href: "https://github.com/scriptscat/scriptcat/releases" },
];

export function ChangelogPage({ meta, children }: { meta: ChangelogMeta; children: ReactNode }): JSX.Element {
  const current = useCurrentRelease(meta.releases);
  const body = useRef<HTMLDivElement>(null);
  useScrollToRelease(body, current);

  const nodes = Children.toArray(children);
  const isRelease = (node: ReactNode) => isValidElement(node) && node.type === Release;
  return (
    <PageContext.Provider value={{ meta, current }}>
      <div className={styles.page}>
        <header className={styles.head}>
          <h1 className={styles.title}>
            <Translate id="changelog.title">更新日志</Translate>
          </h1>
          <ChannelSwitch channel={meta.channel} />
        </header>
        {nodes.filter((node) => !isRelease(node))}
        {meta.channel === "beta" && <BetaNote stable={meta.stable} />}
        <div ref={body} className={styles.releases}>
          {nodes.filter(isRelease)}
        </div>
        {/* 没有脚本时按钮不能用，直接把收起的条目都显示出来 */}
        <noscript>
          <style>{`.${styles.rest}{display:block!important}.${styles.moreButton},.${styles.step}{display:none!important}`}</style>
        </noscript>
      </div>
    </PageContext.Provider>
  );
}

/** 切换版本后回到该版本开头；读者还在开头以上时不动。带小节的锚点则滚到那个小节。 */
function useScrollToRelease(body: React.RefObject<HTMLDivElement>, current: number) {
  const { hash } = useLocation();
  const previous = useRef(current);
  useEffect(() => {
    if (previous.current === current) return;
    previous.current = current;
    const section = hash.includes("--") && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (section) section.scrollIntoView();
    else if (body.current && body.current.getBoundingClientRect().top < 0) body.current.scrollIntoView();
  }, [body, current, hash]);
}

function ChannelSwitch({ channel }: { channel: ChangelogMeta["channel"] }): JSX.Element {
  const item = (id: ChangelogMeta["channel"], to: string, icon: string, label: ReactNode) => (
    <Link to={to} className={clsx(channel === id && styles.channelOn)} aria-current={channel === id ? "page" : undefined}>
      <Icon icon={icon} />
      {label}
    </Link>
  );
  return (
    <nav className={styles.channels} aria-label={translate({ id: "changelog.channel.label", message: "更新渠道" })}>
      {item("stable", CHANNEL_PATH.stable, "lucide:package-check", <Translate id="changelog.channel.stable">正式版</Translate>)}
      {item("beta", CHANNEL_PATH.beta, "lucide:flask-conical", "Beta")}
    </nav>
  );
}

function BetaNote({ stable }: { stable: string | null }): JSX.Element {
  return (
    <div className={styles.beta}>
      <p>
        {stable ? (
          <Translate
            id="changelog.beta.noteStable"
            values={{
              link: (
                <Link to={CHANNEL_PATH.stable}>
                  <Translate id="changelog.beta.stableLink" values={{ version: stable }}>
                    {"正式版 {version}"}
                  </Translate>
                </Link>
              ),
            }}
          >
            {"Beta 版会先拿到新功能，主要用于测试。目前{link} 比最新的 Beta 更新。"}
          </Translate>
        ) : (
          <Translate id="changelog.beta.note">Beta 版会先拿到新功能，主要用于测试。</Translate>
        )}
      </p>
      <div className={styles.downloads}>
        {BETA_DOWNLOADS.map(({ name, icon, href }) => (
          <a key={name} href={href} target="_blank" rel="noopener noreferrer">
            <Icon icon={icon} />
            {name}
          </a>
        ))}
      </div>
    </div>
  );
}

export function Release({ version, children }: { version: string; children: ReactNode }): JSX.Element {
  const { meta, current } = useContext(PageContext)!;
  const index = meta.releases.findIndex((r) => r.version === version);
  const release = meta.releases[index];
  const nodes = Children.toArray(children);
  const isIntro = (node: ReactNode) => isValidElement(node) && node.type === ReleaseIntro;
  useBrokenLinks().collectAnchor(version);
  return (
    <ReleaseContext.Provider value={release}>
      <article hidden={index !== current} aria-label={version} data-version={version}>
        <ReleaseHeader index={index}>{index === current && <Stepper index={index} />}</ReleaseHeader>
        {nodes.filter(isIntro)}
        {index === current && <SectionTabs release={release} />}
        {nodes.filter((node) => !isIntro(node))}
        {index === current && <Neighbours index={index} />}
      </article>
    </ReleaseContext.Provider>
  );
}

function ReleaseHeader({ index, children }: { index: number; children: ReactNode }): JSX.Element {
  const { meta } = useContext(PageContext)!;
  const release = meta.releases[index];
  const plural = usePlural();
  return (
    <header className={styles.hero}>
      <div className={styles.heroText}>
        <h2 className={styles.version}>{release.version}</h2>
        <p className={styles.facts}>
          {index === 0 && (
            <span className={styles.latest}>
              <Translate id="changelog.latest">最新</Translate>
            </span>
          )}
          {release.date && (
            <time dateTime={release.date}>
              <Icon icon="lucide:calendar-days" />
              {release.dateLabel}
            </time>
          )}
          {release.count > 0 && (
            <span>
              <Icon icon="lucide:list-checks" />
              {plural(
                release.count,
                translate({ id: "changelog.count", message: "{count} 项更新" }, { count: release.count })
              )}
            </span>
          )}
        </p>
      </div>
      {children}
    </header>
  );
}

const newerLabel = (version: string) => translate({ id: "changelog.newer.label", message: "较新版本 {version}" }, { version });
const olderLabel = (version: string) => translate({ id: "changelog.older.label", message: "较早版本 {version}" }, { version });

function Stepper({ index }: { index: number }): JSX.Element {
  const { meta } = useContext(PageContext)!;
  const history = useHistory();
  const { pathname } = useLocation();
  const step = (release: ReleaseMeta | undefined, icon: string, label: (v: string) => string) =>
    release ? (
      <Link to={`#${release.version}`} aria-label={label(release.version)} title={label(release.version)}>
        <Icon icon={icon} />
      </Link>
    ) : (
      <span aria-hidden="true">
        <Icon icon={icon} />
      </span>
    );
  const years = [...new Set(meta.releases.map((r) => r.date?.slice(0, 4) ?? null))];
  return (
    <div className={styles.step}>
      {step(meta.releases[index - 1], "lucide:chevron-left", newerLabel)}
      <select
        aria-label={translate({ id: "changelog.select", message: "选择版本" })}
        value={meta.releases[index].version}
        onChange={(event) => history.push(`${pathname}#${event.target.value}`)}
      >
        {years.map((year) => (
          <optgroup key={year ?? "earlier"} label={year ?? translate({ id: "changelog.earlier", message: "更早" })}>
            {meta.releases
              .filter((r) => (r.date?.slice(0, 4) ?? null) === year)
              .map((r) => (
                <option key={r.version}>{r.version}</option>
              ))}
          </optgroup>
        ))}
      </select>
      {step(meta.releases[index + 1], "lucide:chevron-right", olderLabel)}
    </div>
  );
}

function Neighbours({ index }: { index: number }): JSX.Element {
  const { meta } = useContext(PageContext)!;
  const card = (release: ReleaseMeta | undefined, className: string, label: ReactNode) =>
    release && (
      <Link to={`#${release.version}`} className={clsx(styles.neighbour, className)}>
        <small>{label}</small>
        <b>{release.version}</b>
        <span>{release.summary}</span>
      </Link>
    );
  return (
    <nav className={styles.neighbours} aria-label={translate({ id: "changelog.neighbours", message: "相邻版本" })}>
      {card(meta.releases[index - 1], styles.newer, <Translate id="changelog.newer">较新版本</Translate>)}
      {card(meta.releases[index + 1], styles.older, <Translate id="changelog.older">较早版本</Translate>)}
    </nav>
  );
}

export function ReleaseIntro({ children }: { children: ReactNode }): JSX.Element {
  return <div className={styles.intro}>{children}</div>;
}

export function ReleaseSection({ anchor, index, children }: { anchor: string; index: number; children: ReactNode }): JSX.Element {
  const section = useContext(ReleaseContext)!.sections[index];
  const look = lookOf(section);
  useBrokenLinks().collectAnchor(anchor);
  return (
    <section id={anchor} className={styles.section}>
      {(section.title || section.category) && (
        <h3 className={styles.sectionTitle} style={look.style}>
          <Icon icon={look.icon} />
          {look.label}
          {section.count > 0 && <small>{section.count}</small>}
        </h3>
      )}
      {children}
    </section>
  );
}

export function EntryList({ children }: { children: ReactNode }): JSX.Element {
  return <ul className={styles.entries}>{children}</ul>;
}

export function EntryCards({ children }: { children: ReactNode }): JSX.Element {
  return <ul className={styles.entries}>{children}</ul>;
}

export function Entry({ title, refs, children }: { title?: string; refs?: Ref[]; children?: ReactNode }): JSX.Element {
  return (
    <li className={styles.entry} data-entry="">
      <div className={clsx(styles.entryText, title && styles.titled)}>
        {title && <strong>{title}</strong>}
        {children}
      </div>
      {refs && <Refs refs={refs} />}
    </li>
  );
}

export const EntryBody = ({ children }: { children: ReactNode }): JSX.Element => <div className={styles.entryBody}>{children}</div>;
export const EntryExtra = ({ children }: { children: ReactNode }): JSX.Element => <div className={styles.entryExtra}>{children}</div>;
export const EntryShots = ({ children }: { children: ReactNode }): JSX.Element => <div className={styles.shots}>{children}</div>;

const REF_LABEL: Record<Ref["kind"], (id: string) => string> = {
  issue: (id) => translate({ id: "changelog.ref.issue", message: "问题反馈 #{id}" }, { id }),
  pull: (id) => translate({ id: "changelog.ref.pull", message: "合并请求 #{id}" }, { id }),
  commit: (id) => translate({ id: "changelog.ref.commit", message: "提交 {id}" }, { id }),
};
const MAX_REFS = 3;

function Refs({ refs }: { refs: Ref[] }): JSX.Element {
  const [all, setAll] = useState(false);
  const shown = all || refs.length <= MAX_REFS ? refs : refs.slice(0, MAX_REFS - 1);
  const hidden = refs.length - shown.length;
  return (
    <span className={styles.refs} translate="no">
      {shown.map(({ kind, label, url }) => (
        // 一页有上千个编号，图标用 CSS 画，不在 HTML 里各放一份 SVG
        <a key={url} className={styles[kind]} href={url} target="_blank" rel="noreferrer" title={REF_LABEL[kind](label)}>
          {label}
        </a>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          aria-label={translate({ id: "changelog.refs.more", message: "显示其余 {count} 个链接" }, { count: hidden })}
        >
          +{hidden}
        </button>
      )}
    </span>
  );
}

export function MoreEntries({ count, children }: { count: number; children: ReactNode }): JSX.Element {
  const { version } = useContext(ReleaseContext)!;
  const [open, setOpen] = useState(false);
  const rest = useRef<HTMLDivElement>(null);
  const id = useId();
  const plural = usePlural();

  useEffect(() => onExpandAll(version, setOpen), [version]);

  // hidden="until-found" 让页内查找能搜到收起的条目并自动展开。React 18 会把 hidden 当布尔值，只能直接写属性。
  useEffect(() => {
    const node = rest.current!;
    if (open) node.removeAttribute("hidden");
    else node.setAttribute("hidden", "until-found");
    const reveal = () => setOpen(true);
    node.addEventListener("beforematch", reveal);
    return () => node.removeEventListener("beforematch", reveal);
  }, [open]);

  const toggle = () => {
    if (open) rest.current!.closest("section")?.scrollIntoView({ block: "nearest" });
    setOpen(!open);
  };
  return (
    <>
      <div ref={rest} id={id} className={styles.rest} hidden>
        {children}
      </div>
      <button type="button" className={styles.moreButton} aria-expanded={open} aria-controls={id} onClick={toggle}>
        {open ? (
          <Translate id="changelog.collapse">收起</Translate>
        ) : (
          plural(count, translate({ id: "changelog.expand", message: "展开其余 {count} 项" }, { count }))
        )}
        <Icon icon="lucide:chevron-down" />
      </button>
    </>
  );
}
