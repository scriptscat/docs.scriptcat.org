import { useEffect, useRef, useState } from "react";
import type { CSSProperties, JSX, ReactNode } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Translate, { translate } from "@docusaurus/Translate";
import { useLocation } from "@docusaurus/router";
import useBaseUrl from "@docusaurus/useBaseUrl";
import { Version } from "./Version";
import { usePlural } from "./usePlural";
import { useCurrentRelease } from "./useCurrentRelease";
import styles from "./nav.module.css";

/** 由 plugins/changelog/sidebar.mjs 在构建时生成。 */
export interface ReleaseNavData {
  channel: "stable" | "beta";
  releases: Array<{ version: string; date: string | null; count: number }>;
}

export const CHANNEL_PATH = { stable: "/docs/change/", beta: "/docs/change/beta-changelog/" };

/** 左侧的版本列表，按年份分组。横条长度代表更新条数，一眼看出哪个是大版本。 */
export default function ReleaseNav({ channel, releases, onNavigate }: ReleaseNavData & { onNavigate?: () => void }): JSX.Element | null {
  const { pathname } = useLocation();
  const paths = { stable: useBaseUrl(CHANNEL_PATH.stable), beta: useBaseUrl(CHANNEL_PATH.beta) };
  const plural = usePlural();
  const index = useCurrentRelease(releases);
  // 侧栏里两个渠道都有，只显示当前这个；从旧的版本介绍页进来时按正式版处理，此时没有「当前版本」。
  const here = pathname === paths.beta ? "beta" : "stable";
  const current = pathname === paths[channel] ? releases[index] : undefined;
  if (here !== channel) return null;

  const yearOf = (date: string | null) => date?.slice(0, 4) ?? "";
  const years = [...new Set(releases.map((r) => yearOf(r.date)))];
  const most = Math.max(...releases.map((r) => r.count));
  return (
    <li>
      <nav className={styles.nav} aria-label={translate({ id: "changelog.nav", message: "版本列表" })}>
        {years.map((year) => {
          const list = releases.filter((r) => yearOf(r.date) === year);
          return (
            <Year key={year} open={current ? list.includes(current) : year === years[0]} current={current && list.includes(current) ? current.version : undefined}>
              <summary>
                {year || <Translate id="changelog.earlier">更早</Translate>}
                <span>{plural(list.length, translate({ id: "changelog.nav.count", message: "{count} 个版本" }, { count: list.length }))}</span>
              </summary>
              {list.map((release) => (
                <Link
                  key={release.version}
                  to={`${CHANNEL_PATH[channel]}#${release.version}`}
                  className={clsx(release === current && styles.current)}
                  aria-current={release === current ? "true" : undefined}
                  title={plural(release.count, translate({ id: "changelog.count", message: "{count} 项更新" }, { count: release.count }))}
                  onClick={onNavigate}
                >
                  <b>
                    <Version>{release.version}</Version>
                  </b>
                  <i style={{ "--cl-size": `${Math.max(4, Math.round((release.count / most) * 100))}%` } as CSSProperties} />
                  <time dateTime={release.date ?? undefined}>{release.date?.slice(5)}</time>
                </Link>
              ))}
            </Year>
          );
        })}
      </nav>
    </li>
  );
}

/** 只自动展开当前版本所在的年份；读者自己点开、收起的不受影响，直到切换到别的年份。 */
function Year({ open, current, children }: { open: boolean; current: string | undefined; children: ReactNode }): JSX.Element {
  const [isOpen, setOpen] = useState(open);
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => setOpen(open), [open]);
  // 等展开之后再滚：收起时里面的版本没有位置
  useEffect(() => {
    if (current && isOpen) details.current!.querySelector("[aria-current]")!.scrollIntoView({ block: "nearest" });
  }, [current, isOpen]);
  return (
    <details ref={details} open={isOpen} onToggle={(event) => setOpen(event.currentTarget.open)}>
      {children}
    </details>
  );
}
