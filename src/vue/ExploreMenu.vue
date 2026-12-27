<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue';
import SharedIcon from './SharedIcon.vue';
import { channels, groupLabels, groupOrder, type ChannelGroup, type ChannelItem } from './channels.js';
import { getVisitedChannels, markChannelVisited, shouldShowChannelBadge } from './channelVisited.js';

/**
 * 「任意门」探索面板（各应用共用，来源同小账本）：
 * - 手机端是底部抽屉；桌面端在顶栏下方右侧展开
 * - 宫格配置来自 ./channels.ts，点击统一整页跳转到对应应用
 */
const open = ref(false);
const rootEl = ref<HTMLElement | null>(null);
const triggerEl = ref<HTMLButtonElement | null>(null);
const anchor = reactive<{ right?: number; top?: number; left?: number; bottom?: number }>({ right: 20, top: 60 });
const isMobile = ref(false);
let mq: MediaQueryList | null = null;
const panelStyle = computed(() => {
  if (isMobile.value) return {};
  const out: Record<string, string> = {};
  if (anchor.left != null) out.left = `${anchor.left}px`;
  if (anchor.right != null) out.right = `${anchor.right}px`;
  if (anchor.top != null) out.top = `${anchor.top}px`;
  if (anchor.bottom != null) out.bottom = `${anchor.bottom}px`;
  return out;
});
const toast = ref('');
let toastTimer: ReturnType<typeof setTimeout> | null = null;

/** 已访问过的任意门入口（访问后隐藏对应 NEW 角标） */
const visited = reactive(new Set<string>(typeof localStorage !== 'undefined' ? getVisitedChannels() : []));
function syncVisited() {
  visited.clear();
  for (const id of getVisitedChannels()) visited.add(id);
}
function badgeVisible(item: ChannelItem) {
  return shouldShowChannelBadge(item.badge, item.id, visited);
}

// 分组展示：6 个以内平铺，超过才分组
const grouped = channels.length > 6;
const groups: { key: ChannelGroup; label: string; items: ChannelItem[] }[] = (
  groupOrder
)
  .map((key) => ({
    key,
    label: groupLabels[key],
    items: channels.filter((c) => c.group === key && !c.disabled),
  }))
  .filter((g) => g.items.length > 0);
const flat = channels;

function close() {
  open.value = false;
}

function openPanel() {
  if (open.value) return;
  syncVisited();
  if (triggerEl.value) {
    const r = triggerEl.value.getBoundingClientRect();
    // 手机端由 CSS 变成底部抽屉；桌面端在顶栏下方展开（靠左时改为左对齐，避免超出视口）
    if (!isMobile.value && r.left < 260) {
      anchor.left = Math.max(12, r.left);
      anchor.top = r.bottom + 12;
      anchor.right = undefined;
      anchor.bottom = undefined;
    } else {
      anchor.top = r.bottom + 12;
      anchor.right = Math.max(12, window.innerWidth - r.right);
      anchor.left = undefined;
      anchor.bottom = undefined;
    }
  }
  open.value = true;
}

function toggle() {
  if (open.value) {
    open.value = false;
    return;
  }
  openPanel();
}

// 供外部（新手指引「打开任意门看看」）主动展开面板
defineExpose({ open: openPanel, close });

function go(item: ChannelItem) {
  close();
  if (item.disabled) {
    toast.value = `「${item.label}」即将上线`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.value = ''), 2000);
    return;
  }
  // 点击访问后记录该入口，回来时对应的 NEW 角标不再显示
  markChannelVisited(item.id);
  visited.add(item.id);
  // 任意门里的各应用都属于培歌行主站或独立子应用，统一整页跳转
  if (item.to) location.assign(item.to);
}

function onDocClick(e: MouseEvent) {
  if (open.value && rootEl.value && !rootEl.value.contains(e.target as Node)) close();
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close();
}

function onMqChange(e: MediaQueryListEvent) {
  isMobile.value = e.matches;
}
function onWindowFocus() {
  syncVisited();
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);
  window.addEventListener('focus', onWindowFocus);
  mq = window.matchMedia('(max-width: 640px)');
  isMobile.value = mq.matches;
  mq.addEventListener('change', onMqChange);
}
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('focus', onWindowFocus);
  mq?.removeEventListener('change', onMqChange);
  if (toastTimer) clearTimeout(toastTimer);
});
</script>

<template>
  <div ref="rootEl" class="px-explore">
    <button
      ref="triggerEl"
      class="px-explore-trigger"
      type="button"
      :aria-expanded="open"
      aria-label="任意门"
      :title="open ? '' : '任意门 · 探索更多内容'"
      @click.stop="toggle"
    >
      <SharedIcon name="explore" :size="20" />
    </button>

    <Teleport to="body">
      <Transition name="px-pop">
        <div v-if="open" class="px-explore-panel" :style="panelStyle" @click.stop>
          <div class="px-explore-head">
            <span class="px-explore-title">任意门</span>
            <button class="px-explore-close" type="button" aria-label="关闭" @click="close">
              <SharedIcon name="close" :size="14" />
            </button>
          </div>

          <div v-if="!grouped" class="px-explore-grid">
            <button v-for="item in flat" :key="item.id" class="px-explore-cell" :class="{ disabled: item.disabled }" type="button" @click="go(item)">
              <span class="px-explore-ico-wrap">
                <span class="px-explore-ico"><SharedIcon :name="item.icon" :size="21" /></span>
                <i v-if="badgeVisible(item)" class="px-explore-badge">{{ item.badge }}</i>
              </span>
              <span class="px-explore-label">{{ item.label }}</span>
              <span class="px-explore-desc">{{ item.desc }}</span>
            </button>
          </div>

          <div v-else class="px-explore-grouped">
            <div v-for="g in groups" :key="g.key" class="px-explore-group">
              <p class="px-explore-group-title">{{ g.label }}</p>
              <div class="px-explore-grid">
                <button v-for="item in g.items" :key="item.id" class="px-explore-cell" type="button" @click="go(item)">
                  <span class="px-explore-ico-wrap">
                    <span class="px-explore-ico"><SharedIcon :name="item.icon" :size="21" /></span>
                    <i v-if="badgeVisible(item)" class="px-explore-badge">{{ item.badge }}</i>
                  </span>
                  <span class="px-explore-label">{{ item.label }}</span>
                  <span class="px-explore-desc">{{ item.desc }}</span>
                </button>
              </div>
            </div>
          </div>

          <div class="px-explore-foot">
            <a href="/explore" class="px-explore-all" @click="close">
              查看全部 <SharedIcon name="arrow" :size="13" />
            </a>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Transition name="px-toast">
      <div v-if="toast" class="px-explore-toast">{{ toast }}</div>
    </Transition>
  </div>
</template>

<style scoped>
.px-explore {
  position: relative;
}

.px-explore-trigger {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  color: var(--ink-2, #4b4b53);
  background: var(--bg-3, #f4f4f7);
  transition: background 0.15s ease, color 0.15s ease, transform 0.12s ease;
}

.px-explore-trigger:active {
  transform: scale(0.92);
}

.px-explore-trigger:hover,
.px-explore-trigger[aria-expanded='true'] {
  color: var(--brand, #ff2b4e);
  background: var(--brand-soft, #fff1f3);
}

.px-explore-panel {
  position: fixed;
  z-index: 110;
  width: 340px;
  padding: 14px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid var(--line, #eeeef2);
  box-shadow: var(--shadow-3, 0 18px 48px rgba(20, 20, 30, 0.14));
}

.px-explore-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.px-explore-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink, #1b1b1f);
}

.px-explore-close {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: var(--ink-3, #7a7a84);
}

.px-explore-close:hover {
  background: var(--bg-3, #f4f4f7);
  color: var(--ink, #1b1b1f);
}

.px-explore-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.px-explore-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 12px 4px 10px;
  border-radius: 12px;
  transition: background 0.15s ease, transform 0.12s ease;
}

.px-explore-cell:hover {
  background: var(--bg-2, #fafafb);
}

.px-explore-cell:active {
  transform: scale(0.95);
}

.px-explore-ico-wrap {
  position: relative;
  display: inline-flex;
  margin-bottom: 3px;
}

.px-explore-ico {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--brand-soft, #fff1f3);
  color: var(--brand, #ff2b4e);
}

.px-explore-badge {
  position: absolute;
  top: -4px;
  right: -8px;
  padding: 0 5px;
  height: 15px;
  line-height: 15px;
  border-radius: 999px;
  background: var(--brand, #ff2b4e);
  color: #fff;
  font-size: 9px;
  font-style: normal;
  font-weight: 700;
}

.px-explore-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink, #1b1b1f);
}

.px-explore-desc {
  font-size: 10.5px;
  color: var(--ink-3, #7a7a84);
}

.px-explore-group + .px-explore-group {
  margin-top: 12px;
}

.px-explore-group-title {
  font-size: 11px;
  color: var(--ink-3, #7a7a84);
  margin: 0 0 4px 4px;
}

.px-explore-foot {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--line, #eeeef2);
  text-align: right;
}

.px-explore-all {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  color: var(--brand, #ff2b4e);
}

.px-explore-toast {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 115;
  white-space: nowrap;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(20, 20, 24, 0.9);
  color: #fff;
  font-size: 12px;
}

.px-pop-enter-active,
.px-pop-leave-active {
  transition: opacity 0.16s ease, transform 0.18s ease;
}

.px-pop-enter-from,
.px-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}

.px-toast-enter-active,
.px-toast-leave-active {
  transition: opacity 0.18s ease;
}

.px-toast-enter-from,
.px-toast-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .px-explore-trigger {
    width: 32px;
    height: 32px;
  }

  .px-explore-panel {
    position: fixed;
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 110;
    width: auto;
    border-radius: 18px 18px 0 0;
    padding: 16px 16px calc(20px + env(safe-area-inset-bottom, 0px));
    box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.12);
  }

  .px-pop-enter-from,
  .px-pop-leave-to {
    transform: translateY(100%);
  }

  .px-explore-cell {
    padding: 14px 4px 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .px-explore-trigger,
  .px-explore-cell {
    transition: none;
  }
}
</style>
