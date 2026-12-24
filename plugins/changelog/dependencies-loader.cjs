// 更新日志页会读取同目录的其他日志（Beta 页要知道最新正式版）。
// 告诉打包器这些文件也是依赖，否则开发时改了不刷新，本地持久缓存还会给出旧页面。
const { readdirSync } = require("node:fs");
const { dirname, join } = require("node:path");

module.exports = function changelogDependencies(source) {
  const dir = dirname(this.resourcePath);
  for (const name of readdirSync(dir)) if (name.endsWith(".md")) this.addDependency(join(dir, name));
  return source;
};
