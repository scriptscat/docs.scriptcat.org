import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { CSSProperties, JSX, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { translate } from "@docusaurus/Translate";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { Icon } from "../Icon";
import styles from "./styles.module.css";

interface Shot {
  src: string;
  alt?: string;
  width?: string;
  height?: string;
}
type OpenLightbox = (shots: Shot[], index: number) => void;

/** 按图片尺寸算显示宽度：加载前就占好位置；只有 viewBox 的 SVG 没有自身宽度，不这样会塌成 0。 */
const sizeOf = ({ width, height }: Shot) =>
  (width && height ? { "--cl-width": `${width}px`, "--cl-ratio": Number(width) / Number(height) } : undefined) as CSSProperties | undefined;

const LightboxContext = createContext<OpenLightbox>(() => {});
/** 条目是不是排成图片卡片。 */
export const CardContext = createContext(false);

export function EntryCards({ children }: { children: ReactNode }): JSX.Element {
  return (
    <CardContext.Provider value={true}>
      <ul className={styles.cards}>{children}</ul>
    </CardContext.Provider>
  );
}

/** 一组截图，点开可以放大、前后翻看。卡片里只显示第一张，角标注明张数。 */
export function EntryShots({ children }: { children: ReactNode }): JSX.Element {
  const isCard = useContext(CardContext);
  const open = useContext(LightboxContext);
  const images = Children.toArray(children).filter(isValidElement<Shot>);
  const shots = images.map(({ props: { src, alt, width, height } }) => ({ src, alt, width, height }));
  const total = shots.length;
  return (
    <div className={styles.shots}>
      {images.map((image, i) => (
        <button
          key={i}
          type="button"
          className={styles.shot}
          style={sizeOf(shots[i])}
          hidden={isCard && i > 0}
          onClick={() => open(shots, i)}
          aria-label={[translate({ id: "changelog.shot.open", message: "查看大图" }), shots[i].alt, total > 1 && `${i + 1}/${total}`].filter(Boolean).join(" ")}
        >
          {image}
          {isCard && total > 1 && (
            <small>
              <Icon icon="lucide:images" />
              {total}
            </small>
          )}
        </button>
      ))}
    </div>
  );
}

/** 换版本（如按了后退）时关掉大图。 */
export function LightboxProvider({ release, children }: { release: number; children: ReactNode }): JSX.Element {
  const [view, setView] = useState<{ shots: Shot[]; index: number } | null>(null);
  const open = useCallback<OpenLightbox>((shots, index) => setView({ shots, index }), []);
  useEffect(() => setView(null), [release]);
  return (
    <LightboxContext.Provider value={open}>
      {children}
      {view && (
        <Lightbox
          shots={view.shots}
          index={view.index}
          onMove={(step) => setView({ ...view, index: (view.index + step + view.shots.length) % view.shots.length })}
          onClose={() => setView(null)}
        />
      )}
    </LightboxContext.Provider>
  );
}

interface LightboxProps {
  shots: Shot[];
  index: number;
  onMove: (step: 1 | -1) => void;
  onClose: () => void;
}

function Lightbox({ shots, index, onMove, onClose }: LightboxProps): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const { i18n } = useDocusaurusContext();
  const forward = i18n.localeConfigs[i18n.currentLocale].direction === "rtl" ? "ArrowLeft" : "ArrowRight";

  useEffect(() => {
    const node = dialog.current!;
    // showModal 自带焦点圈定、Esc 关闭，close 时焦点回到打开它的图片
    node.showModal();
    return () => node.close();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return; // 如 Alt+←：浏览器后退
    if (shots.length > 1 && /^Arrow(Left|Right)$/.test(event.key)) onMove(event.key === forward ? 1 : -1);
  };
  const onClick = (event: MouseEvent) => {
    if (!(event.target as Element).closest("[data-step]")) dialog.current!.close();
  };
  const shot = shots[index];
  return (
    <dialog ref={dialog} className={styles.lightbox} aria-label={translate({ id: "changelog.shot.dialog", message: "大图" })} onClose={onClose} onClick={onClick} onKeyDown={onKeyDown}>
      <img src={shot.src} alt={shot.alt ?? ""} style={sizeOf(shot)} />
      <button type="button" aria-label={translate({ id: "changelog.shot.close", message: "关闭" })}>
        <Icon icon="lucide:x" />
      </button>
      {shots.length > 1 && (
        <>
          <button type="button" data-step="" className={styles.previous} onClick={() => onMove(-1)} aria-label={translate({ id: "changelog.shot.previous", message: "上一张" })}>
            <Icon icon="lucide:chevron-left" />
          </button>
          <button type="button" data-step="" className={styles.next} onClick={() => onMove(1)} aria-label={translate({ id: "changelog.shot.next", message: "下一张" })}>
            <Icon icon="lucide:chevron-right" />
          </button>
          <span className={styles.counter} aria-live="polite">
            {index + 1} / {shots.length}
          </span>
        </>
      )}
    </dialog>
  );
}
