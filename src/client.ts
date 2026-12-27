import type { SharedUser } from "./types.js";

export type { SharedUser, AuthUser } from "./types.js";

export interface AuthClientOptions {
  /** 认证接口前缀，默认空串（同域相对路径；本地开发由各项目代理 /api/auth） */
  baseUrl?: string;
}

export interface SendCodeResult {
  ok: boolean;
  sent?: boolean;
  devCode?: string;
  hint?: string;
}

export interface LoginResult {
  token: string;
  user: SharedUser;
}

/** 创建与框架无关的认证 API 客户端：不依赖 import.meta.env、Vue 或任何第三方库 */
export function createAuthClient(options: AuthClientOptions = {}) {
  const baseUrl = (options.baseUrl ?? "").replace(/\/+$/, "");

  async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers as Record<string, string> | undefined)
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string })?.error || `请求失败（${res.status}）`);
    }
    return data as T;
  }

  return {
    fetchMe: () => api<{ user: SharedUser | null }>("/api/auth/me"),
    sendCode: (email: string) =>
      api<SendCodeResult>("/api/auth/code", {
        method: "POST",
        body: JSON.stringify({ email })
      }),
    loginWithCode: (email: string, code: string) =>
      api<LoginResult>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, code })
      }),
    logout: () => api<{ ok: boolean }>("/api/auth/logout", { method: "POST" })
  };
}
