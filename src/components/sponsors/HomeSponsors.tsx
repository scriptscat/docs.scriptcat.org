import type { JSX } from "react";
import { useLocalizedText, useSponsorTiers } from "./data";
import { BecomeSponsor, SponsorLink, SponsorLogo, Thanks } from "./shared";
import styles from "./home.module.css";

/** 首页首屏下方的一行，只有金牌。 */
export function HomeSponsors(): JSX.Element | null {
  const text = useLocalizedText();
  const large = useSponsorTiers("home").find((tier) => tier.style === "large");
  if (!large) return null;
  return (
    <aside className={styles.row}>
      <span className={styles.label}>
        <Thanks />
      </span>
      {large.sponsors.map((sponsor) => (
        <SponsorLink key={sponsor.id} sponsor={sponsor} className={styles.sponsor}>
          <SponsorLogo sponsor={sponsor} size={24} />
          {text(sponsor.name)}
        </SponsorLink>
      ))}
      <BecomeSponsor className={styles.become} />
    </aside>
  );
}
