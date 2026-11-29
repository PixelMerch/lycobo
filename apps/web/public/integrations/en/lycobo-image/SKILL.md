---

name: lycobo-image
description: Submit images, sets, or scheduled jobs through Lycobo MCP and return task numbers. Prepare references or download originals on request.
---

# Lycobo Image Generation

Configure the Lycobo HTTP MCP connector on the task’s execution host with `Authorization: Bearer <image API key>`. In Doubao, select the local computer with the connector configured. Use the actual Lycobo tools listed for the task. If a tool or `aspectRatio` is missing, pause and ask the user to enable or refresh the connector. Never run tool names as local commands.

## Submit

- One image uses `generate_image` with `prompt`, `resolution`, `aspectRatio`, and a UUID `requestId`.
- Call `generate_image_set` once per set. Replace `prompt` with `title` and `images: [{title, prompt}]`. A set has 1–20 images sharing a ratio, resolution, and up to five references.
- Default resolution is `1.5K`. Also support `2K` and `4K`. Pass `aspectRatio` explicitly using the requested ratio, the intended use, or `1:1` by default. For references, prepare `referenceAssetIds` using the [local reference guide](references/local-images.md).
- Use a new UUID per task. Retry an uncertain submission with the original `requestId` and arguments. Follow rate-limit delays.

## Receipts and schedules

An `id` in the tool’s text JSON confirms acceptance. Say “Submitted” and link `publicId` to `historyUrl`. For multiple sets, report the accepted count, set names and task numbers, plus any rejection reasons. Note ratio mismatches. Register [automatic downloads](references/downloads.md) on request. Otherwise end the turn.

Schedules reuse the agreed cadence, time zone, reference selection and generation settings. Explain the per-image credit charge at setup. Use fresh UUIDs per occurrence.
