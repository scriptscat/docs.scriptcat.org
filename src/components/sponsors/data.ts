import { useEffect, useMemo, useState } from "react";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import baked from "@site/src/data/sponsors.json";

// 赞助商由 scriptcat-server 后台管理，与扩展共用。构建期由 scripts/fetch-build-data.mjs
// 抓取后写进 src/data/sponsors.json（生成物，不入库），页面不再发请求。

export type SponsorPlacement = "sponsor" | "changelog" | "home" | "install";
type LocalizedText = Record<string, string>;

export interface Sponsor {
  id: string;
  name: LocalizedText;
  tagline: LocalizedText;
  logo: string;
  logoDark: string;
  url: string;
  startAt: number;
  endAt: number;
}

export interface SponsorTier {
  id: string;
  style: "large" | "medium" | "small";
  name: LocalizedText;
  sponsors: Sponsor[];
}

const data = baked as unknown as {
  updatedAt: string;
  placements: Record<SponsorPlacement, boolean>;
  tiers: SponsorTier[];
};

// 同时展示的上限，与 scriptcat-server 的席位数一致
const CAPACITY = { large: 3, medium: 6, small: Infinity };

/** 某个位置此刻展示的级别，不含空级别。 */
export function useSponsorTiers(placement: SponsorPlacement): SponsorTier[] {
  // 静态 HTML 按构建时刻筛选，水合后换成访问时刻：到期与上线都不用等下次发布
  const [now, setNow] = useState(() => Date.parse(data.updatedAt));
  useEffect(() => setNow(Date.now()), []);
  return useMemo(() => {
    if (!data.placements[placement]) return [];
    return data.tiers
      .map((tier) => ({
        ...tier,
        sponsors: tier.sponsors
          .filter((s) => s.startAt <= now && (s.endAt === 0 || now < s.endAt))
          .slice(0, CAPACITY[tier.style]),
      }))
      .filter((tier) => tier.sponsors.length > 0);
  }, [placement, now]);
}

// 站点语言 -> 后台按扩展界面语言填写的键；没有列出的语言用英文
const DATA_LOCALES: Record<string, string> = {
  "zh-Hans": "zh-CN",
  "zh-Hant": "zh-TW",
  ja: "ja-JP",
  ko: "ko-KR",
  ru: "ru-RU",
  de: "de-DE",
  vi: "vi-VN",
  tr: "tr-TR",
  pt: "pt-BR",
  it: "it-IT",
  ar: "ar-SA",
};

export function useLocalizedText(): (text: LocalizedText) => string {
  const { currentLocale } = useDocusaurusContext().i18n;
  const key = DATA_LOCALES[currentLocale] ?? "en";
  return (text) => text[key] || (key === "zh-TW" && text["zh-CN"]) || text.en || "";
}
