import type { JSX } from "react";
import { translate } from "@docusaurus/Translate";
import { useBaseUrlUtils } from "@docusaurus/useBaseUrl";
import type { Author } from "./types";
import styles from "./styles.module.css";

/** 叠放的贡献者头像，点开是 GitHub 主页；只有一位时直接写出账号。 */
export function Contributors({ authors }: { authors: Author[] }): JSX.Element {
  const { withBaseUrl } = useBaseUrlUtils();
  return (
    <ul className={styles.people} aria-label={translate({ id: "changelog.contributors", message: "贡献者" })} translate="no">
      {authors.map(({ login, avatar, gone }) => {
        const face = avatar ? (
          <img src={withBaseUrl(`/img/contributors/${avatar}`)} alt="" width={26} height={26} loading="lazy" />
        ) : (
          <i aria-hidden="true">{login[0].toUpperCase()}</i>
        );
        return (
          <li key={login}>
            {gone ? (
              <span className={styles.person} role="img" tabIndex={0} aria-label={login} data-name={login}>
                {face}
              </span>
            ) : (
              <a className={styles.person} href={`https://github.com/${login}`} target="_blank" rel="noreferrer" aria-label={login} data-name={login}>
                {face}
              </a>
            )}
          </li>
        );
      })}
      {authors.length === 1 && (
        <li className={styles.name} aria-hidden="true">
          {authors[0].login}
        </li>
      )}
    </ul>
  );
}
