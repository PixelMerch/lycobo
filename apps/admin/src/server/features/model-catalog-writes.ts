import type postgres from "postgres";
import { z } from "zod";
import { audit } from "./model-audit";
import { catalogInputSchema, imageChannelSettingsSchema } from "./model-schemas.js";

type Binding = { providerId: string; upstreamModel?: string | undefined };

/** 维护目录与其渠道映射，所有变更在同一配置事务中落库。 */
export function catalogWrites(sql: postgres.Sql) {
  return {
    async saveCatalog(
      actor: string,
      existingId: string | undefined,
      value: unknown,
      acceptsLogo = (_url: string) => false,
    ) {
      const input = catalogInputSchema.parse(value);
      const checkLogo = (stored?: unknown) => validateLogo(input.logoUrl, stored, acceptsLogo);
      return sql.begin(async (tx) => {
        let id = existingId;
        if (input.providerId) {
          const [provider] =
            await tx`select id from model_providers where id=${input.providerId} for share`;
          if (!provider) throw new Error("PROVIDER_REQUIRED");
        }
        id = id
          ? await updateCatalog(tx, actor, id, input, checkLogo)
          : await createCatalog(tx, input, checkLogo);
        const bindings = requestedBindings(input);
        if (bindings) await applyBindings(tx, actor, id, bindings);
        await audit(tx, actor, "catalog.save", id);
        return { id };
      });
    },
  };
}

async function replaceChannelUpstream(
  tx: postgres.TransactionSql,
  actor: string,
  model: string,
  previous: unknown,
  upstreamModel: string,
) {
  const channels =
    await tx`select id,settings from model_channels where model=${model} order by id for update`;
  for (const channel of channels) {
    const settings = z.record(z.string(), z.json()).parse(channel.settings);
    let changed = false;
    if (settings.upstreamModel === previous) {
      settings.upstreamModel = upstreamModel;
      changed = true;
    }
    if (settings.upstreamModelsByResolution) {
      const mapping = z.record(z.string(), z.string()).parse(settings.upstreamModelsByResolution);
      for (const resolution of Object.keys(mapping)) {
        if (mapping[resolution] === previous) {
          mapping[resolution] = upstreamModel;
          changed = true;
        }
      }
      settings.upstreamModelsByResolution = mapping;
    }
    if (changed) {
      await tx`update model_channels set settings=${tx.json(settings)} where id=${channel.id}`;
      await audit(tx, actor, "channel.model-sync", String(channel.id));
    }
  }
}

async function applyBindings(
  tx: postgres.TransactionSql,
  actor: string,
  id: string,
  bindings: Binding[],
) {
  const [entry] =
    await tx`select code,name,category,coalesce(upstream_model,code) as upstream_model,enabled from model_catalog where id=${id}`;
  if (!entry) throw new Error("NOT_FOUND");
  const channels =
    await tx`select id,provider_id,settings from model_channels where model=${entry.code} order by id for update`;
  for (const channel of channels) {
    if (bindings.some((binding) => binding.providerId === channel.provider_id)) continue;
    const used = await tx`select 1 from model_routes where channel_id=${channel.id} limit 1`;
    if (used.length) throw new Error("CONFIG_IN_USE");
    await tx`delete from model_channels where id=${channel.id}`;
    await audit(tx, actor, "channel.unbind-provider", String(channel.id));
  }
  for (const binding of bindings) {
    await saveCatalogBinding(tx, actor, entry, channels, binding);
  }
}

async function saveCatalogBinding(
  tx: postgres.TransactionSql,
  actor: string,
  entry: postgres.Row,
  channels: postgres.Row[],
  binding: Binding,
) {
  const [key] =
    await tx`select k.id from model_provider_keys k join model_providers p on p.id=k.provider_id and p.credential_id=k.credential_id where p.id=${binding.providerId} for share of k`;
  if (!key) throw new Error("PROVIDER_REQUIRED");
  const upstreamModel = binding.upstreamModel ?? String(entry.upstream_model);
  const matching = channels.filter((channel) => channel.provider_id === binding.providerId);
  if (matching.length) {
    for (const channel of matching) {
      const settings = z.record(z.string(), z.json()).parse(channel.settings);
      const previous = settings.upstreamModel;
      settings.upstreamModel = upstreamModel;
      settings.providerId = binding.providerId;
      replaceResolutionMappings(settings, previous, upstreamModel);
      await tx`update model_channels set key_id=${key.id},settings=${tx.json(settings)} where id=${channel.id}`;
      await audit(tx, actor, "channel.bind-provider", String(channel.id));
    }
  } else {
    const configuration = {
      name: String(entry.name),
      providerId: binding.providerId,
      model: String(entry.code),
      upstreamModel,
      enabled: entry.enabled === 1,
    };
    const settings =
      entry.category === "image" ? imageChannelSettingsSchema.parse(configuration) : configuration;
    const [channel] =
      await tx`insert into model_channels(name,provider_id,key_id,model,settings,enabled) values (${entry.name},${binding.providerId},${key.id},${entry.code},${tx.json(settings)},${entry.enabled}) returning id`;
    await audit(tx, actor, "channel.bind-provider", String(channel?.id));
  }
}

async function updateCatalog(
  tx: postgres.TransactionSql,
  actor: string,
  id: string,
  input: z.infer<typeof catalogInputSchema>,
  checkLogo: (stored: unknown) => void,
) {
  const [old] =
    await tx`select code,category,coalesce(upstream_model,code) as upstream_model,logo_url from model_catalog where id=${id} for update`;
  if (!old) throw new Error("NOT_FOUND");
  checkLogo(old.logo_url);
  if (input.code && old.code !== input.code) throw new Error("MODEL_CODE_IMMUTABLE");
  if (old.category !== input.category) {
    const used = await tx`select 1 from model_channels where model=${old.code} limit 1`;
    if (used.length) throw new Error("MODEL_IN_USE");
  }
  if (input.upstreamModel && input.upstreamModel !== old.upstream_model)
    await replaceChannelUpstream(
      tx,
      actor,
      String(old.code),
      old.upstream_model,
      input.upstreamModel,
    );
  await tx`update model_catalog set name=${input.name},description=${input.description ?? tx`description`},capability_summary=${input.capabilitySummary ?? tx`capability_summary`},category=${input.category},provider_id=${input.providerId ?? tx`provider_id`},upstream_model=${input.upstreamModel ?? old.upstream_model},logo_url=${input.logoUrl === undefined ? tx`logo_url` : input.logoUrl},enabled=${Number(input.enabled)} where id=${id}`;
  return id;
}

async function createCatalog(
  tx: postgres.TransactionSql,
  input: z.infer<typeof catalogInputSchema>,
  checkLogo: () => void,
) {
  checkLogo();
  const code = input.code ?? `model-${crypto.randomUUID()}`;
  const [row] =
    await tx`insert into model_catalog(code,name,description,capability_summary,category,provider_id,upstream_model,logo_url,enabled,sort_order) values (${code},${input.name},${input.description ?? ""},${input.capabilitySummary ?? ""},${input.category},${input.providerId ?? null},${input.upstreamModel ?? code},${input.logoUrl ?? null},${Number(input.enabled)},(select coalesce(max(sort_order),0)+10 from model_catalog)) returning id`;
  return z.uuid().parse(row?.id);
}

function replaceResolutionMappings(
  settings: Record<string, z.infer<ReturnType<typeof z.json>>>,
  previous: unknown,
  upstreamModel: string,
) {
  if (settings.upstreamModelsByResolution) {
    const mapping = z.record(z.string(), z.string()).parse(settings.upstreamModelsByResolution);
    for (const resolution of Object.keys(mapping))
      if (mapping[resolution] === previous) mapping[resolution] = upstreamModel;
    settings.upstreamModelsByResolution = mapping;
  }
}

function requestedBindings(input: z.infer<typeof catalogInputSchema>): Binding[] | undefined {
  if (input.providerModels) return input.providerModels;
  if (input.providerId)
    return [{ providerId: input.providerId, upstreamModel: input.upstreamModel }];
}

function validateLogo(
  url: string | null | undefined,
  stored: unknown,
  accepts: (url: string) => boolean,
) {
  // 保留已经入库的旧存储地址。编辑现有配置仍需校验新地址。
  if (url && url !== stored && !accepts(url)) throw new Error("MODEL_LOGO_SOURCE_INVALID");
}
