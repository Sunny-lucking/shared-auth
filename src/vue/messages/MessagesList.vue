<script setup lang="ts">
import { ref, watch } from 'vue';
import type { ConversationSummary } from './types.js';
import { messagesApi } from './api.js';
import { useMessagesStore } from './store.js';
import { useAuthStore } from '../store.js';
import UserAvatar from '../UserAvatar.vue';
import SharedIcon from '../SharedIcon.vue';

withDefaults(
  defineProps<{
    title?: string;
    subtitle?: string;
    /** 会话点击后的跳转地址（用于 a 标签 href / 新标签打开）；SPA 跳转由 open 事件处理 */
    threadHref?: (id: string) => string;
    emptyTitle?: string;
    emptyHint?: string;
    homeHref?: string;
    homeText?: string;
  }>(),
  {
    title: '消息',
    subtitle: '和朋友们聊聊天',
    emptyTitle: '还没有消息',
    emptyHint: '在别人的主页点「私信」，就能开始聊天。',
    homeText: '去逛逛',
  },
);

const emit = defineEmits<{ open: [id: string] }>();
const store = useMessagesStore();
const items = ref<ConversationSummary[]>([]);
const loading = ref(true);

function relativeTime(iso: string) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const diff = Date.now() - t;
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  const d = new Date(iso);
  const now = new Date();
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日`;
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

async function load() {
  loading.value = true;
  try {
    const res = await messagesApi.conversations();
    items.value = res.items;
  } catch {
    items.value = [];
  } finally {
    loading.value = false;
  }
}

function openRow(e: MouseEvent, id: string) {
  emit('open', id);
  void e;
}

const auth = useAuthStore();
watch(
  () => auth.user?.id,
  (id) => {
    if (id) {
      void load().then(() => store.refreshUnread());
    } else {
      items.value = [];
      loading.value = false;
      store.unread = 0;
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="msg-list-page">
    <div class="msg-list-inner">
      <header class="msg-list-head">
        <h1>{{ title }}</h1>
        <p v-if="subtitle">{{ subtitle }}</p>
      </header>

      <div v-if="loading" class="msg-list-rows">
        <div v-for="i in 4" :key="i" class="msg-row-skeleton" />
      </div>

      <div v-else-if="!items.length" class="msg-list-empty">
        <p class="msg-list-emoji">💬</p>
        <h3>{{ emptyTitle }}</h3>
        <p class="msg-list-muted">{{ emptyHint }}</p>
        <a v-if="homeHref" :href="homeHref" class="msg-list-home-btn">{{ homeText }}</a>
      </div>

      <div v-else class="msg-list-rows">
        <a
          v-for="c in items"
          :key="c.id"
          :href="threadHref ? threadHref(c.id) : undefined"
          class="msg-list-row"
          :class="{ unread: c.unread > 0 }"
          @click.prevent="openRow($event, c.id)"
        >
          <UserAvatar
            :name="c.other?.name"
            :color="c.other?.avatarColor || '#ff2b4e'"
            :src="c.other?.avatar"
            :size="48"
          />
          <span class="msg-row-body">
            <span class="msg-row-line1">
              <b>{{ c.other?.name || '用户' }}</b>
              <span class="msg-row-time">{{ relativeTime(c.lastAt) }}</span>
            </span>
            <span class="msg-row-line2">
              <SharedIcon v-if="c.lastKind === 'voice'" name="mic" :size="11" class="msg-row-kind" />
              <SharedIcon v-else-if="c.lastKind === 'image'" name="image" :size="11" class="msg-row-kind" />
              {{ c.lastText || '还没有消息' }}
            </span>
          </span>
          <span v-if="c.unread" class="msg-row-badge">{{ c.unread > 99 ? '99+' : c.unread }}</span>
          <SharedIcon v-else name="arrow" :size="14" class="msg-row-arrow" />
        </a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.msg-list-page {
  padding: 12px 0 30px;
}
.msg-list-inner {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  padding: 0 16px;
  box-sizing: border-box;
}
.msg-list-head {
  padding: 14px 2px 10px;
}
.msg-list-head h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink, #1b1b1f);
}
.msg-list-head p {
  margin: 5px 0 0;
  font-size: 12.5px;
  color: var(--muted, #9b9ba4);
}
.msg-list-rows {
  display: flex;
  flex-direction: column;
}
.msg-list-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 2px;
  border-bottom: 1px solid var(--line, #eeeef2);
  color: inherit;
  text-decoration: none;
}
.msg-list-row:active {
  background: var(--bg-2, #fafafb);
}
.msg-row-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.msg-row-line1 {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.msg-row-line1 b {
  font-size: 14.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.msg-row-time {
  flex: none;
  font-size: 11px;
  color: var(--muted, #9b9ba4);
}
.msg-row-line2 {
  font-size: 12.5px;
  color: var(--muted, #9b9ba4);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 4px;
}
.msg-row-kind {
  flex: none;
  color: var(--brand, #ff2b4e);
  opacity: 0.85;
}
.msg-list-row.unread .msg-row-line2 {
  color: var(--ink-2, #4b4b53);
  font-weight: 500;
}
.msg-row-badge {
  flex: none;
  min-width: 19px;
  height: 19px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--brand, #ff2b4e);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
  box-sizing: border-box;
}
.msg-row-arrow {
  color: var(--line-2, #e3e3ea);
  flex: none;
}
.msg-list-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 60px 0;
  text-align: center;
}
.msg-list-emoji {
  margin: 0;
  font-size: 34px;
}
.msg-list-empty h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--ink, #1b1b1f);
}
.msg-list-muted {
  margin: 0;
  font-size: 12px;
  color: var(--muted, #9b9ba4);
}
.msg-list-home-btn {
  margin-top: 6px;
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 16px;
  border-radius: 999px;
  background: var(--brand, #ff2b4e);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}
.msg-row-skeleton {
  height: 74px;
  margin-bottom: 2px;
  border-radius: 12px;
  background: linear-gradient(90deg, var(--bg-3, #f4f4f7) 25%, #fafafc 37%, var(--bg-3, #f4f4f7) 63%);
  background-size: 400% 100%;
  animation: msg-shimmer 1.3s ease infinite;
}
@keyframes msg-shimmer {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}
</style>
