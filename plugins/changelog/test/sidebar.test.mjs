import test from "node:test";
import assert from "node:assert/strict";
import { changelogSidebarItems } from "../sidebar.mjs";
import { listVersions } from "../versions.mjs";
import { readLog } from "./helpers.mjs";

const versionsOf = (locale) =>
  Object.fromEntries(changelogSidebarItems(locale).map((item) => [item.customProps.changelog.channel, item.customProps.changelog.releases]));

test("侧栏：每种语言列出它实际显示的那份日志", () => {
  for (const [locale, source] of [["zh-Hans", "zh"], ["zh-Hant", "zh"], ["en", "en"], ["ru", "en"], ["ar", "en"]]) {
    const items = versionsOf(locale);
    assert.deepEqual(items.stable, listVersions(readLog(`${source} stable`)), locale);
    assert.deepEqual(items.beta, listVersions(readLog(`${source} beta`)), locale);
  }
});
