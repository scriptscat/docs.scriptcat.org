// 安装完成页：ScriptCat 扩展装完新脚本后，把安装页替换成本页（同一标签页）。
// 刚安装的脚本信息与「是否显示本页」的开关都经 window.external.Scriptcat 向扩展读写，
// 不放进地址：gtag 会把完整地址（含 hash）上报给 Google Analytics。
import { Fragment, useCallback, useEffect, useState, type JSX, type ReactNode } from "react";
import Layout from "@theme/Layout";
import Head from "@docusaurus/Head";
import Translate, { translate } from "@docusaurus/Translate";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { Icon } from "../components/Icon";
import { SponsorPanel } from "../components/sponsors/SponsorPanel";
import { Btn, Card, UiRoot } from "../components/uninstall/ui";
import { listScripts, type ScriptListItem } from "../service/script";
import styles from "../components/install-complete/styles.module.css";

const SITE = "https://scriptcat.org";
const GRID_SIZE = 6;
// 名字很长的多半是堆关键词的脚本，放在推荐卡片里观感差
const MAX_NAME_LENGTH = 18;
// 扩展的接口由注入脚本挂到 window.external，可能晚于页面水合
const API_WAIT_MS = 1500;
// 扩展里的脚本信息只能读一次，刷新时从这里恢复
const INFO_CACHE_KEY = "scriptcat:install-complete:info";
const CONSENT_KEY = "scriptcat:install-complete:related";

type InstallInfo = { name: string; version: string; allSites: boolean; hosts: string[] };
type ScriptcatApi = {
  getInstallCompleteInfo(): Promise<InstallInfo | undefined>;
  getInstallCompletePage(): Promise<boolean>;
  setInstallCompletePage(enabled: boolean): Promise<void>;
};
type Consent = "ask" | "yes" | "no";
type ListState = { status: "loading" | "ready" | "error"; items: ScriptListItem[] };

function findScriptcatApi(): ScriptcatApi | undefined {
  const api = (window.external as unknown as { Scriptcat?: Partial<ScriptcatApi> } | undefined)?.Scriptcat;
  return typeof api?.getInstallCompleteInfo === "function" ? (api as ScriptcatApi) : undefined;
}

function waitForScriptcatApi(): Promise<ScriptcatApi | undefined> {
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const api = findScriptcatApi();
      if (api || Date.now() - start >= API_WAIT_MS) resolve(api);
      else setTimeout(tick, 100);
    };
    tick();
  });
}

// 隐私模式等情况下访问 storage 会抛错，此时只是不记忆，页面照常可用
function readStorage(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage: () => Storage, key: string, value: string) {
  try {
    storage().setItem(key, value);
  } catch {
    // 同上：写不进去就不记忆
  }
}

function readCachedInfo(): InstallInfo | undefined {
  const raw = readStorage(() => sessionStorage, INFO_CACHE_KEY);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as InstallInfo;
  } catch {
    return undefined;
  }
}

// 只有公网域名能拿去查推荐：带通配、IP、本地或内网主机名都查不出有意义的结果
const isQueryableHost = (host: string) =>
  host.includes(".") &&
  !host.includes("*") &&
  !host.startsWith("[") &&
  !/^[\d.]+$/.test(host) &&
  !/\.(local|localhost|lan|home|internal|corp|test|example|invalid|arpa)$/.test(host);

// 「换一批」必须换到另一页，否则依赖不变不会重新请求
const pickRandomPage = (current?: number) => {
  let page: number;
  do {
    page = 1 + Math.floor(Math.random() * 20);
  } while (page === current);
  return page;
};

function useInstallComplete() {
  const [api, setApi] = useState<ScriptcatApi | null | undefined>(undefined);
  const [info, setInfo] = useState<InstallInfo>();
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const found = await waitForScriptcatApi();
      let fresh: InstallInfo | undefined;
      let pageEnabled = true;
      if (found) {
        [fresh, pageEnabled] = await Promise.all([
          found.getInstallCompleteInfo().catch(() => undefined),
          found.getInstallCompletePage().catch(() => true),
        ]);
        // 先落缓存再看是否已卸载：开发模式下 effect 会跑两遍，第一遍读走的信息不能丢
        if (fresh) writeStorage(() => sessionStorage, INFO_CACHE_KEY, JSON.stringify(fresh));
      }
      if (cancelled) return;
      setApi(found ?? null);
      setInfo(fresh ?? readCachedInfo());
      setEnabled(pageEnabled);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const changeEnabled = useCallback(
    (value: boolean) => {
      if (!api) return;
      setEnabled(value);
      api.setInstallCompletePage(value).catch(() => setEnabled(!value));
    },
    [api]
  );

  return { api, info, enabled, changeEnabled };
}

function useScriptList(load: (() => Promise<ScriptListItem[]>) | undefined): ListState {
  const [state, setState] = useState<ListState>({ status: "loading", items: [] });
  useEffect(() => {
    if (!load) return;
    let cancelled = false;
    setState((prev) => ({ status: "loading", items: prev.items }));
    load().then(
      (items) => !cancelled && setState({ status: "ready", items }),
      () => !cancelled && setState({ status: "error", items: [] })
    );
    return () => {
      cancelled = true;
    };
  }, [load]);
  return state;
}

function SitesLine({ info }: { info: InstallInfo }) {
  if (info.allSites) {
    return (
      <Translate
        id="installComplete.sites.all"
        values={{
          sites: (
            <b className="font-semibold text-gray-700 dark:text-gray-200">
              {translate({ id: "installComplete.sites.allSites", message: "所有网站" })}
            </b>
          ),
        }}
      >
        {"将在{sites}上运行"}
      </Translate>
    );
  }
  if (!info.hosts.length) {
    return <Translate id="installComplete.sites.unknown">将在脚本规则匹配的网站上运行</Translate>;
  }
  const shown = info.hosts.slice(0, 3);
  const chips = (
    <>
      {shown.map((host, i) => (
        <Fragment key={host}>
          {i > 0 && " "}
          <code className="text-[13px]">{host}</code>
        </Fragment>
      ))}
    </>
  );
  if (shown.length === info.hosts.length) {
    return (
      <Translate id="installComplete.sites.list" values={{ sites: chips }}>
        {"将在 {sites} 上运行"}
      </Translate>
    );
  }
  return (
    <Translate id="installComplete.sites.listMore" values={{ sites: chips, count: info.hosts.length }}>
      {"将在 {sites} 等 {count} 个网站上运行"}
    </Translate>
  );
}

function ScriptCard({ item, formatCount }: { item: ScriptListItem; formatCount: (n: number) => string }) {
  const rawIcon = item.script?.meta_json?.icon?.[0];
  const [iconBroken, setIconBroken] = useState(false);
  const icon = iconBroken || !rawIcon ? undefined : new URL(rawIcon, SITE).href;
  const rating = item.score_num > 0 ? (item.score / item.score_num / 10).toFixed(1) : null;
  return (
    <a
      href={`${SITE}/script-show-page/${item.id}`}
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col gap-2 rounded-xl border border-solid border-gray-200 dark:border-gray-700 bg-white dark:bg-[#242526] p-4 text-inherit hover:no-underline hover:border-[var(--ifm-color-primary)] hover:shadow-sm transition-colors"
    >
      <div className="flex items-start gap-3">
        {icon ? (
          <img
            src={icon}
            alt=""
            onError={() => setIconBroken(true)}
            className="w-9 h-9 rounded-lg flex-none object-cover bg-gray-100"
          />
        ) : (
          <span className="w-9 h-9 rounded-lg flex-none grid place-items-center bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300">
            <Icon icon="lucide:file-code" />
          </span>
        )}
        <span className="font-semibold text-[15px] leading-snug text-gray-900 dark:text-gray-100 line-clamp-2 group-hover:text-[var(--ifm-color-primary)]">
          {item.name}
        </span>
      </div>
      <p className="m-0 text-[13px] leading-relaxed text-gray-500 dark:text-gray-400 line-clamp-2 min-h-[2.6em]">
        {item.description}
      </p>
      <div className="mt-auto flex items-center justify-between gap-2">
        <span className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 min-w-0">
          <span className="truncate">{item.username}</span>
          <span className="flex items-center gap-1 flex-none">
            <Icon icon="lucide:download" />
            {formatCount(item.total_install)}
          </span>
          {rating && (
            <span className="flex items-center gap-1 flex-none">
              <Icon icon="lucide:star" />
              {rating}
            </span>
          )}
        </span>
        <span className="flex-none inline-flex items-center gap-1 h-7 px-3 rounded-md text-[13px] font-semibold bg-blue-50 dark:bg-blue-900/30 text-[var(--ifm-color-primary)]">
          <Translate id="installComplete.card.install">去安装</Translate>
          <Icon icon="lucide:arrow-up-right" />
        </span>
      </div>
    </a>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full border-0 cursor-pointer transition-colors flex-none ${
        checked ? "bg-[var(--ifm-color-primary)]" : "bg-gray-300 dark:bg-gray-600"
      }`}
    >
      <span
        className={`absolute top-[3px] w-[18px] h-[18px] rounded-full bg-white shadow transition-all ${
          checked ? "left-[23px]" : "left-[3px]"
        }`}
      />
    </button>
  );
}

function Section({
  title,
  sub,
  action,
  children,
}: {
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h2 className="m-0 text-lg">
          {title}
          {sub && <span className="ml-2 text-[13px] font-normal text-gray-500 dark:text-gray-400">{sub}</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ScriptGrid({ state, formatCount }: { state: ListState; formatCount: (n: number) => string }) {
  if (state.status === "error") {
    return (
      <p className="m-0 text-sm text-gray-500 dark:text-gray-400">
        <Translate id="installComplete.list.failed">推荐暂时加载不出来，请稍后再试</Translate>
      </p>
    );
  }
  const loading = state.status === "loading" && !state.items.length;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {loading
        ? Array.from({ length: GRID_SIZE }, (_, i) => (
            <div key={i} className="h-[134px] rounded-xl bg-gray-100 dark:bg-[#242526] animate-pulse" />
          ))
        : state.items.map((item) => <ScriptCard key={item.id} item={item} formatCount={formatCount} />)}
    </div>
  );
}

function SettingBar({
  api,
  enabled,
  onChange,
}: {
  api: ScriptcatApi | null | undefined;
  enabled: boolean;
  onChange: (v: boolean) => void;
}) {
  if (api === undefined) return <div className="mb-5 h-[66px]" />;
  if (api === null) {
    return (
      <div className="mb-5 flex items-center gap-3 rounded-xl px-4 py-3 bg-gray-50 dark:bg-[#242526] border border-solid border-gray-200 dark:border-gray-700 text-[13px] text-gray-600 dark:text-gray-300">
        <Icon icon="lucide:info" className="text-base flex-none" />
        <span className="flex-1">
          <Translate id="installComplete.setting.noApi">
            此页面由 ScriptCat 在安装完成后打开。不想再看到它，可在 ScriptCat 设置 → 通用 中关闭「显示安装完成页」。
          </Translate>
        </span>
      </div>
    );
  }
  const label = translate({ id: "installComplete.setting.label", message: "安装完成后显示此页面" });
  return (
    <div
      className={`mb-5 flex items-center gap-4 rounded-xl px-4 py-3 border border-solid ${
        enabled
          ? "bg-blue-50/70 dark:bg-blue-900/20 border-blue-200 dark:border-blue-900"
          : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-900"
      }`}
    >
      <Icon
        icon={enabled ? "lucide:info" : "lucide:circle-check"}
        className={`text-lg flex-none ${enabled ? "text-[var(--ifm-color-primary)]" : "text-amber-600"}`}
      />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">
          {enabled ? (
            label
          ) : (
            <Translate id="installComplete.setting.offTitle">已关闭：以后安装完成会直接返回原网页</Translate>
          )}
        </div>
        <div className="text-[13px] text-gray-600 dark:text-gray-400 mt-0.5">
          {enabled ? (
            <Translate id="installComplete.setting.onDesc">
              此页面由 ScriptCat 在安装成功后打开。不需要的话可以在这里直接关闭，与扩展设置同步。
            </Translate>
          ) : (
            <Translate id="installComplete.setting.offDesc">随时可以在这里重新打开，或在 ScriptCat 设置 → 通用 中修改。</Translate>
          )}
        </div>
      </div>
      <span className="text-[13px] text-gray-600 dark:text-gray-300 flex-none">
        {enabled ? (
          <Translate id="installComplete.setting.shown">显示</Translate>
        ) : (
          <Translate id="installComplete.setting.hidden">不显示</Translate>
        )}
      </span>
      <Switch checked={enabled} label={label} onChange={onChange} />
    </div>
  );
}

function InstallCompleteContent() {
  const { i18n } = useDocusaurusContext();
  const { api, info, enabled, changeEnabled } = useInstallComplete();
  const [canGoBack, setCanGoBack] = useState(true);
  const [consent, setConsent] = useState<Consent>("ask");
  const [randomPage, setRandomPage] = useState<number>();

  useEffect(() => {
    setCanGoBack(window.history.length > 1);
    const stored = readStorage(() => localStorage, CONSENT_KEY);
    if (stored === "yes" || stored === "no") setConsent(stored);
    setRandomPage(pickRandomPage());
  }, []);

  const compact = new Intl.NumberFormat(i18n.currentLocale, { notation: "compact", maximumFractionDigits: 1 });
  const formatCount = (n: number) => compact.format(n);

  const relatedDomain = info && !info.allSites ? info.hosts.find(isQueryableHost) : undefined;
  const installedName = info?.name;

  const loadRelated = useCallback(
    () =>
      listScripts({
        sort: "today_download",
        domain: relatedDomain,
        size: GRID_SIZE + 1,
        max_name_length: MAX_NAME_LENGTH,
      }).then((items) => items.filter((item) => item.name !== installedName).slice(0, GRID_SIZE)),
    [relatedDomain, installedName]
  );
  const related = useScriptList(consent === "yes" && relatedDomain ? loadRelated : undefined);

  const loadRandom = useCallback(async () => {
    const page = randomPage ?? 1;
    let items = await listScripts({ sort: "long_tail", page, size: GRID_SIZE + 1 });
    // 随机页可能超出筛选后的总页数，退回第一页
    if (!items.length && page > 1) {
      items = await listScripts({ sort: "long_tail", page: 1, size: GRID_SIZE + 1 });
    }
    return items.filter((item) => item.name !== installedName).slice(0, GRID_SIZE);
  }, [randomPage, installedName]);
  const random = useScriptList(randomPage === undefined || api === undefined ? undefined : loadRandom);

  const answerConsent = (value: "yes" | "no") => {
    setConsent(value);
    writeStorage(() => localStorage, CONSENT_KEY, value);
  };

  return (
    <main className="py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <SettingBar api={api} enabled={enabled} onChange={changeEnabled} />

        <Card bodyStyle={{ padding: "1.75rem" }}>
          <div className="flex gap-5 items-start">
            <span className="w-12 h-12 rounded-full grid place-items-center flex-none bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-2xl">
              <Icon icon="lucide:circle-check-big" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-semibold text-green-600 dark:text-green-400">
                <Translate id="installComplete.result.success">安装成功</Translate>
              </div>
              {info ? (
                <>
                  <h1 className="mt-1 mb-1.5 text-2xl leading-snug break-words">
                    {info.name}
                    {info.version && (
                      <span className="ml-2 align-middle text-xs font-medium px-2 py-0.5 rounded-full border border-solid border-gray-200 dark:border-gray-700 text-gray-500">
                        v{info.version}
                      </span>
                    )}
                  </h1>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    <SitesLine info={info} />
                  </div>
                </>
              ) : (
                <h1 className="mt-1 mb-1.5 text-2xl leading-snug">
                  <Translate id="installComplete.result.genericTitle">脚本已安装到 ScriptCat</Translate>
                </h1>
              )}
              <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                <Translate id="installComplete.result.refreshHint">刷新已打开的网页后生效。</Translate>
              </div>
              <div className="mt-4 flex items-center gap-3 flex-wrap">
                <Btn
                  variant="primary"
                  icon={<Icon icon={canGoBack ? "lucide:arrow-left" : "lucide:x"} className={styles.dirIcon} />}
                  onClick={() => (canGoBack ? window.history.back() : window.close())}
                >
                  {canGoBack ? (
                    <Translate id="installComplete.result.back">返回上一页</Translate>
                  ) : (
                    <Translate id="installComplete.result.close">关闭页面</Translate>
                  )}
                </Btn>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {canGoBack ? (
                    <Translate id="installComplete.result.backHint">也可以直接按浏览器的后退键</Translate>
                  ) : (
                    <Translate id="installComplete.result.closeHint">此页面是新开的标签页，没有可返回的上一页</Translate>
                  )}
                </span>
              </div>
            </div>
          </div>
        </Card>

        <SponsorPanel placement="install" className="mt-4" />

        {relatedDomain && consent === "ask" && (
          <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl px-4 py-3 bg-gray-50 dark:bg-[#242526] border border-solid border-gray-200 dark:border-gray-700">
            <Icon icon="lucide:sparkles" className="text-lg flex-none text-[var(--ifm-color-primary)]" />
            <div className="flex-1 min-w-[12rem] text-sm">
              <span className="font-semibold">
                <Translate id="installComplete.consent.question" values={{ domain: relatedDomain }}>
                  {"推荐 {domain} 的相关脚本？"}
                </Translate>
              </span>
              <span className="ml-2 text-[13px] text-gray-500 dark:text-gray-400">
                <Translate id="installComplete.consent.note">会将该网站域名发送给脚本站</Translate>
              </span>
            </div>
            <Btn size="small" onClick={() => answerConsent("no")}>
              <Translate id="installComplete.consent.no">不用了</Translate>
            </Btn>
            <Btn size="small" variant="primary" onClick={() => answerConsent("yes")}>
              <Translate id="installComplete.consent.yes">推荐给我</Translate>
            </Btn>
          </div>
        )}

        {relatedDomain && consent === "yes" && (related.status !== "ready" || related.items.length > 0) && (
          <Section
            title={
              <Translate id="installComplete.related.title" values={{ domain: relatedDomain }}>
                {"{domain} 的相关脚本"}
              </Translate>
            }
            sub={<Translate id="installComplete.related.sub">根据刚安装的脚本推荐</Translate>}
            action={
              <a
                href={`${SITE}/search?domain=${encodeURIComponent(relatedDomain)}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm flex items-center gap-1 flex-none"
              >
                <Translate id="installComplete.related.viewAll">查看全部</Translate>
                <Icon icon="lucide:arrow-right" className={styles.dirIcon} />
              </a>
            }
          >
            <ScriptGrid state={related} formatCount={formatCount} />
          </Section>
        )}

        <Section
          title={<Translate id="installComplete.random.title">随便看看</Translate>}
          sub={<Translate id="installComplete.random.sub">来自 ScriptCat 脚本站的随机推荐</Translate>}
          action={
            <button
              type="button"
              disabled={random.status === "loading"}
              onClick={() => setRandomPage(pickRandomPage(randomPage))}
              className="text-sm flex items-center gap-1 flex-none bg-transparent border-0 p-0 cursor-pointer text-[var(--ifm-color-primary)] disabled:opacity-50 disabled:cursor-default"
            >
              <Icon icon="lucide:refresh-cw" />
              <Translate id="installComplete.random.shuffle">换一批</Translate>
            </button>
          }
        >
          <ScriptGrid state={random} formatCount={formatCount} />
        </Section>
      </div>
    </main>
  );
}

export default function InstallComplete(): JSX.Element {
  return (
    <Layout
      title={translate({ id: "installComplete.title", message: "安装完成" })}
      description={translate({ id: "installComplete.description", message: "脚本已安装到 ScriptCat" })}
    >
      <Head>
        <meta name="robots" content="noindex, nofollow" />
        {/* 扩展跳转前会取回本页确认这个标记：本站对不存在的地址也返回 200，只看状态码分不出页面是否已上线 */}
        <meta name="scriptcat-install-complete" content="1" />
      </Head>
      <UiRoot>
        <InstallCompleteContent />
      </UiRoot>
    </Layout>
  );
}
