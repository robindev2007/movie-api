import { config } from "@/config";
import type { JwtUser } from "@/shared/types/express";
import bcrypt from "bcrypt";
import * as jose from "jose";

// Jose requires a Uint8Array for the secret
const JWT_SECRET = new TextEncoder().encode(
  config.jwt.secret || "your-fallback-secret",
);
const SALT_ROUNDS = 10;

/**
 * JWT Operations using 'jose'
 */
const generate = async (
  payload: Record<string, any>,
  expiresIn: string = "1d",
): Promise<string> => {
  return await new jose.SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
};
const verify = async <T>(token: string): Promise<T | null> => {
  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    return payload as T;
  } catch (error) {
    // Returns null if token is expired, tampered, or invalid
    return null;
  }
};

const decode = (token: string) => {
  return jose.decodeJwt(token) as JwtUser;
};

const decodeFromHeader = (authorizationHeader?: string) => {
  if (!authorizationHeader) {
    return undefined;
  }
  const token = authorizationHeader;
  return decode(token!);
};

const TokenUtils = {
  generate,
  verify,
  decode,
  decodeFromHeader,
};

const hash = async (data: string): Promise<string> => {
  return await bcrypt.hash(data, SALT_ROUNDS);
};
const compare = async (data: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(data, hash);
};

const PasswordUtils = {
  hash,
  compare,
};

/**
 * Exported Auth Utilities
 */
export const AuthUtils = {
  token: TokenUtils,
  password: PasswordUtils,
};
