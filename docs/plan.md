# 多语言智能情报站实现计划

目标：在独立文件夹交付可直接本地运行的六方向情报站。
架构：静态 HTML/CSS、浏览器 ES modules、Node 原生静态服务器；本地归档生成 JSON 数据，浏览器存储收藏。
技术栈：Node.js 24，HTML5，CSS，JavaScript，无第三方运行依赖。

- [x] 数据与筛选：scripts/import-data.mjs 从 daily-papers 和 daily 归档提取匹配条目；src/core.mjs 提供分类、检索和 BibTeX 导出。tests/core.test.mjs 验证组合查询、去重、日期和转义。运行 node --test。
- [x] 界面：index.html、styles.css、app.mjs 实现总览、论文、项目、动态、收藏、方向导航、排序、复制引用与 JSON 导出；空数据给出明确提示。
- [x] 本地运行：server.mjs 仅监听 127.0.0.1，限制静态文件访问范围；package.json 提供 start、test、import:data 命令。
- [x] 交付与检查：README.md 说明启动、数据许可和更新；保留来源 LICENSE 与 NOTICE；运行 npm test、语法检查、HTTP 检查与桌面/移动浏览器交互检查。

保留日期类型与原始链接；未核验本地归档中的事实，不虚构补充条目。首版不启动采集任务，不发布到外网。



