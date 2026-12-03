import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  type ImageGenerationInput,
  type ImageScope,
  imageGenerationInputSchema,
  imageJobSchema,
  imageUnitCredits,
  latestImageEditResponseSchema,
  unwrapApiData,
} from "@lycoboai/contracts";
import type { ImageRepository } from "@lycoboai/db";
import type postgres from "postgres";

/** 使用隔离数据库验证局部编辑的参考图归属、任务恢复和扣费幂等。 */
export async function verifyLocalEdits(
  repository: ImageRepository,
  sql: postgres.Sql,
  request: (path: string, init?: RequestInit) => Promise<Response>,
) {
  const owner = await repository.provision(
    `edit-${randomUUID()}`,
    "edit-fixture",
    6 * imageUnitCredits,
  );
  const other = await repository.provision(`edit-other-${randomUUID()}`, "other-fixture", 40);
  const sourceId = randomUUID();
  await repository.addReference(owner, {
    id: sourceId,
    objectKey: `fixture/${sourceId}`,
    mimeType: "image/png",
    width: 100,
    height: 100,
    bytes: 10,
    sha256: "a".repeat(64),
  });
  assert.equal(await repository.latestEdit(owner, sourceId), null);
  const input = imageGenerationInputSchema.parse({
    model: "gpt-image-2",
    prompt: "first-edit",
    referenceAssetIds: [sourceId],
    localEdit: {
      sourceAssetId: sourceId,
      width: 100,
      height: 100,
      regions: [{ id: randomUUID(), x: 10, y: 20, width: 30, height: 40, prompt: "蓝色" }],
    },
  });
  const edit = input.localEdit;
  if (!edit) throw new Error("Missing fixture edit");
  const key = randomUUID();
  const first = await repository.create(owner, input, key);
  assert.equal((await repository.create(owner, input, key)).id, first.id);
  assert.equal(
    (await sql`select count(*)::int as n from image_local_edits where job_id=${first.id}`)[0]?.n,
    1,
  );
  const secondInput = imageGenerationInputSchema.parse({
    ...input,
    prompt: "second-edit",
    localEdit: {
      ...input.localEdit,
      regions: [{ ...input.localEdit?.regions[0], prompt: "绿色" }],
    },
  });
  const withReferences = await verifiedReferences(repository, owner, other, request, secondInput);
  const secondKey = randomUUID();
  const second = await repository.create(owner, withReferences, secondKey);
  const secondId = second.id;
  assert.equal((await repository.create(owner, withReferences, secondKey)).id, secondId);
  // 人为错开创建时间，避免时钟分辨率影响最新任务的断言。
  await sql`update image_local_edits set created_at=now()-interval '1 minute' where job_id=${first.id}`;
  const latest = imageJobSchema.parse(
    JSON.parse(JSON.stringify(await repository.latestEdit(owner, sourceId))),
  );
  assert.equal(latest.id, secondId);
  assert.deepEqual(latest.input?.referenceAssetIds, withReferences.referenceAssetIds);
  assert.equal(latest.input?.localEdit?.regions[0]?.prompt, "绿色");
  const endpoint = `/api/v1/image-assets/${sourceId}/latest-edit`;
  const response = await request(endpoint, { headers: { Authorization: `Bearer ${owner.token}` } });
  assert.equal(response.status, 200);
  assert.equal(
    latestImageEditResponseSchema.parse(unwrapApiData(await response.json())).job?.id,
    secondId,
  );
  assert.equal((await request(endpoint)).status, 401);
  assert.equal(
    (await request(endpoint, { headers: { Authorization: `Bearer ${other.token}` } })).status,
    404,
  );
  assert.equal((await repository.wallet(owner)).balance, 4 * imageUnitCredits);
  await assert.rejects(repository.latestEdit(other, sourceId), /NOT_FOUND/);
  await sql`insert into organization_members (organization_id,user_id,role) values (${owner.organizationId},${other.userId},'member')`;
  assert.equal(await repository.latestEdit({ ...owner, userId: other.userId }, sourceId), null);
  await assert.rejects(repository.create(other, input, randomUUID()), /REFERENCE_NOT_FOUND/);
  await assert.rejects(
    repository.create(owner, { ...input, localEdit: { ...edit, width: 99 } }, randomUUID()),
    /REFERENCE_NOT_FOUND/,
  );
  assert.equal(
    (
      await sql`select count(*)::int as n from image_local_edits where source_asset_id=${sourceId}`
    )[0]?.n,
    2,
  );
  assert.equal((await repository.wallet(owner)).balance, 4 * imageUnitCredits);
  // 积分不足时一并回滚任务、编辑来源、扣费和 outbox。
  await repository.create(
    owner,
    imageGenerationInputSchema.parse({ model: "gpt-image-2", prompt: "exhaust-fixture", count: 4 }),
    randomUUID(),
  );
  await assert.rejects(repository.create(owner, input, randomUUID()), /INSUFFICIENT_CREDITS/);
  assert.equal(
    (
      await sql`select count(*)::int as n from image_local_edits where source_asset_id=${sourceId}`
    )[0]?.n,
    2,
  );
}

async function verifiedReferences(
  repository: ImageRepository,
  owner: ImageScope & { token: string },
  other: ImageScope,
  request: (path: string, init?: RequestInit) => Promise<Response>,
  input: ImageGenerationInput,
) {
  const sourceId = input.localEdit?.sourceAssetId;
  assert.ok(sourceId);
  const sharedReferences = Array.from({ length: 5 }, () => randomUUID());
  for (const id of sharedReferences) {
    await repository.addReference(owner, {
      id,
      objectKey: `fixture/${id}`,
      mimeType: "image/png",
      width: 100,
      height: 100,
      bytes: 10,
      sha256: "b".repeat(64),
    });
  }
  const withReferences = { ...input, referenceAssetIds: [sourceId, ...sharedReferences] };
  const foreignId = randomUUID();
  await repository.addReference(other, {
    id: foreignId,
    objectKey: `fixture/${foreignId}`,
    mimeType: "image/png",
    width: 100,
    height: 100,
    bytes: 10,
    sha256: "c".repeat(64),
  });
  const submit = (referenceAssetIds: string[], key = randomUUID()) =>
    request("/api/v1/image-tasks", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${owner.token}`,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({ ...withReferences, referenceAssetIds }),
    });
  assert.equal((await submit([...withReferences.referenceAssetIds, foreignId])).status, 400);
  await assert.rejects(
    repository.create(
      owner,
      { ...withReferences, referenceAssetIds: [sourceId, foreignId] },
      randomUUID(),
    ),
    /REFERENCE_NOT_FOUND/,
  );
  return withReferences;
}
