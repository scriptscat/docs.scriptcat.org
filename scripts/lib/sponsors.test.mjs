import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSponsors } from "./sponsors.mjs";

const logo = `/api/v1/system/sponsors/logos/${"a".repeat(64)}`;
const sponsor = (id, overrides = {}) => ({
  id,
  name: { en: id },
  tagline: {},
  logo,
  logo_dark: "",
  url: `https://${id}.example`,
  start_at: 1,
  end_at: 0,
  ...overrides,
});
const response = (sponsors) => ({
  placements: { docs_sponsor: true, docs_changelog: false, docs_home: true, docs_install: true, popup: true },
  tiers: [{ id: "gold", style: "large", name: { en: "Gold" }, sponsors }],
});

test("keeps valid sponsors and makes logos absolute", () => {
  const data = parseSponsors(response([sponsor("a", { logo_dark: logo })]), "https://ext.example");
  assert.deepEqual(data.placements, { sponsor: true, changelog: false, home: true, install: true });
  assert.equal(data.tiers[0].sponsors[0].logo, `https://ext.example${logo}`);
  assert.equal(data.tiers[0].sponsors[0].logoDark, `https://ext.example${logo}`);
});

test("drops only the malformed sponsor", () => {
  const bad = [
    { url: "javascript:alert(1)" },
    { url: "http://bad.example" },
    { logo: "https://evil.example/a.png" },
    { logo_dark: "x" },
    { name: { "zh-CN": "坏" } },
    { start_at: undefined },
  ].map((overrides, i) => sponsor(`bad${i}`, overrides));
  const data = parseSponsors(response([...bad, null, sponsor("good")]), "https://ext.example");
  assert.deepEqual(data.tiers[0].sponsors.map((s) => s.id), ["good"]);
});

test("rejects a response that is not sponsor data", () => {
  for (const raw of [undefined, null, "<html>", {}, { placements: {} }]) {
    assert.throws(() => parseSponsors(raw, "https://ext.example"));
  }
});
