/** 把横向滚动容器里的某一项滚到中间，不影响页面本身的滚动位置。比容器还宽时对齐开头，免得开头被裁掉。 */
export function scrollToCenter(container: HTMLElement, item: HTMLElement): void {
  const [a, b] = [container.getBoundingClientRect(), item.getBoundingClientRect()];
  if (b.width <= a.width) container.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
  else if (getComputedStyle(container).direction === "rtl") container.scrollLeft += b.right - a.right;
  else container.scrollLeft += b.left - a.left;
}
