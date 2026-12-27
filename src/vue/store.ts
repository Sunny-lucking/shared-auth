import { defineStore } from "pinia";
import { ref } from "vue";
import { createAuthClient } from "../client.js";
import type { SharedUser } from "../types.js";

export type AuthToastKind = "info" | "success";
export type AuthToast = (message: string, kind?: AuthToastKind) => void;

let toastHandler: AuthToast = () => {};
let apiBase = "";

/** 宿主在 App.vue 初始化时调用一次，注入 API 前缀与项目自己的 toast 适配 */
export function configureAuthKit(options: { toast?: AuthToast; baseUrl?: string }): void {
  if (options.toast) toastHandler = options.toast;
  if (options.baseUrl !== undefined) apiBase = options.baseUrl;
}

export function authToast(message: string, kind: AuthToastKind = "info"): void {
  toastHandler(message, kind);
}

/** 三站共享登录态：以主站 HttpOnly Cookie 为准，游客模式不阻断游戏 */
export const useSharedAuthStore = defineStore("peigexing-auth", () => {
  const user = ref<SharedUser | null>(null);
  const ready = ref(false);
  const sheetOpen = ref(false);
  const client = createAuthClient({ baseUrl: apiBase });

  async function refresh(): Promise<void> {
    try {
      const res = await client.fetchMe();
      user.value = res.user;
    } catch {
      user.value = null;
    } finally {
      ready.value = true;
    }
  }

  function openLogin(): void {
    sheetOpen.value = true;
  }

  function closeLogin(): void {
    sheetOpen.value = false;
  }

  async function logout(): Promise<void> {
    try {
      await client.logout();
    } finally {
      user.value = null;
    }
  }

  // 从主站或其他应用切回本页时，重新同步共享登录态
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) void refresh();
    });
  }

  return {
    user,
    ready,
    sheetOpen,
    refresh,
    openLogin,
    closeLogin,
    logout,
    sendCode: client.sendCode,
    loginWithCode: client.loginWithCode
  };
});

export { useSharedAuthStore as useAuthStore };
