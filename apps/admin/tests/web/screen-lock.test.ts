import { expect, it } from "vitest";
import {
  createLockVerifier,
  parseLockVerifier,
  verifyLockPassword,
} from "../../src/web/features/screen-lock/crypto.js";

it("uses a fresh salt and rejects a wrong temporary password", async () => {
  const first = await createLockVerifier("fixture-temporary-lock");
  const second = await createLockVerifier("fixture-temporary-lock");
  expect(first.salt).not.toBe(second.salt);
  expect(first.digest).not.toBe(second.digest);
  expect(await verifyLockPassword("fixture-temporary-lock", first)).toBe(true);
  expect(await verifyLockPassword("incorrect", first)).toBe(false);
  expect(JSON.stringify(first)).not.toContain("fixture-temporary-lock");
});
it("restores only well-formed lock verifier state", async () => {
  const valid = await createLockVerifier("fixture-temporary-lock");
  expect(parseLockVerifier(JSON.stringify(valid))).toEqual(valid);
  for (const value of [null, "invalid", '{"salt":"bad","digest":"bad"}', "{}", "[]"])
    expect(parseLockVerifier(value)).toBeNull();
});
