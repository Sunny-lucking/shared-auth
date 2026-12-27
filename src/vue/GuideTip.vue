<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';

/**
 * 新手引导：首次进入某个应用时，高亮公共头部右上角的「任意门」按钮，
 * 提示里面还有小账本、每日健身打卡、听文、旅行攻略等应用。
 * 每个应用用独立 localStorage key 记录，只提示一次（key 带版本号，改版可再次提示）。
 */
const props = withDefaults(
  defineProps<{
    /** 区分应用的 key（默认按当前路径前缀推断：/jz/ → jz，/fit/ → fit，主站 → main） */
    guideKey?: string;
    /** 要 highlight 的任意门按钮选择器 */
    anchorSelector?: string;
    /** 延迟多少毫秒后出现，等页面稳定 */
    delay?: number;
  }>(),
  { guideKey: '', anchorSelector: '.px-explore-trigger', delay: 650 },
);

const emit = defineEmits<{ openExplore: [] }>();

const visible = ref(false);
const rect = reactive({ top: 0, left: 0, width: 0, height: 0, bottom: 0, right: 0 });
let showTimer: number | undefined;
let target: HTMLElement | null = null;

function inferKey() {
  const seg = window.location.pathname.split('/').filter(Boolean)[0] || '';
  return seg || 'main';
}

const storageKey = computed(() => `px-guide-explore-v1:${props.guideKey || inferKey()}`);

function hasSeen() {
  try {
    return localStorage.getItem(storageKey.value) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(storageKey.value, '1');
  } catch {
    /* 隐私模式下 localStorage 可能不可用，忽略即可 */
  }
}

function measure() {
  if (!target) target = document.querySelector<HTMLElement>(props.anchorSelector);
  if (!target) return false;
  const r = target.getBoundingClientRect();
  // 按钮不可见（例如小账本桌面端不显示公共顶栏）时本轮先不展示，也不写已读标记
  if (r.width === 0 || r.height === 0) return false;
  rect.top = r.top;
  rect.left = r.left;
  rect.width = r.width;
  rect.height = r.height;
  rect.bottom = r.bottom;
  rect.right = r.right;
  return true;
}

function dismiss(openExplore = false) {
  visible.value = false;
  markSeen();
  removeListeners();
  if (openExplore) emit('openExplore');
}

const spotStyle = computed(() => ({
  top: `${rect.top - 5}px`,
  left: `${rect.left - 5}px`,
  width: `${rect.width + 10}px`,
  height: `${rect.height + 10}px`,
}));

// 气泡固定定位：右边缘尽量与按钮对齐，手机端留出 12px 不超出屏幕
const tipStyle = computed(() => {
  const gap = Math.max(12, window.innerWidth - rect.right);
  return {
    top: `${rect.bottom + 16}px`,
    right: `${gap}px`,
  };
});

// 小箭头指回按钮中心
const arrowStyle = computed(() => {
  const gap = Math.max(12, window.innerWidth - rect.right);
  const centerX = rect.left + rect.width / 2;
  const tipRight = window.innerWidth - gap;
  const right = Math.max(12, Math.min(250, tipRight - centerX - 7));
  return { right: `${right}px` };
});

function onResize() {
  if (visible.value && !measure()) visible.value = false;
}

function onKey(e: KeyboardEvent) {
  if (visible.value && e.key === 'Escape') dismiss(false);
}

function addListeners() {
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onResize, { passive: true, capture: true });
  document.addEventListener('keydown', onKey);
}

function removeListeners() {
  window.removeEventListener('resize', onResize);
  window.removeEventListener('scroll', onResize, true);
  document.removeEventListener('keydown', onKey);
}

onMounted(() => {
  if (hasSeen()) return;
  showTimer = window.setTimeout(() => {
    if (hasSeen()) return;
    if (!measure()) return;
    visible.value = true;
    addListeners();
  }, props.delay);
});

onBeforeUnmount(() => {
  if (showTimer) window.clearTimeout(showTimer);
  removeListeners();
});
</script>

<template>
  <Teleport to="body">
    <Transition name="px-guide-fade">
      <div
        v-if="visible"
        class="px-guide-root"
        role="dialog"
        aria-modal="false"
        aria-label="新手指引"
        @click.self="dismiss(false)"
      >
        <div class="px-guide-spot" :style="spotStyle" aria-hidden="true" />

        <div class="px-guide-tip" :style="tipStyle" role="document" @click.stop>
          <i class="px-guide-arrow" :style="arrowStyle" aria-hidden="true" />
          <p class="px-guide-title">发现更多好应用</p>
          <p class="px-guide-text">
            点这里打开「任意门」，里面有<b>小账本、每日健身打卡、听文、旅行攻略</b>等好多应用，一个账号都能用。
          </p>
          <div class="px-guide-actions">
            <button type="button" class="px-guide-btn ghost" @click="dismiss(false)">知道了</button>
            <button type="button" class="px-guide-btn primary" @click="dismiss(true)">打开任意门看看</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.px-guide-root {
  position: fixed;
  inset: 0;
  z-index: 1200;
}

/* 聚光灯：透明中心 + 超大的半透明外圈阴影，把整个页面压暗只留任意门按钮 */
.px-guide-spot {
  position: fixed;
  border-radius: 13px;
  pointer-events: none;
  box-shadow:
    0 0 0 2px #fff,
    0 0 0 4px var(--brand, #ff2b4e),
    0 0 0 9999px rgba(16, 16, 26, 0.62);
  animation: px-guide-pulse 1.6s ease-in-out infinite;
}

@keyframes px-guide-pulse {
  0%, 100% { box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--brand, #ff2b4e), 0 0 0 9999px rgba(16, 16, 26, 0.62); }
  50% { box-shadow: 0 0 0 2px #fff, 0 0 0 6px rgba(255, 43, 78, 0.45), 0 0 0 9999px rgba(16, 16, 26, 0.62); }
}

.px-guide-tip {
  position: fixed;
  width: min(300px, calc(100vw - 24px));
  box-sizing: border-box;
  padding: 14px 15px 13px;
  border-radius: 14px;
  background: #fff;
  color: var(--ink, #1b1b1f);
  box-shadow: 0 16px 44px rgba(16, 16, 26, 0.24);
  animation: px-guide-pop 0.18s ease-out both;
}

@keyframes px-guide-pop {
  from { opacity: 0; transform: translateY(-6px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.px-guide-arrow {
  position: absolute;
  top: -6px;
  width: 12px;
  height: 12px;
  background: #fff;
  border-radius: 2px;
  transform: rotate(45deg);
}

.px-guide-title {
  margin: 0 0 6px;
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.4;
}

.px-guide-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--ink-2, #4b4b53);
}

.px-guide-text b {
  color: var(--ink, #1b1b1f);
  font-weight: 600;
}

.px-guide-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.px-guide-btn {
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: background 0.15s ease, opacity 0.15s ease;
}

.px-guide-btn.ghost {
  background: var(--bg-3, #f4f4f7);
  color: var(--ink-2, #4b4b53);
}

.px-guide-btn.ghost:hover {
  background: #e9e9ef;
}

.px-guide-btn.primary {
  background: var(--brand, #ff2b4e);
  color: #fff;
}

.px-guide-btn.primary:hover {
  opacity: 0.9;
}

.px-guide-fade-enter-active,
.px-guide-fade-leave-active {
  transition: opacity 0.18s ease;
}

.px-guide-fade-enter-from,
.px-guide-fade-leave-to {
  opacity: 0;
}
</style>
