import type { JSX } from "react";
import clsx from "clsx";
import { useLocalizedText, useSponsorTiers } from "./data";
import { BecomeSponsor, SponsorLink, SponsorLogo, SponsorTag, Thanks } from "./shared";
import styles from "./styles.module.css";

/** 更新日志与安装完成页的首屏：金牌是卡片，银牌在同一块里排一行。 */
export function SponsorPanel({
  placement,
  className,
}: {
  placement: "changelog" | "install";
  className?: string;
}): JSX.Element | null {
  const text = useLocalizedText();
  const tiers = useSponsorTiers(placement);
  const large = tiers.find((tier) => tier.style === "large");
  const medium = tiers.find((tier) => tier.style === "medium");
  if (!large && !medium) return null;

  return (
    <aside className={clsx(styles.panel, className)}>
      <div className={styles.panelHead}>
        <Thanks />
        <SponsorTag />
        <BecomeSponsor className={styles.become} />
      </div>
      {large && (
        <div className={styles.panelCards}>
          {large.sponsors.map((sponsor) => (
            <SponsorLink key={sponsor.id} sponsor={sponsor} className={styles.panelCard}>
              <SponsorLogo sponsor={sponsor} size={36} />
              <span className={styles.cardText}>
                <b>{text(sponsor.name)}</b>
                <small>{text(sponsor.tagline)}</small>
              </span>
            </SponsorLink>
          ))}
        </div>
      )}
      {medium && (
        <div className={clsx(styles.panelRow, large && styles.divided)}>
          <span className={styles.rowLabel}>{text(medium.name)}</span>
          {medium.sponsors.map((sponsor) => (
            <SponsorLink key={sponsor.id} sponsor={sponsor} className={styles.inline}>
              <SponsorLogo sponsor={sponsor} size={20} />
              {text(sponsor.name)}
            </SponsorLink>
          ))}
        </div>
      )}
    </aside>
  );
}
