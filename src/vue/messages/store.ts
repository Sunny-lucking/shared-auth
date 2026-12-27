import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useAuthStore } from '../store.js';
import { messagesApi } from './api.js';

/** 未读消息数：顶栏/底栏角标共用；三个项目各自 pinia 中一份，数据来自同一个主站消息接口 */
export const useMessagesStore = defineStore('peigexing-messages', () => {
  const unread = ref(0);
  let timer: number | undefined;

  async function refreshUnread(): Promise<void> {
    const auth = useAuthStore();
    if (!auth.user) {
      unread.value = 0;
      return;
    }
    try {
      const res = await messagesApi.unreadMessages();
      unread.value = res.count;
    } catch {
      /* 未登录或网络错误时忽略 */
    }
  }

  function startPolling(intervalMs = 20000): void {
    stopPolling();
    void refreshUnread();
    timer = window.setInterval(() => void refreshUnread(), intervalMs);
  }

  function stopPolling(): void {
    if (timer) window.clearInterval(timer);
    timer = undefined;
  }

  return { unread, refreshUnread, startPolling, stopPolling };
});
