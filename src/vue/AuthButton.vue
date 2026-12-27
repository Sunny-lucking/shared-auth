<script setup lang="ts">
import { useAuthStore } from "./store.js";

const auth = useAuthStore();
</script>

<template>
  <div class="ag-auth">
    <template v-if="auth.user">
      <span class="ag-chip" :title="auth.user.email">
        <i class="ag-dot" :style="{ background: auth.user.avatarColor || 'var(--coral, #ff2b4e)' }" />
        {{ auth.user.name }}
      </span>
      <button type="button" class="ag-out" title="退出登录" @click="auth.logout()">退出</button>
    </template>
    <button v-else type="button" class="ag-login" @click="auth.openLogin()">登录</button>
  </div>
</template>

<style scoped>
.ag-auth {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ag-chip,
.ag-login,
.ag-out {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  border: 1px solid var(--line, #eeeef2);
  border-radius: 999px;
  background: #fff;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.ag-chip {
  max-width: 140px;
  color: var(--ink-2);
  overflow: hidden;
  text-overflow: ellipsis;
}

.ag-dot {
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 999px;
}

.ag-login {
  border-color: var(--coral, #ff2b4e);
  color: var(--coral, #ff2b4e);
}

.ag-out {
  padding: 0 8px;
  color: var(--muted, #7a7a84);
}

.ag-login:hover,
.ag-out:hover {
  border-color: var(--coral, #ff2b4e);
  color: var(--coral, #ff2b4e);
}
</style>
