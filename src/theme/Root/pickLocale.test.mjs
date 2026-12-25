import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { pickLocale } from "./pickLocale.mjs";

const { locales } = createRequire(import.meta.url)("../../../scripts/check-config.json");
const pick = (...languages) => pickLocale(locales, languages);

test("Traditional Chinese browsers get the Traditional Chinese site", () => {
  for (const tag of ["zh-TW", "zh-HK", "zh-MO", "zh-Hant", "zh-Hant-HK"]) {
    assert.equal(pick(tag), "zh-Hant", tag);
  }
});

test("Simplified Chinese browsers get the Simplified Chinese site", () => {
  for (const tag of ["zh", "zh-CN", "zh-SG", "zh-Hans", "zh-Hans-HK"]) {
    assert.equal(pick(tag), "zh-Hans", tag);
  }
});

test("other languages match regardless of region", () => {
  assert.equal(pick("ru-RU"), "ru");
  assert.equal(pick("pt-PT"), "pt");
  assert.equal(pick("EN-us"), "en");
});

test("the browser's order of preference wins", () => {
  assert.equal(pick("sw", "zh-TW", "en"), "zh-Hant");
  assert.equal(pick("ja", "zh-TW"), "ja");
});

test("nothing matches when no language is supported", () => {
  assert.equal(pick("sw"), undefined);
  assert.equal(pick(), undefined);
});
