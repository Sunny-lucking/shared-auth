import type { IncomingMessage } from "node:http";
import type { SharedUser } from "./types.js";

export type { SharedUser, AuthUser } from "./types.js";

export const DEFAULT_SESSION_COOKIE = "p_session";
export const DEFAULT_VERIFY_URL = "http://127.0.0.1:8787/api/auth/verify";

export interface VerifyOptions {
  /** 主站内网验票地址，默认读 AUTH_VERIFY_URL */
  verifyUrl?: string;
  /** 共享会话 Cookie 名，默认读 AUTH_SESSION_COOKIE 或 p_session */
  cookieName?: string;
  /** 可选内网密钥，默认读 AUTH_INTERNAL_SECRET */
  internalSecret?: string;
  /** 验票超时毫秒，默认 1500 */
  timeoutMs?: number;
}

/** 读取三站共享的会话 Cookie，不存在返回空串 */
export function readSessionCookie(
  req: IncomingMessage,
  cookieName: string = process.env.AUTH_SESSION_COOKIE || DEFAULT_SESSION_COOKIE
): string {
  const raw = String(req.headers.cookie || "");
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() !== cookieName) continue;
    const value = part.slice(idx + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return "";
}

/** 向主站内网验票，未登录或验票失败一律返回 null，不阻断游客连接 */
export async function verifySharedUser(
  req: IncomingMessage,
  options: VerifyOptions = {}
): Promise<SharedUser | null> {
  const token = readSessionCookie(req, options.cookieName);
  if (!token) return null;

  const verifyUrl = options.verifyUrl || process.env.AUTH_VERIFY_URL || DEFAULT_VERIFY_URL;
  const secret = options.internalSecret ?? (process.env.AUTH_INTERNAL_SECRET || "").trim();
  const headers: Record<string, string> = {
    Cookie: `${options.cookieName || process.env.AUTH_SESSION_COOKIE || DEFAULT_SESSION_COOKIE}=${token}`
  };
  if (secret) headers["x-internal-token"] = secret;

  try {
    const res = await fetch(verifyUrl, {
      headers,
      signal: AbortSignal.timeout(options.timeoutMs ?? 1500)
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: SharedUser | null };
    return data.user ?? null;
  } catch {
    return null;
  }
}

/** 可选：直接传给 socket.io 的 io.use，把验票结果挂到 socket.data.user */
export function createSocketAuthMiddleware(options: VerifyOptions = {}) {
  return async (
    socket: { request: IncomingMessage; data: Record<string, unknown> },
    next: (err?: Error) => void
  ): Promise<void> => {
    try {
      const user = await verifySharedUser(socket.request, options);
      if (user) socket.data.user = user;
      next();
    } catch {
      next();
    }
  };
}
