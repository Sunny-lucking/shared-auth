<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import HeaderActions from './HeaderActions.vue';
import GuideTip from './GuideTip.vue';
import SharedIcon from './SharedIcon.vue';
import { useSpaNav } from './nav.js';
import type { HeaderBrand, HeaderNavItem } from './header.js';

/**
 * 共享头部（与「小账本」同款）：
 * - 左：品牌区（方形字标 / 自定义 logo 插槽 + 品牌名 + 一行副标题），点击回首页
 * - 中（可选）：桌面端导航胶囊（手机端由各应用底部 Tab 承担）
 * - 右：「任意门」探索菜单 + 游客「登录」文字 / 已登录头像（me-to，可整页跳转）
 * - 插槽：logo（替换字标）、actions（放在账号区左侧的额外动作，如听文的「最近 N 篇」）
 */
const props = withDefaults(
  defineProps<{
    brand: HeaderBrand;
    nav?: HeaderNavItem[];
    /** 当前激活的导航 key */
    current?: string;
    /** 已登录头像点击去向，默认 '/me' */
    meTo?: string;
    /** true 时头像为整页跳转（目标路径属于主站/其他应用，不走本应用路由） */
    meExternal?: boolean;
    /** 是否显示任意门，默认显示 */
    explore?: boolean;
    /** 是否在品牌左侧显示返回按钮（详情/发布等子页面使用） */
    back?: boolean;
    /** 游客点击「登录」时跳转的独立登录页路径；为空则打开共享登录弹窗 */
    loginTo?: string;
    /** 首次进入应用时是否展示「任意门」新手指引，默认开启 */
    guide?: boolean;
    /** 新手指引的 localStorage 区分 key（每个应用不同）；不传则按路径前缀推断 */
    guideKey?: string;
  }>(),
  {
    nav: () => [],
    current: '',
    meTo: '/me',
    meExternal: false,
    explore: true,
    back: false,
    loginTo: '',
    guide: true,
    guideKey: '',
  },
);
const emit = defineEmits<{ back: [] }>();

const headerActionsRef = ref<InstanceType<typeof HeaderActions> | null>(null);
function openExplore() {
  headerActionsRef.value?.openExplore();
}

// 注意：变量不能叫 nav（会与模板里的 prop `nav` 重名）
const spaNav = useSpaNav();
const scrolled = ref(false);

function onScroll() {
  scrolled.value = window.scrollY > 6;
}
onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));

function goHome(e: MouseEvent) {
  spaNav(e, props.brand.to || '/');
}
function goNav(e: MouseEvent, to: string) {
  spaNav(e, to);
}
</script>

<template>
  <header class="px-header" :class="{ scrolled }">
    <div class="px-inner">
      <button v-if="back" type="button" class="px-back" aria-label="返回" @click="emit('back')">
        <SharedIcon name="back" :size="18" />
      </button>

      <a :href="brand.to || '/'" class="px-brand" :aria-label="brand.ariaLabel || brand.name" @click="goHome">
        <slot name="logo">
          <span class="px-mark">{{ brand.mark || brand.name.slice(0, 1) }}</span>
        </slot>
        <span class="px-brand-text">
          <span class="px-name">{{ brand.name }}</span>
          <span v-if="brand.sub" class="px-sub">{{ brand.sub }}</span>
        </span>
      </a>

      <nav v-if="nav.length" class="px-nav" aria-label="主导航">
        <a
          v-for="n in nav"
          :key="n.key"
          :href="n.to"
          class="px-nav-item"
          :class="{ active: current === n.key }"
          :aria-current="current === n.key ? 'page' : undefined"
          @click="goNav($event, n.to)"
        >
          {{ n.label }}
          <i v-if="n.badge" class="px-nav-badge">{{ typeof n.badge === 'number' && n.badge > 99 ? '99+' : n.badge }}</i>
        </a>
      </nav>

      <div class="px-actions">
        <slot name="actions" />
        <HeaderActions
          ref="headerActionsRef"
          :explore="explore"
          :me-to="meTo"
          :me-external="meExternal"
          :login-to="loginTo"
        />
      </div>
    </div>

    <GuideTip v-if="explore && guide" :guide-key="guideKey" @open-explore="openExplore" />
  </header>
</template>

<style scoped>
.px-header {
  position: sticky;
  top: 0;
  z-index: 60;
  height: var(--header-h, 56px);
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: saturate(180%) blur(14px);
  -webkit-backdrop-filter: saturate(180%) blur(14px);
  border-bottom: 1px solid var(--line, #eeeef2);
  transition: background 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}

.px-header.scrolled {
  background: rgba(255, 255, 255, 0.96);
  border-bottom-color: transparent;
  box-shadow: 0 6px 20px rgba(20, 16, 24, 0.08);
}

.px-inner {
  height: 100%;
  max-width: var(--max-w, 1120px);
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.px-back {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  color: var(--ink-2, #4b4b53);
  background: transparent;
  border: 0;
  cursor: pointer;
  flex: none;
  transition: background 0.15s ease, color 0.15s ease;
}

.px-back:hover {
  background: var(--bg-3, #f4f4f7);
  color: var(--brand, #ff2b4e);
}

.px-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  min-width: 0;
  color: inherit;
}

.px-brand:hover .px-name {
  color: var(--brand, #ff2b4e);
}

/* 默认字标：珊瑚红渐变方块，每 11 秒轻轻翻一次面（同小账本） */
.px-mark {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: linear-gradient(145deg, #ff4d68, #ff2b4e);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex: none;
  box-shadow: 0 4px 12px rgba(255, 43, 78, 0.26);
  backface-visibility: visible;
  transform-style: preserve-3d;
  animation: px-coin 11s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes px-coin {
  0%,
  82% {
    transform: perspective(260px) rotateY(0deg) rotateX(0deg);
  }
  88% {
    transform: perspective(260px) rotateY(180deg) rotateX(6deg);
  }
  94%,
  100% {
    transform: perspective(260px) rotateY(360deg) rotateX(0deg);
  }
}

.px-brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.22;
}

.px-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.2px;
  color: var(--ink, #1b1b1f);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.15s ease;
}

.px-sub {
  font-size: 11px;
  color: var(--ink-3, #7a7a84);
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.px-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 8px;
  min-width: 0;
}

.px-nav-item {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 13px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 500;
  color: var(--ink-2, #4b4b53);
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;
}

.px-nav-item:hover {
  background: var(--bg-3, #f4f4f7);
  color: var(--ink, #1b1b1f);
}

.px-nav-item.active {
  color: var(--brand, #ff2b4e);
  background: var(--brand-soft, #fff1f3);
  font-weight: 600;
}

.px-nav-badge {
  position: absolute;
  top: 0;
  right: 0;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--brand, #ff2b4e);
  color: #fff;
  font-size: 10px;
  font-style: normal;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
}

.px-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  min-width: 0;
}

@media (max-width: 899px) {
  .px-inner {
    gap: 10px;
    padding: 0 14px;
  }

  .px-back {
    width: 32px;
    height: 32px;
    margin-left: -4px;
  }

  .px-nav {
    display: none;
  }
}

@media (max-width: 420px) {
  .px-mark {
    width: 28px;
    height: 28px;
    font-size: 15px;
  }

  .px-name {
    font-size: 15.5px;
  }

  .px-sub {
    font-size: 10.5px;
  }
}

@media (max-width: 340px) {
  .px-sub {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .px-mark {
    animation: none;
  }
}
</style>
