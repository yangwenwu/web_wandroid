# WanAndroid · 探索 Android 宇宙

独立制作的中文开发者网站，内容来自 [玩 Android 首页](https://www.wanandroid.com/index) 与 [开放 API](https://www.wanandroid.com/blog/show/2)。文章在新标签打开原站，本站不保存文章正文。

## 本地启动

Windows 双击 **start.cmd**，自动打开 http://127.0.0.1:4187/ 。初次启动时保持命令窗口运行，按 Ctrl+C 关闭服务。再次双击会打开已经运行的站点。需要 Node.js 20 或更高版本，不依赖 npm 包。启动器优先使用 PATH 里的 Node.js，也会尝试当前用户的 Codex 内置运行时。

其他环境可在项目根目录运行 `node server.mjs`。如果端口被占用，在 PowerShell 中执行 `$env:PORT = 4290` 后再启动即可。

直接打开 dist/index.html 也可阅读推荐和本地快照。在线搜索、分类详情、完整分页需要运行服务。离线时搜索只匹配快照中的标题、作者和标签。

## 功能与数据

- 推荐页为人工选编的公开文章，最新文章、技术周刊、搜索、分类、项目、广场和问答均接入玩 Android。知识体系支持本地筛选和二级分类，学习路线关联对应章节，工具和导航打开外部资源。
- 按 / 快捷搜索，Esc 关闭。列表与网格、主题、收藏、最近搜索使用当前浏览器的 localStorage。不同浏览器、主机名和端口的记录相互独立，未接入账户同步。
- dist/ 内为直接可编辑的 HTML、CSS、JS 和静态资源。editors.js 保存推荐，snapshot.js 保存公开接口快照，icons.js 使用 Lucide 图标，许可见 assets/LUCIDE-LICENSE.txt。
- server.mjs 仅监听回环地址。wan.mjs 通过固定路由访问 HTTPS 接口，处理不同页码起点、搜索表单和字段映射。成功响应缓存三分钟。使用 `node snapshot.mjs` 更新快照。
- 在服务运行时执行 `node verify.mjs` 检查静态资源、搜索、知识体系、项目和分页数据。需要能访问 wanandroid.com。
- 插画与封面来源见 ARTWORK.md。

