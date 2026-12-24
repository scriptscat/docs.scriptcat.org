import type { JSX } from "react";

/** 版本号始终从左到右：在阿拉伯语、波斯语页面里，1.5.0-beta.5 否则会被重新排序。 */
export const Version = ({ children }: { children: string }): JSX.Element => <bdi dir="ltr">{children}</bdi>;
