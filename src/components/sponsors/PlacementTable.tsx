import type { JSX, ReactNode } from "react";
import Translate, { translate } from "@docusaurus/Translate";
import styles from "./styles.module.css";

/** 赞助页的「等级 × 展示位置」对照表，各语言共用结构。 */
export function PlacementTable(): JSX.Element {
  const byTier = <Translate id="sponsors.table.byTier">按等级从上到下排列</Translate>;
  const cards = <Translate id="sponsors.table.cards">首屏卡片</Translate>;
  const oneRow = <Translate id="sponsors.table.row">首屏一行</Translate>;
  return (
    <table className={styles.placements}>
      <thead>
        <tr>
          <th><Translate id="sponsors.table.placement">展示位置</Translate></th>
          <th><Translate id="sponsors.table.gold">金牌</Translate></th>
          <th><Translate id="sponsors.table.silver">银牌</Translate></th>
          <th><Translate id="sponsors.table.bronze">铜牌</Translate></th>
        </tr>
      </thead>
      <tbody>
        <Group><Translate id="sponsors.table.extension">扩展</Translate></Group>
        <Row
          name={<Translate id="sponsors.table.welcome">欢迎弹窗</Translate>}
          hint={<Translate id="sponsors.table.welcomeHint">新用户首次打开时</Translate>}
          tiers={[true, false, false]}
        />
        <Row
          name={<Translate id="sponsors.table.sidebar">管理页侧栏</Translate>}
          hint={<Translate id="sponsors.table.sidebarHint">每次随机展示一家</Translate>}
          tiers={[true, false, false]}
        />
        <Row
          name={<Translate id="sponsors.table.about">设置 › 关于</Translate>}
          hint={byTier}
          tiers={[true, true, true]}
        />
        <Group><Translate id="sponsors.table.docs">文档站</Translate></Group>
        <Row
          name={<Translate id="sponsors.table.home">首页</Translate>}
          hint={<Translate id="sponsors.table.homeHint">首屏下方</Translate>}
          tiers={[true, false, false]}
        />
        <Row
          name={<Translate id="sponsors.table.changelog">更新日志</Translate>}
          hint={<Translate id="sponsors.table.changelogHint">大版本更新后自动打开</Translate>}
          tiers={[cards, oneRow, false]}
        />
        <Row
          name={<Translate id="sponsors.table.install">安装完成页</Translate>}
          hint={<Translate id="sponsors.table.installHint">安装新脚本后打开</Translate>}
          tiers={[cards, oneRow, false]}
        />
        <Row
          name={<Translate id="sponsors.table.page">赞助页（本页）</Translate>}
          hint={byTier}
          tiers={[true, true, true]}
        />
      </tbody>
    </table>
  );
}

function Group({ children }: { children: ReactNode }): JSX.Element {
  return (
    <tr className={styles.group}>
      <th colSpan={4} scope="rowgroup">{children}</th>
    </tr>
  );
}

/** 每个等级：true 展示，false 不展示，文字说明以什么形式展示。 */
function Row({ name, hint, tiers }: { name: ReactNode; hint: ReactNode; tiers: ReactNode[] }): JSX.Element {
  const shown = translate({ id: "sponsors.table.shown", message: "展示" });
  const hidden = translate({ id: "sponsors.table.hidden", message: "不展示" });
  return (
    <tr>
      <th scope="row">
        {name}
        <small>{hint}</small>
      </th>
      {tiers.map((tier, index) => (
        <td key={index}>
          <span role="img" aria-label={tier ? shown : hidden} className={tier ? styles.yes : styles.no}>
            {tier ? "✓" : "—"}
          </span>
          {tier !== true && tier && <small>{tier}</small>}
        </td>
      ))}
    </tr>
  );
}
