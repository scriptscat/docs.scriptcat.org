import type { JSX } from "react";
import Link from "@docusaurus/Link";
import Translate from "@docusaurus/Translate";
import { useLocalizedText, useSponsorTiers, type SponsorTier } from "./data";
import { SponsorLink, SponsorLogo, SponsorTag } from "./shared";
import styles from "./styles.module.css";

/** 赞助页的「当前赞助商」。 */
export function SponsorList(): JSX.Element {
  const text = useLocalizedText();
  const tiers = useSponsorTiers("sponsor");
  if (tiers.length === 0) {
    return (
      <p>
        <Translate
          id="sponsors.empty"
          values={{
            link: (
              <Link to="#become-a-sponsor">
                <Translate id="sponsors.emptyLink">成为第一个赞助商</Translate>
              </Link>
            ),
          }}
        >
          {"还没有赞助商，{link}。"}
        </Translate>
      </p>
    );
  }
  return (
    <>
      {tiers.map((tier, index) => (
        <section key={tier.id} className={styles.tier}>
          <div className={styles.tierHead}>
            {text(tier.name)}
            {index === 0 && <SponsorTag />}
          </div>
          <TierSponsors tier={tier} />
        </section>
      ))}
    </>
  );
}

const LOGO_SIZE = { large: 52, medium: 32, small: 20 };

function TierSponsors({ tier }: { tier: SponsorTier }): JSX.Element {
  const text = useLocalizedText();
  return (
    <div className={styles[tier.style]}>
      {tier.sponsors.map((sponsor) => (
        <SponsorLink key={sponsor.id} sponsor={sponsor}>
          <SponsorLogo sponsor={sponsor} size={LOGO_SIZE[tier.style]} />
          {tier.style === "small" ? (
            text(sponsor.name)
          ) : (
            <span className={styles.cardText}>
              <b>{text(sponsor.name)}</b>
              <small>{text(sponsor.tagline)}</small>
            </span>
          )}
        </SponsorLink>
      ))}
    </div>
  );
}
