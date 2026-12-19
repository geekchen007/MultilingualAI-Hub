# 多语言智能先知系统 · Multilingual Intelligence Foresight System

聚焦多语言 ASR、多语言 TTS、流式全双工 OMNI、语音翻译、文本翻译和图像翻译。独立于参考仓库运行，不修改参考仓库。

## 本地启动

需要 Node.js 24 或更新版本（使用原生 Zstandard 解压读取会话）。无需安装依赖。

```powershell
cd D:\AI_ProjX\MultilingualAI-Hub
npm start
```

打开 http://127.0.0.1:4173 。终端按 Ctrl+C 停止。也可双击 `启动网站.cmd`，保持终端窗口打开。

端口占用时：`$env:PORT=4174` 后运行 `npm start`。不能直接双击 HTML，因为浏览器需通过 HTTP 加载数据与模块。

## 已实现

- 总览、热点新闻、完整热点榜、论文、开源项目、我的收藏。
- 八类业务筛选、分词关键词检索、含代码过滤、三种排序。
- “我的本地阅读 / Hub 归档”来源筛选，元数据核对状态与公开来源编号。
- 综合热度榜按新鲜度、方向交叉、证据出现次数与 GitHub Stars 透明计算；首页今日信号和完整榜共用同一排序。
- 详情展示原文、作者、日期语义、来源归档文件；论文 BibTeX 复制。
- 收藏在当前浏览器持久化；当前筛选结果可导出 JSON，收藏页面亦可导出备份。
- 桌面和移动布局、键盘 `/` 搜索、Esc 关闭弹窗、可见焦点。
- 所有运行资源本地加载，无 CDN、无外部字体依赖；外链需联网访问。

## 数据更新与边界

```powershell
npm run import:data
# 或指定另一个同结构的本地归档仓库
node scripts/import-data.mjs D:\path\to\MultimodalAIHot-Hub
npm test
```

导入器读取参考仓库 `daily-papers/YYYY/YYYY-MM-DD.json` 与 `daily/YYYY/YYYY-MM-DD.json`，按标题与摘要关键词分类、按原文链接去重。论文中的 GitHub 元数据形成关联项目列表。输入文件需保持该归档结构。日期缺失时不推测，归档日期不替代论文发表日期。没有收录的方向显示空状态。

Hub 数据保持原始归档状态。本地阅读论文通过 arXiv、ACL Anthology、OpenReview 等来源核对题名、作者与可用日期；这不代表论文结论或代码可用性已验证。不含后台自动采集、订阅邮件、用户账号或模型推理服务。`import:data` 合并已有的本地阅读论文与 Hub 归档，不会联网更新原始仓库，也不会覆盖掉本地阅读库。

`data/content.json` 保留 sourceFile、archivedOn、dateType 与原始 URL，便于核对。项目许可未出现在归档中时标记为“未在归档中提供”。

## 从 Codex / ChatGPT 与本地笔记提取论文

```powershell
npm run import:history
```

流程：扫描本地会话（包括 `.jsonl.zst` 压缩文件）、笔记和配置的 ChatGPT 导出 → 统一论文 ID → 获取官方元数据 → 根据论文题名与摘要分类 → 合并网站。仅读取用户及助手可见文字，不导入内部推理、工具输出或原始对话。只提取有公开论文入口的引用；只有题名、没有链接的提及不会被猜测成新论文。

`.local/history-config.json` 可配置 `sessionRoots`、`noteRoots` 和 `chatgptExports`。若要补充仅保存在 ChatGPT 云端的聊天，先导出 ChatGPT 数据，把其中 `conversations.json` 的完整路径加入 `chatgptExports` 数组，再运行同一命令。当前扫描不等于访问了云端全部历史。

- `data/local-papers.json`：已核对的论文元数据和不可反推原始路径的来源编号，合并到站点。
- `docs/history-import-report.md`：覆盖范围、导入统计和限制。
- `.local/history-review.json`：未核对和无关候选，供本地追查。
- `.local/history-provenance.json`：来源编号到原文件的私有映射。
- `.local/paper-metadata.json`：官方元数据缓存；后续只补查新增论文。

`.local/` 已从 Git 排除，静态服务器也不提供该目录。只会向论文提供方请求公开论文 ID，不发送聊天内容或本地路径。网络失败的记录保留在待整理清单；可用 `node scripts/resolve-history.mjs --retry-errors` 重试，再运行 `node scripts/build-local-papers.mjs` 和 `npm run import:data` 合并。

### 本轮 ChatGPT 云端研究索引补充

2026-12-19 检查了已登录 ChatGPT 研究空间中的“历史研究主题与来源索引”（第 79 版，索引注明 587 条）。本轮只提取可公开核验的 arXiv 论文入口与 GitHub 仓库，并用 arXiv 元数据和 GitHub API 补充书目及项目资料；没有把聊天原文、内部产品规划或未运行的实验结论放进网站。导入前按论文 ID 和仓库名去重。

云端索引不等于 ChatGPT 全部聊天历史。更完整的聊天导入仍需要用户自己的 conversations.json 导出；网站不会读取或显示完整对话。

本机 .local/chatgpt-cloud-references.json 保存本轮发现的公开引用清单。它不随代码仓提交，重跑本地历史导入时会自动合并；复制到另一台设备时不会自动带上这份私有清单。

## 内容归档与实时刷新

打开 <http://127.0.0.1:4173/archive> 可查看当前前台使用的完整内容归档。`data/content.json` 是唯一事实来源，不需要额外管理页面：脚本、Git 或其他后台编辑该文件后，服务端会根据内容哈希发现变化，并通过 SSE 让所有已打开的前台页面立即刷新。每 30 秒轮询继续作为断线兜底。

归档更新建议使用原子替换写入；如果外部工具短暂写出半份 JSON，服务端会忽略该中间状态并在下一次有效替换后广播。该归档入口仅随本地回环服务提供。

## 来源与许可

内容来源包括本地阅读引用及 [Multimodal AI HOT](https://mmaihot.com)（本地 `../MultimodalAIHot-Hub`）。原始聊天未作为网站内容重新发布。官方摘要仅在本地缓存中用于分类，页面显示书目元数据和自行编写的方向提示。
导读与原站文字采用 CC BY-NC 4.0，保留署名且仅限非商业使用。第三方论文、项目和报道归原权利人所有，遵循各自许可。已保留原始 `data/SOURCE-LICENSE.txt`、`data/SOURCE-NOTICE.md`；本项目界面与脚本为新增实现。网站保持本地运行，未对外发布。

## 文件结构

- `index.html`、`styles.css`、`observatory.css`、`atmosphere.css`、`app.mjs`：页面、交互、浅色大气层、深海暗色主题与多语言轨道仪。
- `core.mjs`：分类、检索、去重、URL 检查和引用生成。
- `technical-maps.mjs`：八个研究方向的双语技术地图与选型关注点。
- `content-store.mjs`、`live-client.mjs`：内容归档哈希版本、文件变化检测与前台实时刷新。
- `data/overseas-products.json`、`scripts/import-overseas-products.mjs`：本地 ChatGPT「终端出海&产品洞察」调研中的公开产品记录；运行 `npm run import:overseas` 可幂等刷新到热点新闻。
- `docs/technical-maps/`：八个方向的可编辑 `.excalidraw`、演进时间线、`.jpeg` 预览及总览联系表；运行 `npm run export:maps` 可重建源文件。
- `scripts/import-data.mjs`：本地数据导入。
- `server.mjs`：仅监听回环地址的静态服务器，采用公开文件白名单。
- `tests/`：核心行为与数据检查。
- `docs/`：设计与实现记录。


