// @vitest-environment node
import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, signToken, verifyToken } from "./auth";

describe("auth", () => {
  it("hashes and verifies a password", async () => {
    const hash = await hashPassword("mypassword");
    expect(hash).not.toBe("mypassword");
    expect(await verifyPassword("mypassword", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });

  it("signs and verifies a JWT token", async () => {
    process.env.JWT_SECRET = "test-secret";
    const token = await signToken({ userId: "abc", username: "test" });
    expect(token).toBeTruthy();
    const payload = await verifyToken(token);
    expect(payload.userId).toBe("abc");
    expect(payload.username).toBe("test");
  });

  it("rejects invalid token", async () => {
    process.env.JWT_SECRET = "test-secret";
    await expect(verifyToken("bad-token")).rejects.toThrow();
  });
});
