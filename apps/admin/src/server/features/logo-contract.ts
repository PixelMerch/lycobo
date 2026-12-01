export const maxLogoBytes = 2 * 1024 * 1024;
export const logoTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
export const logoPrefix = "/model-logos/";
export const logoName = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/;
export const logoCacheControl = "public, max-age=31536000, immutable";

export type ModelLogoStorage = {
  accepts: (url: string) => boolean;
  upload: (file: File) => Promise<string>;
};
