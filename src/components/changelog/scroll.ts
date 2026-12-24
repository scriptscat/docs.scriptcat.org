/** 把横向滚动容器里的某一项滚到中间，不影响页面本身的滚动位置。 */
export function scrollToCenter(container: HTMLElement, item: HTMLElement): void {
  const [a, b] = [container.getBoundingClientRect(), item.getBoundingClientRect()];
  container.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
}
