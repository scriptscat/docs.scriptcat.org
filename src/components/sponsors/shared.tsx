import type { JSX, ReactNode } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Translate from "@docusaurus/Translate";
import type { Sponsor } from "./data";
import styles from "./styles.module.css";

export function SponsorLink({
  sponsor,
  className,
  children,
}: {
  sponsor: Sponsor;
  className?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <a
      className={clsx(styles.link, className)}
      href={sponsor.url}
      target="_blank"
      rel="noopener noreferrer sponsored"
    >
      {children}
    </a>
  );
}

/** 名称总在旁边，图片只作装饰。 */
export function SponsorLogo({ sponsor, size }: { sponsor: Sponsor; size: number }): JSX.Element {
  const image = (src: string, tone?: "light" | "dark") => (
    <img
      className={styles.logo}
      data-tone={tone}
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ borderRadius: size / 4 }}
      loading="lazy"
      decoding="async"
    />
  );
  return sponsor.logoDark ? (
    <>
      {image(sponsor.logo, "light")}
      {image(sponsor.logoDark, "dark")}
    </>
  ) : (
    image(sponsor.logo)
  );
}

export function SponsorTag(): JSX.Element {
  return (
    <span className={styles.tag}>
      <Translate id="sponsors.tag" description="Label marking sponsored content">
        赞助
      </Translate>
    </span>
  );
}

export function Thanks(): JSX.Element {
  return (
    <Translate id="sponsors.thanks" description="Heading above the sponsors of a page">
      感谢赞助商支持脚本猫
    </Translate>
  );
}

export function BecomeSponsor({ className }: { className?: string }): JSX.Element {
  return (
    <Link className={className} to="/docs/sponsor/#become-a-sponsor">
      <Translate id="sponsors.become">成为赞助商</Translate>
    </Link>
  );
}
