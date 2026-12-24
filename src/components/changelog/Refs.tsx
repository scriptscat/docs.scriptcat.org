import { useEffect, useRef, useState } from "react";
import type { JSX } from "react";
import { translate } from "@docusaurus/Translate";
import type { Ref } from "./types";
import styles from "./styles.module.css";

const REF_LABEL: Record<Ref["kind"], (id: string) => string> = {
  issue: (id) => translate({ id: "changelog.ref.issue", message: "问题反馈 #{id}" }, { id }),
  pull: (id) => translate({ id: "changelog.ref.pull", message: "合并请求 #{id}" }, { id }),
  commit: (id) => translate({ id: "changelog.ref.commit", message: "提交 {id}" }, { id }),
};
const MAX_REFS = 3;

export function Refs({ refs }: { refs: Ref[] }): JSX.Element {
  const [all, setAll] = useState(false);
  const list = useRef<HTMLSpanElement>(null);
  const shown = all || refs.length <= MAX_REFS ? refs.length : MAX_REFS - 1;
  const hidden = refs.length - shown;

  // 按钮展开后就消失，焦点接到第一个新出现的编号上
  useEffect(() => {
    if (all) (list.current!.children[MAX_REFS - 1] as HTMLElement).focus();
  }, [all]);

  return (
    <span ref={list} className={styles.refs} translate="no">
      {refs.map(({ kind, label, url }, i) => (
        // 一页有上千个编号，图标用 CSS 画，不在 HTML 里各放一份 SVG
        <a key={url} className={styles[kind]} href={url} target="_blank" rel="noreferrer" title={REF_LABEL[kind](label)} hidden={i >= shown}>
          {label}
        </a>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          aria-label={translate({ id: "changelog.refs.more", message: "显示其余 {count} 个链接" }, { count: hidden })}
        >
          <bdi dir="ltr">+{hidden}</bdi>
        </button>
      )}
    </span>
  );
}
