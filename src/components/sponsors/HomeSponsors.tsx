import type { JSX } from "react";
import { useLocalizedText, useSponsorTiers } from "./data";
import { BecomeSponsor, SponsorLink, SponsorLogo, SponsorTag, Thanks } from "./shared";
import styles from "./home.module.css";

/** 首页首屏与「日常场景」之间的板块：金牌并排，银牌在下面一行。 */
export function HomeSponsors(): JSX.Element | null {
  const text = useLocalizedText();
  const tiers = useSponsorTiers("home");
  const large = tiers.find((tier) => tier.style === "large");
  const medium = tiers.find((tier) => tier.style === "medium");
  if (!large && !medium) return null;
  return (
    <section className={styles.section}>
      <div className={styles.head}>
        <h2>
          <Thanks />
        </h2>
        <SponsorTag />
      </div>
      {large && (
        <div className={styles.large}>
          {large.sponsors.map((sponsor) => (
            <SponsorLink key={sponsor.id} sponsor={sponsor} className={styles.largeItem}>
              <SponsorLogo sponsor={sponsor} size={64} />
              <span className={styles.text}>
                <b>{text(sponsor.name)}</b>
                <small>{text(sponsor.tagline)}</small>
              </span>
            </SponsorLink>
          ))}
        </div>
      )}
      {medium && (
        <div className={styles.medium}>
          <span className={styles.label}>{text(medium.name)}</span>
          {medium.sponsors.map((sponsor) => (
            <SponsorLink key={sponsor.id} sponsor={sponsor} className={styles.mediumItem}>
              <SponsorLogo sponsor={sponsor} size={28} />
              {text(sponsor.name)}
            </SponsorLink>
          ))}
        </div>
      )}
      <BecomeSponsor className={styles.become} />
    </section>
  );
}
