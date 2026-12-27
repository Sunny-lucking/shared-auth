<script setup lang="ts">
import { ref } from 'vue';
import { useAuthStore } from './store.js';
import { useSpaNav } from './nav.js';
import ExploreMenu from './ExploreMenu.vue';
import UserAvatar from './UserAvatar.vue';

/**
 * 头部右侧账号区（参考小账本 / 主站）：任意门 + 游客「登录」文字 / 已登录头像。
 * 不再显示昵称与退出按钮；退出登录保留在各自「我的」页。
 */
const props = withDefaults(
  defineProps<{ explore?: boolean; meTo?: string; meExternal?: boolean; loginTo?: string }>(),
  {
    explore: true,
    meTo: '/me',
    meExternal: false,
    loginTo: '',
  },
);

const auth = useAuthStore();
const nav = useSpaNav();

function onMe(e: MouseEvent) {
  // meExternal：跳到其他应用/主站的路径（如听文的 /me 在主站），交给浏览器整页跳转
  if (props.meExternal) return;
  nav(e, props.meTo);
}

function onLogin(e: MouseEvent) {
  // loginTo：宿主有独立登录页（如主站手机号一键登录）时直接跳转，不走邮箱登录弹窗
  if (props.loginTo) {
    nav(e, props.loginTo);
    return;
  }
  auth.openLogin();
}

const exploreRef = ref<InstanceType<typeof ExploreMenu> | null>(null);

/** 供公共头部的新手指引调用：直接展开任意门面板 */
function openExplore() {
  exploreRef.value?.open();
}
defineExpose({ openExplore });
</script>

<template>
  <div class="px-account">
    <ExploreMenu v-if="explore" ref="exploreRef" />

    <button v-if="!auth.user" type="button" class="px-login" @click="onLogin">登录</button>

    <a v-else :href="meTo" class="px-avatar-btn" :title="auth.user.email || '我的'" @click="onMe">
      <UserAvatar :name="auth.user.name" :color="auth.user.avatarColor" :src="auth.user.avatar" :size="32" />
    </a>
  </div>
</template>

<style scoped>
.px-account {
  display: flex;
  align-items: center;
  gap: 8px;
}

.px-login {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink-2, #4b4b53);
  padding: 0 4px;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.px-login:hover {
  color: var(--brand, #ff2b4e);
}

.px-avatar-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--bg-3, #f4f4f7);
  color: var(--ink-2, #4b4b53);
  display: grid;
  place-items: center;
  overflow: hidden;
  flex: none;
  transition: background 0.15s ease, transform 0.12s ease;
}

.px-avatar-btn:hover {
  background: #ececf1;
}

.px-avatar-btn:active {
  transform: scale(0.92);
}
</style>
