import type { JSX } from "react";
import Translate from "@docusaurus/Translate";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import bakedAds from "@site/src/data/docs-ads.json";
import styles from "./styles.module.css";

// 文档站的直投广告位。创意由 scriptlist 后台管理，构建期由
// scripts/fetch-build-data.mjs 抓取后写进 src/data/docs-ads.json（生成物，不入库；
// CI 与 pnpm start 用 `--offline` 先补一个空文件），这里只做静态渲染：
// 没有客户端 JS、不发起请求、无 CORS、无 CLS。
//
// 目录名/类名刻意避开 ad/banner 这类字样（沿袭被它替换掉的 Showcase 的注释）：
// 常见的广告过滤规则会把带这类字样的类名整块隐藏，而这块内容是正常的商业横幅。

interface BakedAd {
  id: number;
  title: string;
  image_url_light: string;
  image_url_dark: string;
  click_url: string;
}

interface BakedAdsFile {
  slots?: Record<string, Record<string, BakedAd | null>>;
}

export interface SpotlightProps {
  /** scriptlist 广告位 key；默认文档站正文横幅。 */
  slot?: string;
}

export default function Spotlight({
  slot = "docs-banner",
}: SpotlightProps): JSX.Element | null {
  // AGENTS.md：locale 一律取 i18n.currentLocale，不硬编码语言名。
  const { i18n } = useDocusaurusContext();
  const slots = (bakedAds as unknown as BakedAdsFile).slots ?? {};
  const ad = slots[slot]?.[i18n.currentLocale] ?? null;

  // 后台没配广告、排期外、或这个 locale 没命中语言定向 —— 都不占位。
  if (!ad) return null;

  // 浅色图必填（后台校验），深色图可选；只有深色图时退化成深色图。
  const light = ad.image_url_light || ad.image_url_dark;

  return (
    <div className={styles.spotlight}>
      <span className={styles.label}>
        <Translate id="ad.label" description="Label shown above an advertisement slot">
          广告
        </Translate>
      </span>
      <a
        className={styles.frame}
        href={ad.click_url}
        target="_blank"
        rel="noopener noreferrer sponsored"
      >
        <img
          data-tone="light"
          src={light}
          alt={ad.title}
          width={970}
          height={90}
          loading="lazy"
        />
        {ad.image_url_dark && (
          <img
            data-tone="dark"
            src={ad.image_url_dark}
            alt={ad.title}
            width={970}
            height={90}
            loading="lazy"
          />
        )}
      </a>
    </div>
  );
}
