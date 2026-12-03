import { Button, Input, ListBox, Tabs, TextField } from "@heroui/react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { DataSkeleton } from "../../../components/data-skeleton";
import { InfiniteLoad } from "../../../components/infinite-load";
import { MentionHighlight } from "../../../components/reference-prompt/mention-highlight";
import { mentionSprings } from "../../../components/reference-prompt/mention-motion";
import type { PromptReference } from "../../../components/reference-prompt/reference-prompt-dom";
import { useMessages } from "../../../i18n/messages";
import { assetContentUrl } from "../asset-delivery-client";
import { useImageAssets } from "../generation-client";
import type { ReferenceImage } from "../studio-state";
import { referencesMessages } from "./references-messages";

/** Browse only the authenticated user's assets; selecting an asset reuses its durable ID. */
function mentionAssetKind(category: string) {
  if (category === "images") return "reference";
  return category === "favorites" ? "all" : "output";
}

function alreadyUsed(image: ReferenceImage, usedIds: Set<string>) {
  return usedIds.has(image.id) || Boolean(image.assetId && usedIds.has(image.assetId));
}

/** @ 引用菜单：从当前图片、素材与收藏里选择要引用的图片。 */
export function ReferenceMentionOptions({
  references,
  maxReferences = 5,
  usedIds,
  onSelect,
  allowHistory,
}: {
  maxReferences?: number;
  references: readonly PromptReference[];
  usedIds: Set<string>;
  onSelect: (images: ReferenceImage[]) => void;
  allowHistory: boolean;
}) {
  const [category, setCategory] = useState("images");
  const [search, setSearch] = useState("");
  const t = useMessages(referencesMessages);
  const isCurrent = (image: ReferenceImage) =>
    references.some(
      (reference) =>
        reference.id === image.id || (image.assetId && reference.assetId === image.assetId),
    );
  // 收藏 lists the member's server favorites, uploads and outputs alike.
  const query = useImageAssets({
    enabled: allowHistory,
    kind: mentionAssetKind(category),
    type: "image",
    favorite: category === "favorites",
  });
  const assets = query.data?.pages.flatMap((page) => page.data) ?? [];
  const stored: ReferenceImage[] = assets.map((asset) => ({
    id: asset.id,
    assetId: asset.id,
    sourceKind: asset.kind,
    src: assetContentUrl(asset.id, true),
    name: asset.public_id ?? (asset.kind === "output" ? t.generatedImage : t.uploadedImage),
  }));
  const options: ReferenceImage[] =
    category === "images"
      ? [
          ...references
            .filter((image) => image.sourceKind !== "output")
            .map((image, index) => ({
              ...image,
              name: image.name ?? t.imageName(index + 1),
            })),
          ...stored.filter((image) => !isCurrent(image)),
        ]
      : stored;
  const keyword = search.trim().toLocaleLowerCase();
  const filtered = options.filter((image, index) =>
    `${image.name} ${image.id} ${t.imageName(index + 1)} ${assets.find((asset) => asset.id === image.id)?.prompt ?? ""}`
      .toLocaleLowerCase()
      .includes(keyword),
  );
  const disabled = options
    .filter(
      (image) =>
        alreadyUsed(image, usedIds) || (!isCurrent(image) && references.length >= maxReferences),
    )
    .map((image) => image.id);
  const emptyLabel = allowHistory && query.isError ? t.loadFailed : t.noMatches;
  const loading = allowHistory && query.isLoading;
  return (
    <div className="reference-mention-options">
      <Tabs
        className="reference-source-tabs"
        selectedKey={category}
        onSelectionChange={(key) => {
          setCategory(String(key));
          setSearch("");
        }}
        variant="secondary"
      >
        <Tabs.ListContainer>
          <Tabs.List aria-label={t.sources}>
            <Tabs.Tab id="images">
              {t.images}
              <Tabs.Indicator />
            </Tabs.Tab>
            {allowHistory && (
              <Tabs.Tab id="generated">
                {t.assets}
                <Tabs.Indicator />
              </Tabs.Tab>
            )}
            {allowHistory && (
              <Tabs.Tab id="favorites">
                {t.favorites}
                <Tabs.Indicator />
              </Tabs.Tab>
            )}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <TextField aria-label={t.search} value={search} onChange={setSearch}>
        <Input placeholder={t.searchPlaceholder} />
      </TextField>
      <div className="reference-mention-scroll">
        {filtered.length ? (
          <ReferenceMentionList
            options={filtered}
            disabled={disabled}
            usedIds={usedIds}
            onSelect={onSelect}
          />
        ) : (
          !loading && <p className="reference-mention-empty">{emptyLabel}</p>
        )}
        {loading && <DataSkeleton />}
        {allowHistory && query.isError && (
          <Button size="sm" variant="ghost" onPress={() => void query.refetch()}>
            {t.reload}
          </Button>
        )}
        {allowHistory && (
          <InfiniteLoad
            hasMore={query.hasNextPage && !query.isRefetching}
            isLoading={query.isFetchingNextPage}
            isError={query.isError}
            onLoadMore={() => query.fetchNextPage({ cancelRefetch: false })}
          />
        )}
      </div>
    </div>
  );
}

/** 局部编辑只列出当前区域已上传的参考图，按区域内的引用顺序显示。 */
export function CurrentReferenceMentionOptions({
  references,
  usedIds,
  onSelect,
}: {
  references: readonly PromptReference[];
  usedIds: Set<string>;
  onSelect: (images: ReferenceImage[]) => void;
}) {
  const t = useMessages(referencesMessages);
  if (!references.length) return <p className="reference-mention-empty">{t.uploadBeforeMention}</p>;
  const options = references.map((image, index) => ({ ...image, name: t.imageName(index + 1) }));
  const disabled = options.filter((image) => alreadyUsed(image, usedIds)).map(({ id }) => id);
  return (
    <div className="reference-mention-scroll">
      <ReferenceMentionList
        options={options}
        disabled={disabled}
        usedIds={usedIds}
        onSelect={onSelect}
      />
    </div>
  );
}

function ReferenceMentionList({
  options,
  disabled,
  usedIds,
  onSelect,
}: {
  options: ReferenceImage[];
  disabled: string[];
  usedIds: Set<string>;
  onSelect: (images: ReferenceImage[]) => void;
}) {
  const reduceMotion = useReducedMotion();
  const t = useMessages(referencesMessages);
  return (
    <div className="reference-mention-list">
      <MentionHighlight />
      <ListBox
        aria-label={t.selectable}
        disabledKeys={disabled}
        onAction={(key) => {
          const image = options.find((item) => item.id === key);
          if (image) onSelect([image]);
        }}
      >
        {options.map((image) => (
          <ListBox.Item key={image.id} id={image.id} textValue={image.name}>
            <motion.div
              className="reference-mention-row"
              layout={reduceMotion ? false : "position"}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.92, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                layout: mentionSprings.soft,
                y: mentionSprings.soft,
                opacity: mentionSprings.fade,
                scale: mentionSprings.fade,
              }}
            >
              <img src={image.src} alt="" loading="lazy" />
              <span>{image.name}</span>
              {alreadyUsed(image, usedIds) ? <small>{t.alreadyUsed}</small> : null}
            </motion.div>
          </ListBox.Item>
        ))}
      </ListBox>
    </div>
  );
}
