# Lycobo 官网与工作台发布交接

本次代码集成到 `dev`。推送只触发 CI。后续发布需要获授权后走 [发布流程](releasing.md)；本次交接阶段不切换生产流量。

## 代码与发布范围

| 范围                   | 代码                                                                                                                                                    | 发布单元                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 公共官网               | `apps/site` 的 Astro 首页、价格卡、创作指南、FAQ、政策、导航和视频演示。购买链接在新标签页保留所选档位和报价。                                          | `wrangler.site.jsonc` → `lycobo-site`，接管 `lycobo.com/*`     |
| 工作台和结账           | `apps/web` 的登录、独立购买页、充值弹框、支付回跳、灵感库和主图制作封面。 `apps/api` 校验买家和套餐，并按受信任的请求来源生成 Creem 成功 URL。          | `wrangler.jsonc` → `lycobo`，工作台使用 `app.lycobo.com`       |
| 共享素材与样式         | `packages/site-content` 的价格估算、公用滚动条和配色、首页示例与 R2 摄影素材清单，随各自消费者构建。                                                    | 官网和工作台                                                   |
| 生产素材               | `packages/db/migrations/0061_media_site_assets.sql` 登记公开图片。已应用生产迁移，31 个对象位于 `lycobo-site-assets/site-20261202/`，含 10 个灵感示例。 | R2 与 PostgreSQL 已就绪；发布前只做读核验                      |
| 已上线的提示词计费修复 | `dev` 同步了 `main` 的 #154 和迁移 `0060`，保留购买积分扣费与退款恢复逻辑。                                                                             | 原有主站、图片 Worker 和 PostgreSQL，通过正常 Release 顺序发布 |

## 域名与上线顺序

1. **核对域名现状。** 2026-12-02 使用 ego-browser 请求工作台健康接口时连接中断，公共 DNS 对 `app.lycobo.com` 返回 `NXDOMAIN`，Cloudflare 的 Worker Custom Domains 中也没有该主机名。主域健康接口响应 200。本轮只检查配置和解析，生产绑定留到获授权的上线步骤。
2. **准备认证和支付。** 按 [官网上线顺序](public-site.md#上线顺序) 配置 Supabase 的两个 OAuth 回调地址、Turnstile 主机名和边缘限流。核对 `AUTH_TRUSTED_ORIGINS` 同时包含两个 HTTPS 域名。若 Creem 商家配置限制回跳来源，允许这两个域名，并保留已创建收银台使用的旧回调。检查 `BILLING_PRODUCTS` 活动档及常规档的商品映射、活动结束时间和既有验签 Webhook。
3. **先发布工作台。** `dev` 合入 `main` 且 CI 通过后，按 Release 工作流部署 `lycobo`。仓库的 [Worker 配置](../wrangler.jsonc) 已把 `app.lycobo.com` 声明为 Custom Domain。部署后在 Cloudflare Workers → `lycobo` → Settings → Domains & Routes 确认绑定、DNS 和证书。如果绑定未创建，在同一个 Worker 上添加 Custom Domain，交由 Cloudflare 管理 DNS 和 TLS。保留现有主域及媒体域名。验收 `app.lycobo.com` 的健康接口、工作台、登录和 Creem 回跳路由，等这些入口可用后再切官网。
4. **再发布官网。** 在通过 CI 的 `main` 上手动运行 **Deploy Lycobo Site**。验收中英文首页、主域旧路径跳转、政策页、主域支付回跳和媒体 URL。在数据库里核对 `media_site_assets` 的本批记录为 31 条，其中 10 条为灵感示例。已应用的 `0060`、`0061` 和已核验的 R2 对象无需重复写入。
5. **保留回滚点。** 记录两个 Worker 的变更前版本。若首次切换导致旧入口失效，按 [官网回滚](public-site.md#上线顺序) 恢复主域流量；R2 版本和追加迁移按既有发布规则保留。

## 回跳验收

| 入口                           | 预期结果                                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 工作台已有会话，官网选可售档位 | 在新标签页打开对应 Creem 收银台，成功回到 `lycobo.com/{locale}#pricing`。                                                                 |
| 工作台无会话                   | 在 `app.lycobo.com/{locale}/checkout/buy?pack=…` 续接所选档位，登录后自动按原报价续接，价格有变化时显示当前售价。付款后仍回到官网价格区。 |
| 工作台充值弹框                 | 独立窗口打开 Creem。回跳页与工作台都在 `app.lycobo.com`，原标签页收到通知后刷新余额，支付窗口关闭，原草稿与上传状态留在原标签页。         |
| 已关闭原标签页或窗口消息不可用 | 支付窗口通过允许的站内路径返回，支持从回跳页手动返回。                                                                                    |
| 到账确认                       | 核对验签 Webhook、订单和积分。浏览器回页只负责导航及刷新；回跳和到账可能先后发生。                                                        |

本轮可用本地测试和受控回跳 URL 验证路由与来源；真实付款和正式渠道到账在隔离验收环境或另获授权后执行。 [Creem 创建收银台](https://docs.creem.io/api-reference/endpoint/create-checkout) · [Cloudflare Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
