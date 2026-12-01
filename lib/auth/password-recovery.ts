import { createHmac, timingSafeEqual } from "node:crypto";

export const PASSWORD_RECOVERY_COOKIE = "safelife_password_recovery";

export const PASSWORD_RECOVERY_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/" as const,
};

export function isRecoverySecretConfigured() {
  const secret = process.env.PASSWORD_RECOVERY_SECRET;
  return Boolean(secret && Buffer.byteLength(secret) >= 32);
}

export function createRecoveryProof(userId: string) {
  const secret = process.env.PASSWORD_RECOVERY_SECRET;
  if (!secret || !isRecoverySecretConfigured()) {
    throw new Error("PASSWORD_RECOVERY_SECRET must contain at least 32 bytes.");
  }

  const expiresAt = Math.floor(Date.now() / 1000) + 10 * 60;
  const signature = createHmac("sha256", secret)
    .update(`${userId}.${expiresAt}`)
    .digest("base64url");

  return `${expiresAt}.${signature}`;
}

export function isValidRecoveryProof(proof: string | undefined, userId: string) {
  const secret = process.env.PASSWORD_RECOVERY_SECRET;
  if (!secret || !isRecoverySecretConfigured() || !proof) return false;

  const [expiresAtText, signature, extra] = proof.split(".");
  const expiresAt = Number(expiresAtText);
  if (
    extra !== undefined ||
    !Number.isInteger(expiresAt) ||
    expiresAt <= Math.floor(Date.now() / 1000) ||
    !signature
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${userId}.${expiresAt}`)
    .digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
