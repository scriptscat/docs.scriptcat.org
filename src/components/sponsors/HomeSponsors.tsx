import type { CSSProperties, JSX } from "react";
import { useLocalizedText, useSponsorTiers, type Sponsor } from "./data";
import { BecomeSponsor, SponsorLink, SponsorLogo, SponsorTag, Thanks } from "./shared";
import styles from "./home.module.css";

const columns = (count: number) => ({ "--columns": count }) as CSSProperties;

/** 首页首屏与「日常场景」之间的板块：金牌并排，细线下面是一排三个的银牌。 */
export function HomeSponsors(): JSX.Element | null {
  const text = useLocalizedText();
  const tiers = useSponsorTiers("home");
  const large = tiers.find((tier) => tier.style === "large");
  const medium = tiers.find((tier) => tier.style === "medium");
  if (!large && !medium) return null;

  const item = (sponsor: Sponsor, className: string, size: number) => {
    const tagline = text(sponsor.tagline);
    return (
      <SponsorLink key={sponsor.id} sponsor={sponsor} className={className}>
        <SponsorLogo sponsor={sponsor} size={size} />
        <span className={styles.text}>
          <b>{text(sponsor.name)}</b>
          {tagline && <small>{tagline}</small>}
        </span>
      </SponsorLink>
    );
  };

  return (
    <section className={styles.section}>
      <div className={styles.head}>
        <h2>
          <Thanks />
        </h2>
        <SponsorTag />
      </div>
      {large && (
        <div className={styles.large} style={columns(large.sponsors.length)}>
          {large.sponsors.map((sponsor) => item(sponsor, styles.largeItem, 46))}
        </div>
      )}
      {medium && (
        <>
          <div className={styles.divider}>{text(medium.name)}</div>
          {/* 四家排成两行两个，免得最后一行只剩一家 */}
          <div
            className={styles.medium}
            style={columns(medium.sponsors.length === 4 ? 2 : Math.min(3, medium.sponsors.length))}
          >
            {medium.sponsors.map((sponsor) => item(sponsor, styles.mediumItem, 30))}
          </div>
        </>
      )}
      <BecomeSponsor className={styles.become} />
    </section>
  );
}
