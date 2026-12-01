// AES-GCM 主密钥由服务端保管，数据库只保存加密版本。
const bytes = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
const encoded = (value: Uint8Array) => btoa(String.fromCharCode(...value));
async function key(secret: string) {
  const raw = bytes(secret);
  if (raw.length !== 32) throw new Error("MODEL_SECRET_KEY_INVALID");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
/** 加密中转站密钥后供数据库保存。 */
export async function sealProviderKey(value: string, secret: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(secret),
    new TextEncoder().encode(value),
  );
  return `v1.${encoded(iv)}.${encoded(new Uint8Array(cipher))}`;
}
/** 在服务器解密保存的中转站凭据。 */
export async function openProviderKey(value: string, secret: string) {
  const [version, iv, cipher] = value.split(".");
  if (version !== "v1" || !iv || !cipher) throw new Error("MODEL_SECRET_INVALID");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes(iv) },
    await key(secret),
    bytes(cipher),
  );
  return new TextDecoder().decode(plain);
}

/** 只在服务端解密，短密钥省去前缀展示以避免重叠。 */
/** 在服务端生成中转站凭据掩码。 */
export async function providerKeyPreview(ciphertext: string, secret?: string) {
  if (!secret) return null;
  try {
    const value = await openProviderKey(ciphertext, secret);
    return value.length > 12
      ? `${value.slice(0, 6)}...${value.slice(-4)}`
      : `****${value.slice(-4)}`;
  } catch {
    // 缺失密钥或密文版本过旧时，不暴露密文或中断列表。
    return null;
  }
}
