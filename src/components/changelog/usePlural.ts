import useDocusaurusContext from "@docusaurus/useDocusaurusContext";

const ORDER = ["zero", "one", "two", "few", "many", "other"] as const;

/**
 * 按当前语言的单复数规则，从「形式一|形式二|…」里选一种。
 * 顺序与 Docusaurus 自己的文案一致（zero、one、two、few、many、other，只列该语言有的）。
 * 不直接用 @docusaurus/theme-common 的 usePluralForm：那是间接依赖，pnpm 下引不到。
 */
export function usePlural(): (count: number, message: string) => string {
  const { i18n } = useDocusaurusContext();
  const rules = new Intl.PluralRules(i18n.currentLocale);
  const available = rules.resolvedOptions().pluralCategories;
  const categories = ORDER.filter((c) => available.includes(c));
  return (count, message) => {
    const forms = message.split("|");
    return forms[Math.min(categories.indexOf(rules.select(count)), forms.length - 1)];
  };
}
