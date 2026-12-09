const API_URL = "https://scriptcat.org/api/v2";

// 脚本站列表接口里本页用到的字段
export interface ScriptListItem {
  id: number;
  name: string;
  description: string;
  username: string;
  score: number; // 评分总和，score / score_num / 10 为五分制平均分
  score_num: number;
  total_install: number;
  script: { meta_json?: { icon?: string[] } };
}

// 脚本站列表的查询条件，对应 GET /scripts 的同名参数
export interface ListScriptsQuery {
  sort: "long_tail" | "today_download";
  domain?: string;
  page?: number;
  size: number;
  max_name_length?: number;
}

// 获取脚本站的脚本列表。docs.scriptcat.org 在脚本站的跨域白名单内
export async function listScripts(query: ListScriptsQuery): Promise<ScriptListItem[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const response = await fetch(`${API_URL}/scripts?${params}`);
  if (!response.ok) {
    throw new Error(`Failed to list scripts: ${response.status} ${response.statusText}`);
  }
  const data = await response.json();
  if (data.code !== 0) {
    throw new Error(data.msg);
  }
  return (data.data?.list ?? []) as ScriptListItem[];
}
