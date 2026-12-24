// 更新日志页会读取同目录的其他日志（最新正式版、功能亮点）和头像清单。
// 告诉打包器这些文件也是依赖，否则开发时改了不刷新，本地持久缓存还会给出旧页面。
const { readdirSync } = require("node:fs");
const { dirname, join } = require("node:path");

module.exports = function changelogDependencies(source) {
  this.addDependency(join(__dirname, "contributors.json"));
  const dir = dirname(this.resourcePath);
  this.addContextDependency(dir); // 新增介绍页时也要重新生成
  for (const name of readdirSync(dir)) if (name.endsWith(".md")) this.addDependency(join(dir, name));
  return source;
};
