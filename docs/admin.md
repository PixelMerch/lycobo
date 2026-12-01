# Lycobo 管理后台

从原 `lycobo-admin` 仓库迁入 `apps/admin`。React/Vite 界面在 `src/web`，Hono API 在 `src/server`。后台使用现有管理员账户、会话、Casbin 角色和按钮权限，以及主仓迁移中的模型配置和审计表。企业客户的管理员会话与后台员工会话分别校验。

已接入真实数据的页面包括管理员、角色、菜单和模型服务配置。首页统计、业务任务和账务仍沿用原来的演示数据，现有模型连通检查只请求模型列表。后台的界面规范见[管理后台设计](../apps/admin/DESIGN.md)。

## 本地开发

在主仓根目录安装依赖。运行 `pnpm --filter @lycoboai/admin dev:api` 和 `pnpm --filter @lycoboai/admin dev:web`，访问 `http://127.0.0.1:5174`。前端通过 Vite 同源代理访问 3001 端口的 Hono API。

需要真实登录时，将 [环境配置示例](../apps/admin/.env.example) 复制为 `apps/admin/.env`，为 `DATABASE_URL` 配置已执行主仓迁移的隔离开发库。使用临时环境变量 `ADMIN_ACCOUNT` 和 `ADMIN_PASSWORD` 执行 `pnpm --filter @lycoboai/admin db:bootstrap`。脚本只用于本地库，初始化账号或重置已有账号密码时会撤销该账号的旧会话。测试用例执行 `pnpm exec vitest run apps/admin/tests`。PostgreSQL 集成测试额外要求 `ALLOW_LOCAL_ADMIN_INTEGRATION=true` 和 loopback 数据库连接，会在临时库运行主仓迁移。

## Docker 启动

运行 `docker compose up --build` 启动主站和管理后台。后台容器 `admin` 同时启动 Vite 和 Hono，通过 `http://127.0.0.1:8082` 提供页面和同源 API，数据库使用 Compose 的 `postgres` 服务。单独运行后台可用 `docker compose up admin`，查看日志可用 `docker compose logs -f admin`。

首次启动或迁移版本更新时，先在本地开发库执行主仓迁移。

```sh
docker compose up -d --wait postgres
docker compose run --build --rm --no-deps \
  -e DATABASE_URL=postgresql://lycoboai:local_dev_only@postgres:5432/lycoboai \
  admin pnpm db:migrate
```

用已有本地管理员账号登录。首次需要创建账号时，在宿主机设置临时的 `ADMIN_ACCOUNT` 和 `ADMIN_PASSWORD` 后执行：

```sh
docker compose exec -e ADMIN_ACCOUNT -e ADMIN_PASSWORD \
  -e DATABASE_URL=postgresql://lycoboai:local_dev_only@postgres:5432/lycoboai \
  admin pnpm --filter @lycoboai/admin db:bootstrap
```

Docker 模式读取仓库根目录 `.env` 的本地 `MODEL_CREDENTIAL_SECRET`，用于读取或更新已加密的模型配置。模型 Logo 上传需要单独配置本地测试存储，见上面的宿主机开发方式。

## 独立构建与部署

本地执行 `pnpm build:admin` 和 `pnpm cf:build:admin` 构建前端并验证 Worker 打包。部署配置为 [wrangler.admin.jsonc](../wrangler.admin.jsonc)。后台、主站和图片消费者使用各自的 Worker 配置和版本。

上线时在成功通过 CI 的 `main` 上手动运行 [Deploy Admin](../.github/workflows/deploy-admin.yml)，只发布 `lycobo-admin` Worker。使用 `cloudflare-admin-production` 环境，配置 `CLOUDFLARE_API_TOKEN` 和与生产生图服务一致的 `MODEL_CREDENTIAL_SECRET`。首次上线需确认 `admin.lycobo.com` 所属 Cloudflare 区域，准备专用 `lycobo-admin-model-logos` 桶并核对 Hyperdrive 缓存已关闭、目标数据库的既有迁移已就绪。已有管理员账户沿用同一数据库的数据，首次启用账户需通过受控的生产数据库管理流程。后台发布流程检查 `/api/health/ready`，回滚针对后台 Worker 的历史版本。

模型 Logo 经已认证上传接口校验、缩小和转成 WebP，存放在专用 R2 桶，由后台域名的固定 `/model-logos/` 路径公开读取。改用独立 Worker 前已有的外部 Logo 仍由原地址供主站读取。生产密钥通过 Cloudflare Secrets 传入，切换部署环境前须核对旧密文可由同一密钥解密。
