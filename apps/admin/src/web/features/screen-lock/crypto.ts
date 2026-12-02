export type LockVerifier = { salt: string; digest: string };
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const decode = (value: string) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations: 210000, hash: "SHA-256" },
      key,
      256,
    ),
  );
}
/** 为当前标签页的临时锁屏密码生成带盐校验信息。 */
export async function createLockVerifier(password: string): Promise<LockVerifier> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: encode(salt), digest: encode(await derive(password, salt)) };
}
/** 校验当前标签页的临时锁屏密码。 */
export async function verifyLockPassword(password: string, verifier: LockVerifier) {
  const actual = await derive(password, decode(verifier.salt));
  const expected = decode(verifier.digest);
  if (actual.length !== expected.length) return false;
  let mismatch = 0;
  for (let index = 0; index < actual.length; index++)
    mismatch |= (actual[index] ?? 0) ^ (expected[index] ?? 0);
  return mismatch === 0;
}
/** 读取临时锁屏的密码验证信息。 */
export function parseLockVerifier(value: string | null): LockVerifier | null {
  try {
    const parsed: unknown = JSON.parse(value ?? "null");
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("salt" in parsed) ||
      !("digest" in parsed) ||
      typeof parsed.salt !== "string" ||
      typeof parsed.digest !== "string"
    )
      return null;
    if (decode(parsed.salt).length !== 16 || decode(parsed.digest).length !== 32) return null;
    return { salt: parsed.salt, digest: parsed.digest };
  } catch {
    return null;
  }
}
