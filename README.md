<p align="center"><img src="favicon.svg" width="64" alt="Multilingual Frontier Insights"></p>

<h1 align="center">多语言前沿洞察</h1>

<p align="center"><strong>Multilingual Frontier Insights</strong></p>

<p align="center">追踪多语言语音、翻译、全双工交互与图像智能的全球研究信号。</p>

<p align="center">
  <a href="https://github.com/geekchen007/MultilingualAI-Hub"><img src="https://img.shields.io/badge/GitHub-MultilingualAI--Hub-142844" alt="GitHub repository"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/Node.js-24%2B-239466" alt="Node.js 24+"></a>
  <a href="#技术地图"><img src="https://img.shields.io/badge/Maps-8%20directions-2778e8" alt="8 research directions"></a>
  <a href="#本地归档与实时同步"><img src="https://img.shields.io/badge/Archive-live%20SSE-b4538f" alt="Live archive"></a>
</p>

<p align="center"><a href="assets/overview-zh.png"><img src="assets/overview-zh.png" width="100%" alt="多语言前沿洞察首页：固定研究方向导航、全球多语言研究总览、今日五条信号和实时归档状态。"></a></p>

**多语言前沿洞察**是一个本地优先、可离线运行的多语言 AI 情报工作台。它把论文、开源项目、热点新闻、产品洞察、技术动态、个人研究记录和技术地图整理到同一界面，帮助研究者从大量信号中快速判断：哪些方向正在变化、哪些论文值得深入、哪些开源项目已经形成实现基础。

项目默认使用明亮、通透的浅色界面，同时保留完整暗色主题。界面、轨道式研究入口、技术地图和论文时间线均由项目自身实现，不依赖外部 CDN。

---

## 快速开始

需要 [Node.js 24](https://nodejs.org/) 或更新版本。

```powershell
git clone https://github.com/geekchen007/MultilingualAI-Hub.git
cd MultilingualAI-Hub
npm install
npm start
```

打开 <http://127.0.0.1:4173>。终端按 `Ctrl+C` 停止服务；Windows 下也可以双击 `启动网站.cmd`。

端口被占用时：

```powershell
$env:PORT = '4174'
npm start
```

> 请通过本地 HTTP 服务访问，不要直接双击 `index.html`。浏览器需要 HTTP 才能加载 ES 模块、归档和实时事件流。

## 可以做什么

| 目标 | 入口 | 说明 |
| :--- | :--- | :--- |
| **观察整体趋势** | 总览 | 固定左侧导航、全球多语言研究总览、今日五条信号、八类研究方向 |
| **追踪产品与行业动态** | 热点新闻 | 汇总 Hub 归档新闻、公开产品和本地调研记录 |
| **比较全站信号强度** | 完整热点榜 | 用透明综合热度排列论文、项目与新闻，并提供前三名领奖台 |
| **深入某个方向** | 研究方向 | 查看该方向的技术地图、代表工作演进、五大挑战和论文基准表 |
| **找论文与代码** | 论文 / 开源项目 | 按关键词、方向、来源、代码可用性和多种排序筛选 |
| **离线阅读** | 收藏 / 已读 / 笔记 / 回收站 | 阅读状态与笔记保存在本地服务中，不依赖云端账号 |
| **查看个人研究沉淀** | 技术博客 / 本地阅读 | 浏览长篇综述、专题文章和从本地研究归档中筛出的公开论文 |
| **使用其他系统消费数据** | `/archive` | 直接获得站点当前使用的规范化 JSON 内容归档 |

## 八个研究方向

| ID | 方向 | 关注重点 |
| :--- | :--- | :--- |
| `omni` | 流式全双工 OMNI | 并行听说、话轮控制、打断、音视频同步与交互评测 |
| `llm` | 多语言 LLM | 多语基座、语料配比、指令适配、分词成本与区域知识 |
| `asr` | 多语言 ASR | 方言、口音、码切换、低资源语言、流式转写与幻觉 |
| `tts` | 多语言 TTS | 零样本克隆、跨语种韵律、流式合成、自然度与稳定性 |
| `speech` | Live Translate | 语音到文本/语音翻译、同传策略、延迟、回退与实体保真 |
| `text` | 文本翻译 | 文档级上下文、术语约束、质量估计与多语翻译模型 |
| `image` | 图像翻译 | OCR、阅读顺序、版面保持、图内重绘与视觉翻译评测 |
| `edit` | 多语言图像编辑 | 字形与场景文字编辑、局部重绘、背景保持和多轮退化 |

方向规则定义在 [`core.mjs`](core.mjs)，研究演进、挑战与基准数据定义在 [`research.mjs`](research.mjs)。

## 热点新闻与完整热点榜

热点新闻同时接收：

- Multimodal AI HOT Hub 归档中的新闻；
- 来源明确的公开产品发布；
- 本项目基于本地 ChatGPT「终端出海&产品洞察」调研整理的产品记录。

完整热点榜不伪造外部“全网热度”。它根据归档内可验证的数据计算 **LinguaScope 综合热度**：

```text
综合热度 =
  时间新鲜度
  + 研究方向交叉度
  + 本地证据出现次数
  + 来源丰富度
  + GitHub Stars
  + 元数据完整度
```

相同分数保持输入顺序；来源缺失、日期缺失和指标未采集不会被补造成新事实。

## 技术地图

每个研究方向都有两类研究资产：

1. **技术地图概览**：输入、理解/建模、生成或决策、验证四层能力链，加上三条选型与验证关注点。
2. **代表工作时间轴**：按年份展开的主要技术路线、论文节点和方向性总结。

所有方向均提供可编辑 Excalidraw、SVG 和 JPEG：

```text
docs/technical-maps/
├─ asr.excalidraw
├─ asr-timeline.excalidraw
├─ edit.excalidraw
├─ edit-timeline.excalidraw
├─ ...
└─ overview-contact-sheet.jpeg
```

生成技术地图与时间线源文件：

```powershell
npm run export:maps -- edit
node scripts/export-technical-maps.mjs --timelines edit
```

省略方向 ID 可重建全部方向。

## 本地归档与实时同步

`data/content.json` 是前台的唯一事实来源。服务端使用文件内容哈希生成 revision，行为如下：

```text
归档文件变化
    ↓
ContentStore 计算内容哈希
    ↓
SSE /api/events 广播新 revision
    ↓
已打开页面立即重新拉取并渲染
```

每 30 秒轮询只在 SSE 断线时兜底。归档写入建议采用临时文件加原子替换；外部工具短时间写出的半份 JSON 会被忽略。

直接查看最新归档：

```text
http://127.0.0.1:4173/archive
```

## 数据来源

| 数据 | 文件 | 说明 |
| :--- | :--- | :--- |
| 站点统一内容 | `data/content.json` | 论文、项目、新闻和本地研究记录 |
| 本地阅读论文 | `data/local-papers.json` | 经官方元数据核对的论文 |
| 在线论文 | `data/online-papers.json` | 自动公开更新与精选论文缓存 |
| 项目指标 | `data/project-metadata.json` | GitHub Stars、Forks、许可证与活跃度 |
| 项目解读 | `data/project-insights.json` | 对公开仓库的人工摘要与限制 |
| 出海产品 | `data/overseas-products.json` | 本地 ChatGPT 调研中的公开产品与官方链接 |
| 技术博客 | `data/blog-posts.json` | 长篇综述与专题文章 |
| 基准数据 | `data/leaderboards.json` | 论文榜单快照 |

主要数据来源包括 [Multimodal AI HOT](https://mmaihot.com)、arXiv、ACL Anthology、OpenReview、公开 GitHub 仓库，以及用户明确授权的本地研究归档。

## 数据更新

### 从 Multimodal AI HOT Hub 重建站点内容

```powershell
npm run import:data
```

脚本会合并 Hub 归档、在线论文、项目指标、本地阅读论文和出海产品。它可以识别多语言图像编辑、图像翻译、图像生成等不同任务，避免把普通图像生成误放进翻译或编辑。

指定另一个同结构的本地 Hub 仓库：

```powershell
node scripts/import-data.mjs D:\path\to\MultimodalAIHot-Hub
```

### 刷新出海调研产品

```powershell
npm run import:overseas
```

产品记录保存在 `data/overseas-products.json`，只包含公开产品名、官方链接、可公开摘要与研究方向，不包含聊天原文、内部推理或本地路径。

### 从 Codex / ChatGPT 与本地笔记提取论文

```powershell
npm run import:history
```

流程为：

1. 扫描配置的本地会话、压缩会话、笔记与 ChatGPT 导出；
2. 只读取用户和助手的可见文字；
3. 统一 arXiv、ACL、OpenReview、DOI 等论文入口；
4. 获取公开官方元数据并按论文题名与摘要分类；
5. 核对后合并到站点。

配置入口示例：

```json
{
  "sessionRoots": ["C:/Users/YOUR_USERNAME/.codex/sessions"],
  "noteRoots": ["C:/Users/YOUR_USERNAME/Documents/Obsidian Vault"],
  "chatgptExports": ["C:/path/to/conversations.json"]
}
```

实际本地配置保存在 `.local/history-config.json`，不会进入 Git。

### 同步在线来源与项目指标

```powershell
npm run sync
npm run enrich:projects
```

### 导出公开静态站点

```powershell
npm run export:public
```

公开版本输出到 `.local/public-site`，只包含适合公开的 Hub 与在线来源条目；个人笔记、完整路径和本地来源映射不会进入导出结果。

### KUN推荐与置顶

仓库所有者登录 GitHub 后，打开 [公开站发布工作流](https://github.com/geekchen007/MultilingualAI-Hub/actions/workflows/public-archive.yml)，选择 **Run workflow**，分支用 `main`。`action` 选择 `pin` 或 `unpin`，在 `target` 填写已公开条目的原文链接或归档 ID。执行成功后，「KUN推荐」页和首页顶部会向所有访客展示同一份推荐列表。

置顶顺序记录在 `data/public-pins.json`，最近置顶的排在最前。再次置顶可把条目移到首位。定时采集会保留仍有有效链接的置顶条目。

### 站内内容管理

管理页按「全部内容、论文、项目、新闻、KUN推荐」分区展示，每个分区显示条目数并支持分批加载，顶部检索会跨分区筛选。管理服务支持检索论文、项目和新闻，修改标题、摘要、发布日期及原文链接，删除条目，以及推荐置顶。删除会从公开站移除条目，并阻止后续采集重新发布同一来源的条目。编辑和删除记录存放在 `data/public-editorial.json`。提交会进入现有的 GitHub Pages 发布流程。

1. 在 GitHub 创建一个 GitHub App，只安装到 `geekchen007/MultilingualAI-Hub`。将仓库的 **Contents** 权限设为 **Read and write**，关闭 webhooks，并将用户授权回调设为管理服务的 `/oauth/callback` 地址。
2. 在支持 Node.js 24 的服务上运行 `npm run start:admin`。在托管服务的环境变量中配置 `ADMIN_ORIGIN`、`ADMIN_GITHUB_CLIENT_ID` 和 `ADMIN_GITHUB_CLIENT_SECRET`。`ADMIN_ORIGIN` 填管理服务的 HTTPS 地址。服务使用托管环境的 `PORT`，默认端口为 `4174`。
3. 在 GitHub 仓库的 Actions 变量中设置 `PUBLIC_ADMIN_URL` 为同一 HTTPS 地址，再运行一次公开站发布工作流。「KUN推荐」页会出现「管理员登录」入口。

管理员身份以仓库所有者的 GitHub 用户 ID 核验。客户端密钥只配置在管理服务中。管理服务重启后需要重新登录。

当前管理服务部署在 Railway，地址为 <https://multilingualai-hub-admin-production.up.railway.app>。新建 Railway 服务时选择本仓库，并采用 `render.yaml` 中的构建、启动和健康检查设置；服务需要配置 `ADMIN_ORIGIN`、`ADMIN_GITHUB_CLIENT_ID` 和 `ADMIN_GITHUB_CLIENT_SECRET`。GitHub App 的用户授权回调地址填写为 `<管理服务地址>/oauth/callback`。内容编辑提交只会触发公开站发布，不会重启管理服务。

## 命令一览

| 命令 | 用途 |
| :--- | :--- |
| `npm start` | 启动本地站点 |
| `npm test` | 运行 Node.js 自动化测试 |
| `npm run import:data` | 重建并合并站点内容归档 |
| `npm run import:overseas` | 幂等刷新本地 ChatGPT 出海产品调研 |
| `npm run import:history` | 从本地研究记录提取公开论文 |
| `npm run sync` | 同步在线公开来源 |
| `npm run enrich:projects` | 更新开源项目指标 |
| `npm run export:maps` | 生成技术地图 Excalidraw 与 SVG |
| `npm run export:public` | 导出公开静态站点 |

## 隐私与数据边界

- `.local/`、`.superpowers/`、`node_modules/` 和 Python 缓存不会进入 Git。
- 原始 ChatGPT 对话、内部推理、工具调用输出和本地完整路径不会出现在前台归档。
- 本地来源使用不可反推的短哈希编号；公开页面只显示编号或明确来源名。
- 元数据核对只确认题名、作者、日期和链接，不代表论文结论或项目代码已经验证。
- 站点默认仅监听 `127.0.0.1`，不向公网直接提供本地状态接口。

## 项目结构

```text
MultilingualAI-Hub/
├─ index.html                 前台入口
├─ app.mjs                    页面渲染、路由与交互
├─ community.html             社区研究页面
├─ styles.css                 基础样式
├─ observatory.css            深海声呐暗色主题与组件
├─ atmosphere.css             浅色大气层主题与首页表现
├─ research.mjs               八方向演进、挑战与基准
├─ technical-maps.mjs         八方向技术地图
├─ content-store.mjs          归档哈希与 revision
├─ live-client.mjs            SSE 客户端订阅
├─ server.mjs                 本地 HTTP 服务与公开文件白名单
├─ data/                      内容、来源与指标归档
├─ docs/                      设计、验证及 Excalidraw 地图
├─ scripts/                   导入、同步、导出与基准脚本
├─ tests/                     自动化测试
└─ vendor/marked.mjs          本地 Markdown 渲染依赖
```

## 测试

```powershell
npm test
```

测试覆盖分类、去重、搜索、热度榜、本地状态持久化、归档实时同步、SSE、多语言词条、技术地图、研究方向时间线和公开数据隐私检查。

Python 基准同步脚本另有 unittest：

```powershell
python -m unittest tests/test_sync_benchmarks.py
```

## 设计参考

- [Multimodal AI HOT](https://mmaihot.com)
- [RowanSu/MultimodalAIHot-Hub](https://github.com/RowanSu/MultimodalAIHot-Hub)

本项目借鉴其“归档是事实来源、公开内容可追踪、数据与展示分层”的设计原则，但保留独立的界面、分类、研究档案和本地工作流。

## 来源与许可

Hub 原始导读与摘录遵循其保留的 CC BY-NC 4.0 许可；论文、项目、新闻和图片归各自权利人所有。原始许可与声明保存在：

- [`data/SOURCE-LICENSE.txt`](data/SOURCE-LICENSE.txt)
- [`data/SOURCE-NOTICE.md`](data/SOURCE-NOTICE.md)

本项目界面、交互、研究整理脚本与新增分析内容为独立实现。
