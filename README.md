# LinguaScope · 多语言智能情报站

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

- 总览、论文、开源项目、技术动态、我的收藏。
- 六类业务筛选、分词关键词检索、含代码过滤、三种排序。
- “我的本地阅读 / Hub 归档”来源筛选，元数据核对状态与公开来源编号。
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

## 来源与许可

内容来源包括本地阅读引用及 [Multimodal AI HOT](https://mmaihot.com)（本地 `../MultimodalAIHot-Hub`）。原始聊天未作为网站内容重新发布。官方摘要仅在本地缓存中用于分类，页面显示书目元数据和自行编写的方向提示。
导读与原站文字采用 CC BY-NC 4.0，保留署名且仅限非商业使用。第三方论文、项目和报道归原权利人所有，遵循各自许可。已保留原始 `data/SOURCE-LICENSE.txt`、`data/SOURCE-NOTICE.md`；本项目界面与脚本为新增实现。网站保持本地运行，未对外发布。

## 文件结构

- `index.html`、`styles.css`、`app.mjs`：页面与交互。
- `core.mjs`：分类、检索、去重、URL 检查和引用生成。
- `scripts/import-data.mjs`：本地数据导入。
- `server.mjs`：仅监听回环地址的静态服务器，采用公开文件白名单。
- `tests/`：核心行为与数据检查。
- `docs/`：设计与实现记录。


