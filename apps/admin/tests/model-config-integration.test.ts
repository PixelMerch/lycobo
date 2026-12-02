import { Hono } from "hono";
import postgres from "postgres";
import { expect, it } from "vitest";
import { z } from "zod";
import { createDatabase } from "../src/server/database.js";
import { hashPassword } from "../src/server/features/auth/password.js";
import { managementProxy } from "../src/server/features/model-management.js";
import { migrateTestDatabase } from "./migrate-test-database";

it.skipIf(process.env.ALLOW_LOCAL_ADMIN_INTEGRATION !== "true")(
  "manages simple model configuration with encrypted key versions and category/reference protection",
  async () => {
    const configured = process.env.DATABASE_URL;
    if (!configured) throw new Error("LOCAL_DATABASE_REQUIRED");
    const url = new URL(configured);
    if (!["127.0.0.1", "localhost"].includes(url.hostname))
      throw new Error("LOCAL_DATABASE_REQUIRED");
    const name = `model_config_test_${crypto.randomUUID().replaceAll("-", "")}`;
    const root = postgres(url.href, { max: 1, onnotice: () => {} });
    let sql: postgres.Sql | undefined;
    let db: ReturnType<typeof createDatabase> | undefined;
    try {
      await root.unsafe(`create database "${name}"`);
      url.pathname = `/${name}`;
      sql = postgres(url.href, { max: 1, onnotice: () => {} });
      migrateTestDatabase(url.href);
      const [actor] =
        await sql`insert into admin_users(account,password_hash,is_super_admin) values ('config-admin',${await hashPassword("fixture-password")},1) returning id`;
      db = createDatabase(url.href);
      const app = new Hono().route(
        "/api",
        managementProxy({
          webOrigin: "http://localhost:8082",
          secure: false,
          identity: db.identity,
          models: db.models,
          logoStorage: {
            accepts: (url) => url.startsWith("https://logos.example.com/"),
            upload: async () => "https://logos.example.com/test.webp",
          },
          modelSecret: Buffer.alloc(32, 4).toString("base64"),
        }),
      );
      let cookie = "";
      const call = (path: string, body?: unknown) =>
        app.request(`/api/${path}`, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            Origin: "http://localhost:8082",
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
      const login = await call("admin-auth/login", {
        account: "config-admin",
        password: "fixture-password",
      });
      cookie = login.headers.get("set-cookie")?.split(";")[0] ?? "";
      const save = async (path: string, body: unknown) => {
        const r = await call(path, body);
        expect(r.status, path).toBe(200);
        return z.object({ data: z.object({ id: z.string() }) }).parse(await r.json()).data.id;
      };
      const provider = await save("model-management/providers", {
        name: "Fixture provider",
        origin: "https://example.com",
        enabled: true,
        apiKey: "fixture-key-original",
      });
      const other = await save("model-management/providers", {
        name: "Other provider",
        origin: "https://other.example.com",
        enabled: true,
        apiKey: "fixture-key-other",
      });
      const presentationModel = await save("model-management/catalog", {
        name: "Presentation fixture",
        code: "presentation-fixture",
        category: "image",
        enabled: false,
        description: "后台可编辑介绍",
        capabilitySummary: "后台可编辑能力说明",
      });
      const [presentation] =
        await sql`select description,capability_summary from model_catalog where id=${presentationModel}`;
      expect(presentation?.description).toBe("后台可编辑介绍");
      expect(presentation?.capability_summary).toBe("后台可编辑能力说明");
      await save(`model-management/catalog/${presentationModel}`, {
        name: "Presentation fixture",
        category: "image",
        enabled: false,
      });
      expect(
        (await sql`select description from model_catalog where id=${presentationModel}`)[0]
          ?.description,
      ).toBe("后台可编辑介绍");
      await save(`model-management/catalog/${presentationModel}`, {
        name: "Presentation fixture",
        category: "image",
        enabled: false,
        description: "",
        capabilitySummary: "",
      });
      expect(
        (
          await sql`select description,capability_summary from model_catalog where id=${presentationModel}`
        )[0],
      ).toMatchObject({ description: "", capability_summary: "" });
      expect(
        (
          await call(`model-management/catalog/${presentationModel}`, {
            name: "Presentation fixture",
            category: "image",
            enabled: false,
            description: "x".repeat(161),
          })
        ).status,
      ).toBe(400);
      await call(`model-management/catalog/${presentationModel}/delete`, {});
      const ordering = [];
      for (const [code, category] of [
        ["order-a", "image"],
        ["order-b", "music"],
        ["order-c", "image"],
      ]) {
        ordering.push(
          await save("model-management/catalog", {
            code,
            name: code,
            category,
            enabled: false,
          }),
        );
      }
      const [orderA, orderB, orderC] = ordering;
      expect(
        (
          await call("model-management/catalog/reorder", {
            ids: [orderC, orderA],
          })
        ).status,
      ).toBe(200);
      const ordered =
        await sql`select id from model_catalog where id in ${sql(ordering)} order by sort_order,created_at,code`;
      expect(ordered.map((row) => row.id)).toEqual([orderC, orderB, orderA]);
      expect(
        (
          await call("model-management/catalog/reorder", {
            ids: [orderC, crypto.randomUUID()],
          })
        ).status,
      ).toBe(409);
      expect(
        (
          await call("model-management/catalog/reorder", {
            ids: [orderC, orderC],
          })
        ).status,
      ).toBe(400);
      expect(
        (
          await sql`select id from model_catalog where id in ${sql(ordering)} order by sort_order,created_at,code`
        ).map((row) => row.id),
      ).toEqual([orderC, orderB, orderA]);
      for (const id of ordering) await call(`model-management/catalog/${id}/delete`, {});
      const providerList = z
        .object({
          data: z.object({ providers: z.array(z.object({ id: z.string() })) }),
        })
        .parse(await (await call("model-management/")).json());
      expect(providerList.data.providers.map((p) => p.id).slice(0, 2)).toEqual([other, provider]);
      const [defaultKey] =
        await sql`select id from model_provider_keys where provider_id=${provider}`;
      const key = String(defaultKey?.id);
      expect(
        (
          await call("model-management/keys", {
            name: "Extra key",
            providerId: provider,
            apiKey: "fixture-extra-key",
            enabled: true,
          })
        ).status,
      ).toBe(403);
      const upload = new FormData();
      upload.set("file", new File(["fixture"], "logo.png", { type: "image/png" }));
      const uploadResponse = await app.request("/api/model-management/catalog/logo", {
        method: "POST",
        headers: { Origin: "http://localhost:8082", Cookie: cookie },
        body: upload,
      });
      expect(uploadResponse.status).toBe(200);
      expect(
        z.object({ data: z.object({ url: z.string() }) }).parse(await uploadResponse.json()).data
          .url,
      ).toBe("https://logos.example.com/test.webp");
      expect(
        (
          await app.request("/api/model-management/catalog/logo", {
            method: "POST",
            headers: { Cookie: cookie },
            body: new FormData(),
          })
        ).status,
      ).toBe(403);
      expect(
        (
          await app.request("/api/model-management/catalog/logo", {
            method: "POST",
            headers: { Origin: "http://localhost:8082", Cookie: cookie },
            body: new FormData(),
          })
        ).status,
      ).toBe(400);
      const logoUrl = "https://logos.example.com/test.webp";
      const music = await save("model-management/catalog", {
        code: "fixture-music",
        logoUrl,
        name: "Fixture music",
        category: "music",
        enabled: true,
      });
      expect((await sql`select logo_url from model_catalog where id=${music}`)[0]?.logo_url).toBe(
        logoUrl,
      );
      await save(`model-management/catalog/${music}`, {
        code: "fixture-music",
        name: "Fixture music",
        category: "music",
        enabled: true,
      });
      expect((await sql`select logo_url from model_catalog where id=${music}`)[0]?.logo_url).toBe(
        logoUrl,
      );
      expect(
        (
          await call(`model-management/catalog/${music}`, {
            code: "fixture-music",
            name: "Fixture music",
            category: "music",
            enabled: true,
            logoUrl: "https://other.example.com/logo.png",
          })
        ).status,
      ).toBe(400);
      await save(`model-management/catalog/${music}`, {
        code: "fixture-music",
        name: "Fixture music",
        category: "music",
        enabled: true,
        logoUrl: null,
      });
      expect(
        (await sql`select logo_url from model_catalog where id=${music}`)[0]?.logo_url,
      ).toBeNull();
      const video = await save("model-management/catalog", {
        code: "fixture-video",
        name: "Fixture video",
        category: "video",
        enabled: true,
      });
      const videoChannel = await save("model-management/channels", {
        name: "Video channel",
        providerId: provider,
        keyId: key,
        model: "fixture-video",
        upstreamModel: "video-v1",
        enabled: true,
      });
      expect(
        (
          await call("model-management/routes", {
            tool: "video",
            model: "fixture-video",
            channelId: videoChannel,
          })
        ).status,
      ).toBe(200);
      const channelInput = {
        name: "Music channel",
        providerId: provider,
        keyId: key,
        model: "fixture-music",
        upstreamModel: "music-v1",
        enabled: true,
      };
      const channel = await save("model-management/channels", channelInput);
      expect(
        (
          await call("model-management/channels", {
            ...channelInput,
            providerId: other,
          })
        ).status,
      ).toBe(409);
      expect(
        (
          await call("model-management/routes", {
            tool: "create",
            model: "fixture-music",
            channelId: channel,
          })
        ).status,
      ).toBe(409);
      expect(
        (
          await call("model-management/routes", {
            tool: "music",
            model: "fixture-music",
            channelId: channel,
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await call(`model-management/catalog/${music}`, {
            code: "fixture-music",
            name: "Changed",
            category: "video",
            enabled: true,
          })
        ).status,
      ).toBe(409);
      const [before] = await sql`select credential_id from model_provider_keys where id=${key}`;
      await save(`model-management/providers/${provider}`, {
        name: "Fixture provider",
        origin: "https://example.com",
        websiteUrl: "https://example.com/dashboard",
        apiKey: "fixture-rotated-secret",
        enabled: true,
      });
      expect(
        (await sql`select website_url from model_providers where id=${provider}`)[0]?.website_url,
      ).toBe("https://example.com/dashboard");
      await save(`model-management/providers/${provider}`, {
        name: "Fixture provider",
        origin: "https://example.com",
        enabled: true,
      });
      expect(
        (await sql`select website_url from model_providers where id=${provider}`)[0]?.website_url,
      ).toBe("https://example.com/dashboard");
      const [after] = await sql`select credential_id from model_provider_keys where id=${key}`;
      expect(before?.credential_id).not.toBe(after?.credential_id);
      expect(
        (await sql`select id from model_credentials where id=${before?.credential_id}`).length,
      ).toBe(1);
      const response = await call("model-management/");
      const text = await response.text();
      expect(text).not.toContain("fixture-music-secret");
      expect(text).not.toContain("fixture-rotated-secret");
      expect(text).not.toContain("ciphertext");
      expect(text).toContain("fixtur...cret");
      expect(text).toContain("fixture-video");
      expect((await call(`model-management/keys/${key}/delete`, {})).status).toBe(403);
      const imageChannel = await save("model-management/channels", {
        name: "Image channel",
        providerId: provider,
        model: "gpt-image-2",
        upstreamModel: "image-v1",
        enabled: true,
        resolutions: ["1K", "2K"],
        editsEnabled: true,
        maxReferences: 4,
      });
      await save(`model-management/channels/${imageChannel}`, {
        name: "Renamed image channel",
        providerId: provider,
        model: "gpt-image-2",
        upstreamModel: "image-v1",
        enabled: true,
      });
      const [image] = await sql`select settings from model_channels where id=${imageChannel}`;
      expect(image?.settings.resolutions).toEqual(["1K", "2K"]);
      expect(image?.settings.maxReferences).toBe(4);
      for (const tool of ["create", "textile-set"])
        expect(
          (
            await call("model-management/routes", {
              tool,
              model: "gpt-image-2",
              channelId: imageChannel,
            })
          ).status,
        ).toBe(200);
      expect(
        (
          await call("model-management/routes/delete", {
            tool: "create",
            model: "gpt-image-2",
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await sql`select 1 from model_routes where tool='textile-set' and channel_id=${imageChannel}`
        ).length,
      ).toBe(1);
      expect(
        (
          await call("model-management/routes/delete", {
            tool: "music",
            model: "fixture-music",
          })
        ).status,
      ).toBe(200);
      expect((await call(`model-management/channels/${channel}/delete`, {})).status).toBe(200);
      expect((await call(`model-management/catalog/${music}/delete`, {})).status).toBe(200);
      expect(
        (
          await call("model-management/routes/delete", {
            tool: "video",
            model: "fixture-video",
          })
        ).status,
      ).toBe(200);
      expect((await call(`model-management/channels/${videoChannel}/delete`, {})).status).toBe(200);
      expect((await call(`model-management/catalog/${video}/delete`, {})).status).toBe(200);
      expect((await call(`model-management/keys/${key}/delete`, {})).status).toBe(403);
      expect((await call(`model-management/providers/${other}/delete`, {})).status).toBe(200);
      const editable = await save("model-management/catalog", {
        name: "Image 2.5",
        upstreamModel: "gpt-image-2.5",
        category: "image",
        enabled: true,
      });
      const [originalModel] = await sql`select code from model_catalog where id=${editable}`;
      const internalCode = String(originalModel?.code);
      const following = await save("model-management/channels", {
        name: "Following catalog",
        providerId: provider,
        model: internalCode,
        upstreamModel: "gpt-image-2.5",
        upstreamModelsByResolution: {
          "1K": "gpt-image-2.5",
          "2K": "provider-2k",
        },
        enabled: true,
      });
      const customized = await save("model-management/channels", {
        name: "Custom provider model",
        providerId: provider,
        model: internalCode,
        upstreamModel: "provider-custom",
        enabled: true,
      });
      expect(
        (
          await call("model-management/routes", {
            tool: "create",
            model: internalCode,
            channelId: following,
          })
        ).status,
      ).toBe(200);
      await save(`model-management/catalog/${editable}`, {
        name: "Image 2.5",
        upstreamModel: "gpt-image-2.5-sunburst",
        category: "image",
        enabled: true,
      });
      const [updatedModel] =
        await sql`select code,name,upstream_model from model_catalog where id=${editable}`;
      expect(updatedModel).toMatchObject({
        code: internalCode,
        name: "Image 2.5",
        upstream_model: "gpt-image-2.5-sunburst",
      });
      const [updatedChannel] =
        await sql`select model,settings from model_channels where id=${following}`;
      expect(updatedChannel?.model).toBe(internalCode);
      expect(updatedChannel?.settings.upstreamModel).toBe("gpt-image-2.5-sunburst");
      expect(updatedChannel?.settings.upstreamModelsByResolution).toEqual({
        "1K": "gpt-image-2.5-sunburst",
        "2K": "provider-2k",
      });
      expect(
        (await sql`select settings from model_channels where id=${customized}`)[0]?.settings
          .upstreamModel,
      ).toBe("provider-custom");
      expect(
        (await sql`select channel_id from model_routes where model=${internalCode}`)[0]?.channel_id,
      ).toBe(following);
      await save(`model-management/catalog/${editable}`, {
        code: internalCode,
        name: "Image 2.5",
        category: "image",
        enabled: true,
      });
      expect(
        (await sql`select upstream_model from model_catalog where id=${editable}`)[0]
          ?.upstream_model,
      ).toBe("gpt-image-2.5-sunburst");
      const secondProvider = await save("model-management/providers", {
        name: "Second binding",
        origin: "https://second.example.com",
        websiteUrl: "https://second.example.com/",
        apiKey: "fixture-second-key",
        enabled: true,
      });
      const bindings = [
        { providerId: provider, upstreamModel: "image-a-sunburst" },
        { providerId: secondProvider, upstreamModel: "image-b-v2" },
      ];
      const bound = await save("model-management/catalog", {
        name: "Image 2.5",
        providerModels: bindings,
        category: "image",
        enabled: true,
      });
      const [boundModel] = await sql`select code,name from model_catalog where id=${bound}`;
      const channels =
        await sql`select id,provider_id,key_id,settings from model_channels where model=${boundModel?.code} order by provider_id`;
      expect(channels).toHaveLength(2);
      const channelA = channels.find((c) => c.provider_id === provider);
      const channelB = channels.find((c) => c.provider_id === secondProvider);
      expect(channelA?.key_id).toBe(key);
      expect(channelB?.key_id).not.toBe(key);
      expect(channelA?.settings.upstreamModel).toBe("image-a-sunburst");
      expect(channelB?.settings.upstreamModel).toBe("image-b-v2");
      await save(`model-management/catalog/${bound}`, {
        name: "Image 2.5",
        providerModels: [
          { ...bindings[0], providerId: provider, upstreamModel: "image-a-v3" },
          bindings[1],
        ],
        category: "image",
        enabled: true,
      });
      const updated =
        await sql`select id,settings from model_channels where model=${boundModel?.code}`;
      expect(updated.find((c) => c.id === channelA?.id)?.settings.upstreamModel).toBe("image-a-v3");
      expect(updated.find((c) => c.id === channelB?.id)?.settings.upstreamModel).toBe("image-b-v2");
      await call("model-management/routes", {
        tool: "create",
        model: boundModel?.code,
        channelId: channelA?.id,
      });
      expect(
        (
          await call(`model-management/catalog/${bound}`, {
            name: "Image 2.5",
            category: "image",
            enabled: true,
            providerModels: [bindings[1]],
          })
        ).status,
      ).toBe(409);
      expect((await sql`select 1 from model_channels where model=${boundModel?.code}`).length).toBe(
        2,
      );
      await call("model-management/routes/delete", {
        tool: "create",
        model: boundModel?.code,
      });
      await save(`model-management/catalog/${bound}`, {
        name: "Image 2.5",
        category: "image",
        enabled: true,
        providerModels: [bindings[1]],
      });
      expect((await sql`select 1 from model_channels where model=${boundModel?.code}`).length).toBe(
        1,
      );
      expect((await call(`model-management/providers/${secondProvider}/delete`, {})).status).toBe(
        409,
      );
      expect((await call(`model-management/catalog/${bound}/delete`, {})).status).toBe(200);
      expect((await sql`select 1 from model_channels where model=${boundModel?.code}`).length).toBe(
        0,
      );
      expect((await call(`model-management/providers/${secondProvider}/delete`, {})).status).toBe(
        200,
      );
      const actorId = String(actor?.id);
      const role = await db.identity.saveRole(actorId, undefined, {
        name: "Model reader",
        description: "",
        permissions: ["model-services"],
      });
      await db.identity.saveUser(actorId, undefined, {
        account: "model-reader",
        passwordHash: await hashPassword("fixture-reader"),
        enabled: true,
        roleIds: [role.id],
      });
      const readerLogin = await call("admin-auth/login", {
        account: "model-reader",
        password: "fixture-reader",
      });
      cookie = readerLogin.headers.get("set-cookie")?.split(";")[0] ?? "";
      expect((await call("model-management/")).status).toBe(200);
      const editorRole = await db.identity.saveRole(actorId, undefined, {
        name: "Catalog only",
        description: "",
        permissions: ["model-services", "model-services:catalog.save"],
      });
      await db.identity.saveUser(actorId, undefined, {
        account: "catalog-only",
        passwordHash: await hashPassword("fixture-catalog"),
        enabled: true,
        roleIds: [editorRole.id],
      });
      const editorLogin = await call("admin-auth/login", {
        account: "catalog-only",
        password: "fixture-catalog",
      });
      const readerCookie = cookie;
      cookie = editorLogin.headers.get("set-cookie")?.split(";")[0] ?? "";
      expect(
        (
          await call("model-management/catalog", {
            name: "Forbidden binding",
            providerModels: [{ providerId: provider, upstreamModel: "test-v1" }],
            category: "image",
            enabled: true,
          })
        ).status,
      ).toBe(403);
      cookie = readerCookie;

      for (const target of [
        "keys",
        "catalog/reorder",
        "catalog",
        "catalog/logo",
        "providers",
        "channels",
        "routes",
      ])
        expect((await call(`model-management/${target}`, {})).status).toBe(403);
    } finally {
      await db?.close();
      await sql?.end();
      await root.unsafe(`drop database if exists "${name}" with (force)`);
      await root.end();
    }
  },
  30000,
);
