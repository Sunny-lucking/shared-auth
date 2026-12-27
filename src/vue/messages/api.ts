import type { ConversationSummary, MessageItem, MessagePayload } from './types.js';

/**
 * 公共消息接口（主站 peigexing 提供，/api/conversations、/api/messages/unread、/api/upload 等）。
 * 各子站与主站同源，Cookie 登录态自动携带；本地开发由各项目 Vite 代理 /api 到主站 8787。
 */
let baseUrl = '/api';

export function configureMessages(options: { baseUrl?: string }): void {
  if (options.baseUrl !== undefined) baseUrl = options.baseUrl.replace(/\/+$/, '');
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) };
  if (init.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${path}`, { ...init, headers, credentials: 'include' });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err = new Error(typeof data.error === 'string' ? data.error : `请求失败（${res.status}）`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

async function uploadFile(path: string, file: Blob, filename?: string): Promise<{ url: string; size: number }> {
  const form = new FormData();
  form.append('file', file, filename || (file instanceof File ? file.name : 'file'));
  const res = await fetch(`${baseUrl}${path}`, { method: 'POST', body: form, credentials: 'include' });
  const data = (await res.json().catch(() => null)) as { url?: string; size?: number; error?: string } | null;
  if (!res.ok || !data?.url) throw new Error(data?.error || '上传失败');
  return { url: data.url, size: data.size || 0 };
}

export const messagesApi = {
  conversations: () =>
    request<{ total: number; items: ConversationSummary[]; unreadTotal: number }>('/conversations'),

  createConversation: (userId: string) =>
    request<{ id: string }>('/conversations', { method: 'POST', body: JSON.stringify({ userId }) }),

  conversation: (id: string) =>
    request<{ conversation: { id: string; other: ConversationSummary['other'] }; messages: MessageItem[] }>(
      `/conversations/${id}`,
    ),

  sendMessage: (id: string, payload: MessagePayload) =>
    request<{ message: MessageItem }>(`/conversations/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify(typeof payload === 'string' ? { text: payload } : payload),
    }),

  unreadMessages: () => request<{ count: number }>('/messages/unread'),

  upload: (file: File) => uploadFile('/upload', file),

  uploadVoice: (blob: Blob) => uploadFile('/upload/voice', blob, 'voice.webm'),
};
