import type postgres from "postgres";
import { z } from "zod";
import { audit } from "./model-audit";
import {
  channelInputSchema,
  imageChannelSettingsSchema,
  modelRouteInputSchema,
} from "./model-schemas.js";

/** 保存模型渠道、默认路由和受引用约束的删除操作。 */
export function channelWrites(sql: postgres.Sql) {
  return {
    async saveChannel(actor: string, existingId: string | undefined, value: unknown) {
      const input = channelInputSchema.parse(value);
      return sql.begin(async (tx) => {
        let id = existingId;
        const { model, key } = await loadChannelTarget(tx, input);
        const [old] = id
          ? await tx`select settings from model_channels where id=${id} for update`
          : [];
        if (id && !old) throw new Error("NOT_FOUND");
        const settings = channelSettings(input, model.category, old?.settings);
        if (id) {
          const routes = await tx`select tool,model from model_routes where channel_id=${id}`;
          if (routes.some((r) => r.model !== input.model)) throw new Error("CHANNEL_IN_USE");
          await tx`update model_channels set name=${input.name},provider_id=${input.providerId},key_id=${key.id},model=${input.model},settings=${tx.json(settings)},enabled=${Number(input.enabled)} where id=${id}`;
        } else {
          const [row] =
            await tx`insert into model_channels(name,provider_id,key_id,model,settings,enabled) values (${input.name},${input.providerId},${key.id},${input.model},${tx.json(settings)},${Number(input.enabled)}) returning id`;
          id = String(row?.id);
        }
        await audit(tx, actor, "channel.save", id);
        return { id };
      });
    },
    async saveRoute(actor: string, value: unknown) {
      const input = modelRouteInputSchema.parse(value);
      return sql.begin(async (tx) => {
        const [channel] =
          await tx`select c.id,c.enabled,m.category,m.enabled as model_enabled,p.enabled as provider_enabled,k.enabled as key_enabled from model_channels c join model_catalog m on m.code=c.model join model_providers p on p.id=c.provider_id left join model_provider_keys k on k.id=c.key_id where c.id=${input.channelId} and c.model=${input.model} for share of c,m,p`;
        const category = input.tool === "music" || input.tool === "video" ? input.tool : "image";
        if (!channel || channel.category !== category) throw new Error("CHANNEL_MODEL_MISMATCH");
        if (
          channel.enabled !== 1 ||
          channel.model_enabled !== 1 ||
          channel.provider_enabled !== 1 ||
          channel.key_enabled === 0
        )
          throw new Error("CHANNEL_DISABLED");
        await tx`insert into model_routes(tool,model,channel_id) values (${input.tool},${input.model},${input.channelId}) on conflict(tool,model) do update set channel_id=excluded.channel_id`;
        await audit(tx, actor, "route.save", input.channelId);
        return { saved: true };
      });
    },
    async remove(actor: string, kind: string, id: string) {
      return sql.begin(async (tx) => {
        if (kind === "providers") await removeProvider(tx, id);
        else if (kind === "catalog") await removeCatalog(tx, id);
        else if (kind === "channels") await removeChannel(tx, id);
        else throw new Error("NOT_FOUND");
        await audit(tx, actor, `${kind}.delete`, id);
        return { deleted: true };
      });
    },
    async removeRoute(actor: string, tool: string, model: string) {
      return sql.begin(async (tx) => {
        const rows =
          await tx`delete from model_routes where tool=${tool} and model=${model} returning channel_id`;
        if (!rows.length) throw new Error("NOT_FOUND");
        await audit(tx, actor, "route.delete", String(rows[0]?.channel_id));
        return { deleted: true };
      });
    },
  };
}

async function removeProvider(tx: postgres.TransactionSql, id: string) {
  const used = await tx`select 1 from model_channels where provider_id=${id} limit 1`;
  if (used.length) throw new Error("CONFIG_IN_USE");
  await tx`update model_catalog set provider_id=null where provider_id=${id}`;
  await tx`delete from model_provider_keys where provider_id=${id}`;
  const rows = await tx`delete from model_providers where id=${id} returning id`;
  if (!rows.length) throw new Error("NOT_FOUND");
}

async function removeCatalog(tx: postgres.TransactionSql, id: string) {
  const [entry] = await tx`select code from model_catalog where id=${id} for update`;
  if (!entry) throw new Error("NOT_FOUND");
  const used =
    await tx`select 1 from model_routes r join model_channels c on c.id=r.channel_id where c.model=${entry.code} limit 1`;
  if (used.length) throw new Error("CONFIG_IN_USE");
  await tx`delete from model_channels where model=${entry.code}`;
  const rows = await tx`delete from model_catalog where id=${id} returning id`;
  if (!rows.length) throw new Error("NOT_FOUND");
}

async function removeChannel(tx: postgres.TransactionSql, id: string) {
  const rows = await tx`delete from model_channels where id=${id} returning id`;
  if (!rows.length) throw new Error("NOT_FOUND");
}

function channelSettings(
  input: z.infer<typeof channelInputSchema>,
  category: unknown,
  oldSettings: unknown,
) {
  const { keyId: _key, ...configuration } = input;
  const previous = z.record(z.string(), z.unknown()).safeParse(oldSettings);
  return category === "image"
    ? imageChannelSettingsSchema.parse({
        ...(previous.success ? previous.data : {}),
        ...configuration,
      })
    : {
        name: input.name,
        providerId: input.providerId,
        model: input.model,
        upstreamModel: input.upstreamModel,
        enabled: input.enabled,
      };
}

async function loadChannelTarget(
  tx: postgres.TransactionSql,
  input: z.infer<typeof channelInputSchema>,
) {
  const [model] = await tx`select category from model_catalog where code=${input.model} for share`;
  const [provider] =
    await tx`select id from model_providers where id=${input.providerId} for share`;
  if (!model || !provider) throw new Error("MODEL_OR_PROVIDER_REQUIRED");
  const [key] =
    await tx`select k.id from model_provider_keys k join model_providers p on p.credential_id=k.credential_id and p.id=k.provider_id where p.id=${input.providerId} for share of k`;
  if (!key || (input.keyId && input.keyId !== key.id)) throw new Error("KEY_PROVIDER_MISMATCH");
  return { model, key };
}
