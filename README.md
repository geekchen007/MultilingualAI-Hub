# LinguaScope · 多语言智能情报站

聚焦多语言 ASR、多语言 TTS、流式全双工 OMNI、语音翻译、文本翻译和图像翻译。独立于参考仓库运行，不修改参考仓库。

## 本地启动

需要 Node.js 22 或更新版本，已在 Node.js 24 验证。无需安装依赖。

```powershell
cd D:\AI_ProjX\MultilingualAI-Hub
npm start
```

打开 http://127.0.0.1:4173 。终端按 Ctrl+C 停止。也可双击 `启动网站.cmd`，保持终端窗口打开。

端口占用时：`$env:PORT=4174` 后运行 `npm start`。不能直接双击 HTML，因为浏览器需通过 HTTP 加载数据与模块。

## 已实现

- 总览、论文、开源项目、技术动态、我的收藏。
- 六类业务筛选、分词关键词检索、含代码过滤、三种排序。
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

当前数据是本地快照，未联网验证论文、报道或代码仓库的真实性、可用性及最新状态。不含自动采集、订阅邮件、用户账号或模型推理服务。运行导入命令只刷新本地 JSON，不会联网更新原始仓库。

`data/content.json` 保留 sourceFile、archivedOn、dateType 与原始 URL，便于核对。项目许可未出现在归档中时标记为“未在归档中提供”。

## 来源与许可

内容来源：[Multimodal AI HOT](https://mmaihot.com)，本地 `../MultimodalAIHot-Hub`。
导读与原站文字采用 CC BY-NC 4.0，保留署名且仅限非商业使用。第三方论文、项目和报道归原权利人所有，遵循各自许可。已保留原始 `data/SOURCE-LICENSE.txt`、`data/SOURCE-NOTICE.md`；本项目界面与脚本为新增实现。网站保持本地运行，未对外发布。

## 文件结构

- `index.html`、`styles.css`、`app.mjs`：页面与交互。
- `core.mjs`：分类、检索、去重、URL 检查和引用生成。
- `scripts/import-data.mjs`：本地数据导入。
- `server.mjs`：仅监听回环地址的静态服务器，采用公开文件白名单。
- `tests/`：核心行为与数据检查。
- `docs/`：设计与实现记录。


