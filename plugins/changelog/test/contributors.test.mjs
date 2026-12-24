import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { AVATAR_DIR, allAuthors, describeAuthor, downloadMissing, readContributors } from "../contributors.mjs";
import { ROOT, compile, metaOf } from "./helpers.mjs";

test("作者信息：有头像、已注销、还没下载", () => {
  const known = { CodFrm: "CodFrm.png", rkscv: null };
  assert.deepEqual(describeAuthor("CodFrm", known), { login: "CodFrm", avatar: "CodFrm.png" });
  assert.deepEqual(describeAuthor("rkscv", known), { login: "rkscv", gone: true });
  assert.deepEqual(describeAuthor("new-guy", known), { login: "new-guy" });
});

const PNG = [0x89, 0x50, 0x4e, 0x47];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const respond = (status, bytes = PNG) => ({ status, ok: status === 200, arrayBuffer: async () => new Uint8Array(bytes).buffer });

test("只下载清单里没有的账号；404 记为已注销；其他失败跳过，下次再试", async () => {
  const asked = [];
  const answers = { jpg: respond(200, JPEG), gone: respond(404), busy: respond(503) };
  const get = async (url) => {
    const login = url.match(/github\.com\/([^.]+)\.png/)[1];
    asked.push(login);
    if (!answers[login]) throw new Error("断网");
    return answers[login];
  };
  const { found, failed } = await downloadMissing(["CodFrm", "jpg", "gone", "busy", "offline"], { CodFrm: "CodFrm.png" }, get);
  assert.deepEqual(asked.sort(), ["busy", "gone", "jpg", "offline"]);
  assert.deepEqual([...found].map(([login, image]) => [login, image?.name ?? null]), [["jpg", "jpg.jpeg"], ["gone", null]]);
  assert.deepEqual(failed.map((f) => f.login), ["busy", "offline"]);
});

test("返回的不是图片，或账号名不合法时，算下载失败", async () => {
  const { found, failed } = await downloadMissing(["html", "../x"], {}, async () => respond(200, [0x3c, 0x68, 0x74, 0x6d, 0x6c]));
  assert.equal(found.size, 0);
  assert.deepEqual(failed.map((f) => f.login), ["html", "../x"]);
});

test("仓库里的清单与图片一一对应，日志里的每个账号都在清单里", () => {
  const known = readContributors();
  assert.deepEqual(readdirSync(join(ROOT, AVATAR_DIR)).sort(), Object.values(known).filter(Boolean).sort());
  const authors = allAuthors(ROOT);
  assert.ok(authors.length > 20);
  assert.deepEqual(authors.filter((login) => !(login in known)), []);
  assert.ok(existsSync(join(ROOT, AVATAR_DIR, known.CodFrm)));
});

test("页面元数据里带上头像", () => {
  const tree = compile("## 1.0.0 (2026-01-02)\n\n- 甲 (by @CodFrm)\n- 乙 (by @CodFrm, @rkscv)\n", join(ROOT, "x/docs/change/index.md"));
  const [release] = metaOf(tree).releases;
  assert.deepEqual(release.authors.map((a) => [a.login, Boolean(a.avatar), Boolean(a.gone)]), [["CodFrm", true, false], ["rkscv", false, true]]);
});
