import { expect, it } from "vitest";
import { providerKeyPreview, sealProviderKey } from "../src/server/features/provider-secrets.js";

it("returns only a masked preview of the encrypted provider key", async () => {
  const secret = btoa("a".repeat(32));
  const ciphertext = await sealProviderKey("sk-11e1234567896a66", secret);
  expect(await providerKeyPreview(ciphertext, secret)).toBe("sk-11e...6a66");
  const short = await sealProviderKey("12345678", secret);
  expect(await providerKeyPreview(short, secret)).toBe("****5678");
  expect(await providerKeyPreview(ciphertext)).toBeNull();
  expect(await providerKeyPreview(ciphertext, btoa("b".repeat(32)))).toBeNull();
});
