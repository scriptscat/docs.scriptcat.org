import { Children, isValidElement, useEffect, useId, useRef, useState } from "react";
import type { JSX, KeyboardEvent, ReactNode } from "react";
import clsx from "clsx";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
import { Icon } from "../Icon";
import { HIGHLIGHTS, lookOf } from "./categories";
import { Refs } from "./Refs";
import { scrollToCenter } from "./scroll";
import type { Ref } from "./types";
import styles from "./styles.module.css";

interface HighlightProps {
  title: string;
  refs?: Ref[];
  children: ReactNode;
}

const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** 只承载数据，由 ReleaseHighlights 排成选项卡。 */
export const Highlight = ({ children }: HighlightProps): JSX.Element => <>{children}</>;

/** 功能亮点：左侧选择，右侧看说明和截图。只有一个时直接显示内容。 */
export function ReleaseHighlights({ anchor, children }: { anchor: string; children: ReactNode }): JSX.Element {
  const items = Children.toArray(children).filter(isValidElement<HighlightProps>);
  const [selected, setSelected] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const look = lookOf({ key: HIGHLIGHTS, category: null, title: null });
  const single = items.length === 1;
  useBrokenLinks().collectAnchor(anchor);

  useEffect(() => {
    if (list.current) scrollToCenter(list.current, list.current.children[selected] as HTMLElement);
  }, [selected]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return; // 如 Alt+←：浏览器后退
    const target = { Home: 0, End: items.length - 1 }[event.key] ?? (event.key in STEP ? (selected + STEP[event.key] + items.length) % items.length : null);
    if (target === null) return;
    event.preventDefault();
    setSelected(target);
    (list.current!.children[target] as HTMLElement).focus();
  };

  return (
    <section id={anchor} className={styles.section}>
      <h3 className={styles.sectionTitle} style={look.style}>
        <Icon icon={look.icon} />
        {look.label}
      </h3>
      <div className={clsx(styles.highlights, single && styles.single)}>
        {!single && (
          <div ref={list} role="tablist" aria-label={look.label} aria-orientation="vertical" className={styles.tablist} onKeyDown={onKeyDown}>
            {items.map(({ props }, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                id={`${id}tab${i}`}
                aria-controls={`${id}panel${i}`}
                aria-selected={i === selected}
                tabIndex={i === selected ? 0 : -1}
                onClick={() => setSelected(i)}
              >
                {props.title}
              </button>
            ))}
          </div>
        )}
        {items.map((item, i) => (
          <div key={i} className={styles.panel} hidden={i !== selected} {...(!single && { role: "tabpanel", id: `${id}panel${i}`, "aria-labelledby": `${id}tab${i}` })}>
            <h4>
              {item.props.title}
              {item.props.refs && <Refs refs={item.props.refs} />}
            </h4>
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}
