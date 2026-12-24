import { useEffect, useState } from "react";

const LINE = 150; // 小节标题越过视口顶部这么多像素，就算读到了这一节

/** 随滚动返回当前所在小节的锚点。 */
export function useActiveSection(anchors: string[]): string | undefined {
  const [active, setActive] = useState(anchors[0]);
  const key = anchors.join("\n");
  useEffect(() => {
    const list = key ? key.split("\n") : [];
    let frame = 0;
    const update = () => {
      frame = 0;
      const tops = list.map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity);
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const passed = tops.filter((top) => top < (atEnd ? window.innerHeight : LINE)).length;
      setActive(list[Math.max(passed - 1, 0)]);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [key]);
  return active;
}
