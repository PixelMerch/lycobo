# 官网与工作台域名

- `lycobo.com` 的公开页面由 [Astro 官网](../apps/site) 在构建时生成 HTML。根路径提供英文首页，规范地址为 `/en`。中英文页面使用 `/en` 和 `/zh-CN` 前缀，各自拥有规范网址和交叉语言标注。站点地图仅包含规范公开地址。
- `app.lycobo.com` 由现有 `lycobo` Worker 提供 React/Vite 工作台和同域 API，不再保留旧版 React 落地页。官网「登录」使用工作台的登录页，「开始创作」直接打开工具地址；工作台根路径 `/:locale` 自动跳转到最近使用的工具，关闭登录页、退出登录以及品牌/价格/FAQ 入口统一回到官网（本地开发 `http://localhost:8081`，生产 `https://lycobo.com`）。工作台使用原有登录回跳校验保留任务链接的路径、查询参数和页面定位。会话 Cookie 属于登录域名，已有主域会话在首次进入工作台子域时需要重新登录。
- 官网与工作台共用 [政策文案](../packages/site-content)。原 `/en/privacy`、`/en/terms` 继续公开访问，供 Google 品牌验证读取。
- [官网 Worker](../wrangler.site.jsonc) 使用主域 Worker 路由覆盖同名 Custom Domain。它通过服务绑定转发现有 `/api/*`、`/images/*`、Skill 文件和品牌资源，原请求及响应直接由工作台 Worker 处理。原任务记录及其它工作台页面用 307 跳转，并保留查询参数。旧支付回调页继续在原域名响应，方便已经打开的支付窗口完成回跳。

## 本地开发与验证

Astro 首页依次展示首屏轮播、平台标志、主图演示、商品与家纺展板、能力数据、三行作品墙、创作入口和青绿页脚。首屏的电商素材图和视频广告共用 Lycobo 主题绿，标题、说明和操作居中。桌面每组四张素材环绕文案，手机将素材放在文案下方。电商素材图以沙色冲锋衣的平铺图与模特成片展示商品主图工作流，入口直达工作台。视频广告以竖版概念图搭配商品画面并标明即将推出。价格和常见问题有各自的公开页面。官网展示图由 [Astro 公共目录](../apps/site/public/home) 独立提供。

首屏与商品图片演示之间以 [Logo Loop](https://www.reactbits.dev/animations/logo-loop) 的方式循环展示十个电商平台标志，标志用于识别卖家的常见销售渠道。标志按视觉大小对齐并保留原比例，相邻标志按图形边缘等距排列，循环接缝使用同样的间距。滚动在可见范围内持续，鼠标悬停和键盘操作均不改变滚动状态。启用系统减少动态效果时静态展示全部标志。

主图演示在一张深色展板上用占位图展示参考原图、商品主图与场景图。桌面以中央主图为重点，手机沿左上到右下排布三张图。三张图随滚动错开展开，启用减少动态效果时直接显示。展板下方提供「制作商品主图」按钮，商品套图集中在之后的商品展板。

首页顶栏与 Lycobo 工作台使用一致的中英文工具名称。商品图片和家纺裂变分类下的链接直达工作台对应工具，灵感库和创作指南进入工作台域名的公开页面，价格和 FAQ 进入官网对应语言的静态页面。桌面支持悬停与键盘展开，手机在折叠菜单内按类别展开。菜单使用半透明磨砂，随首屏配色和顶栏深色状态切换。语言选项之间留 4px，分开当前项和悬停项的高亮。账户入口使用工作台域名的登录页。

首屏和商品／家纺展板在原有底色上叠加 [Dot Field](https://www.reactbits.dev/backgrounds/dot-field)。细灰点随鼠标移动略微放大和偏转，颜色与静止时一致，移出后平滑复位。初始顶栏透明，透出首屏的主题绿和点阵，进入深色区块后切换为深色顶栏。圆点稳定、区块离开可见范围、首屏被覆盖或标签页转入后台时停止绘制。触屏保留静态点阵。浏览器不支持 WebGL 2 或用户启用减少动态效果时，显示静态圆点底纹。

首屏素材参考 [Flex Carousel](https://reactbits.dev/components/flex-carousel) 的横滑和边缘收拢，以 Astro 原生滑轨实现。切换时标题轻微上移入场，说明和按钮同步淡入。首屏轮播会在鼠标停留、触屏拖动、键盘焦点进入或离开可视区时暂停，用户点选、拖动或用方向键切换后保留当前类别。

首页打开时，电商首屏的四张素材在半秒内错峰入场。下滚的前 76–150px 内，左侧冲锋衣平铺图向侧下方让开，模特图放大并收正，右侧两张素材轻移，回滚时按同一进度复位。手机缩小位移和放大幅度。标题与操作的位置独立于图像滚动进度，深色内容区随后覆盖首屏。启用减少动态效果时，四张素材直接静态呈现。商品与家纺展板在进入时从最大 1260px、40px 圆角展开到通栏，离开时收回，宽度与圆角切换采用录制中的 700ms 曲线，内部排版保持原宽度。原图与成片的对照线跟随滚动，卡片进入阅读区后播放一次入场动效。

作品墙使用录制中的三条连续横移轨道，桌面速度约为每秒 30 CSS 像素。可以暂停，离开可视区会停住。开启减少动态效果时，作品墙可横向浏览，首屏轮播也可手动切换。

```sh
pnpm --filter @lycoboai/site dev
pnpm --filter @lycoboai/site typecheck
pnpm --filter @lycoboai/site build
pnpm exec wrangler deploy --config wrangler.site.jsonc --dry-run
```

发布前检查首页、政策页、站点地图与抓取规则的首个 HTTP 响应。核对不存在的官网地址返回 404，旧任务记录的查询参数完整，豆包 MCP 保留原有响应和鉴权行为。MCP 验收可使用只读 `tools/list`，不提交付费任务。

### Meshy 录制回放

Astro 本地开发的 [Meshy 预览入口](http://localhost:4321/meshy) 会打开独立的 `meshy.localhost`。回放直接读取 PageTake 导出的 HTML、素材及浏览器脚本，保留原始资源路径。默认读取同级项目 `../page-take/recordings/meshy/source`，也可用 `MESHY_RECORDING_DIR` 指定包含 `serve.mjs` 的目录。

Docker 已启动时，用以下命令为官网服务挂载录制目录。

```sh
docker compose -f compose.yaml -f compose.meshy.yaml up -d --no-deps site
```

录制回放仅在 Astro 开发环境启用。作品墙中未录下文件的封面和部分轮播图、标志会读取 Meshy 的公开图片 CDN。回放范围为录制的首页与本地可用状态，账号、真实生成及未录制的页面没有后端服务。

## 上线顺序

1. 在 Supabase 增加 `https://app.lycobo.com/api/v1/auth/oauth/callback`，保留原主域条目。现有 Google OAuth 客户端仍通过同一个 Supabase Auth 回调。把 `app.lycobo.com` 加入对应 Turnstile 站点，核对应用域名的 API 边缘限流和支付允许的回跳地址。
2. 通过现行主站发布流程部署工作台 Worker，确认 `app.lycobo.com` 的健康接口、Google 登录、验证码、原任务记录和媒体访问。旧主域此时继续由工作台 Worker 服务。
3. 在 GitHub Actions 手动运行 **Deploy Lycobo Site**，部署 Astro 官网并启用主域路由。此工作流只部署官网 Worker。再确认中英文官网、品牌审核地址、旧任务链接和 MCP 入口，最后在已验证的 Search Console 域名资源提交 `https://lycobo.com/sitemap.xml`。

官网回滚可重新部署上个已验收的官网版本。首次切换如需立刻恢复原主域入口，可解除 `lycobo.com/*` 的官网 Worker 路由，由原 `lycobo` Custom Domain 恢复服务。
