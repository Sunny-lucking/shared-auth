<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { authToast, useAuthStore } from "./store.js";

const auth = useAuthStore();

const email = ref("");
const code = ref("");
const sending = ref(false);
const submitting = ref(false);
const countdown = ref(0);
const codeFocused = ref(false);
const devCode = ref("");
const sentTo = ref("");
const error = ref("");
let timer: number | undefined;

function onCodeInput(): void {
  const cleaned = code.value.replace(/\D/g, "").slice(0, 6);
  if (cleaned !== code.value) code.value = cleaned;
}

const emailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim()));
const canSend = computed(() => emailValid.value && !sending.value && countdown.value === 0);
const canLogin = computed(() => emailValid.value && code.value.trim().length === 6 && !submitting.value);

function stopTimer(): void {
  if (timer) window.clearInterval(timer);
  timer = undefined;
}

watch(
  () => auth.sheetOpen,
  (open) => {
    document.body.classList.toggle("no-scroll", open);
    if (open) {
      error.value = "";
      code.value = "";
      window.addEventListener("keydown", onKeydown);
    } else {
      window.removeEventListener("keydown", onKeydown);
    }
  }
);

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && auth.sheetOpen) auth.closeLogin();
}

onBeforeUnmount(() => {
  document.body.classList.remove("no-scroll");
  window.removeEventListener("keydown", onKeydown);
  stopTimer();
});

async function send(): Promise<void> {
  if (!canSend.value) return;
  sending.value = true;
  error.value = "";
  try {
    const res = await auth.sendCode(email.value.trim());
    devCode.value = res.devCode || "";
    sentTo.value = res.sent ? email.value.trim() : "";
    code.value = "";
    countdown.value = 60;
    stopTimer();
    timer = window.setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) stopTimer();
    }, 1000);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "发送失败";
  } finally {
    sending.value = false;
  }
}

async function submit(): Promise<void> {
  if (!canLogin.value) return;
  submitting.value = true;
  error.value = "";
  try {
    const res = await auth.loginWithCode(email.value.trim(), code.value.trim());
    auth.user = res.user;
    auth.closeLogin();
    authToast(`已登录：${res.user.name}`, "success");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "登录失败";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="ag-sheet">
      <div v-if="auth.sheetOpen" class="ag-sheet-root" @click.self="auth.closeLogin()">
        <section class="ag-sheet" role="dialog" aria-modal="true" aria-label="登录培歌行账号">
          <div class="ag-sheet-handle" />
          <button type="button" class="ag-close" aria-label="关闭" @click="auth.closeLogin()">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>

          <div class="ag-box">
            <div class="ag-brand">
              <span class="ag-mark">行</span>
              <span class="ag-name">培歌行</span>
              <span class="ag-slogan">行天下</span>
            </div>

            <h1>登录</h1>
            <p class="ag-sub">用邮箱验证码登录，不用记密码；第一次登录会自动创建账号。</p>

            <div class="ag-form">
              <label class="ag-field">
                <span>邮箱</span>
                <div class="ag-input-row">
                  <input
                    v-model="email"
                    type="email"
                    inputmode="email"
                    autocomplete="email"
                    placeholder="you@example.com"
                    @keydown.enter.prevent="send"
                  />
                  <button class="ag-send" type="button" :disabled="!canSend" @click="send">
                    {{ countdown > 0 ? `${countdown}s 后重发` : sending ? "发送中…" : "获取验证码" }}
                  </button>
                </div>
              </label>

              <label class="ag-field">
                <span>验证码</span>
                <div class="ag-code-wrap" :class="{ focused: codeFocused }">
                  <input
                    v-model="code"
                    class="ag-code-real"
                    type="text"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    maxlength="6"
                    aria-label="6 位验证码"
                    @input="onCodeInput"
                    @focus="codeFocused = true"
                    @blur="codeFocused = false"
                    @keydown.enter.prevent="submit"
                  />
                  <div class="ag-code-cells" aria-hidden="true">
                    <span
                      v-for="i in 6"
                      :key="i"
                      class="ag-cell"
                      :class="{
                        'ag-filled': code.length >= i,
                        'ag-active': codeFocused && code.length === i - 1,
                      }"
                    >
                      {{ code[i - 1] || "" }}
                    </span>
                  </div>
                </div>
              </label>

              <p v-if="devCode" class="ag-dev-code">
                演示模式：没有接邮件服务，验证码是 <b>{{ devCode }}</b>
              </p>
              <p v-else-if="sentTo" class="ag-sent">
                <span>验证码已发送到 <b>{{ sentTo }}</b>，请到邮箱查收（也看看垃圾箱）</span>
              </p>

              <p v-if="error" class="ag-error">{{ error }}</p>

              <button class="ag-submit" type="button" :disabled="!canLogin" @click="submit">
                {{ submitting ? "登录中…" : "登录" }}
              </button>
            </div>

            <div class="ag-tips">
              <p>验证码 10 分钟内有效，每分钟可重发一次</p>
              <p>验证码会发到你的邮箱，没收到记得看看垃圾箱</p>
            </div>

            <button type="button" class="ag-guest" @click="auth.closeLogin()">先随便逛逛</button>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.ag-sheet-root {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(20, 20, 30, 0.34);
}

.ag-sheet {
  position: relative;
  width: min(560px, 100%);
  max-height: calc(100dvh - 24px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  border-radius: var(--r-xl, 22px) var(--r-xl, 22px) 0 0;
  background: var(--paper, #fff);
  box-shadow: 0 -12px 40px rgba(20, 20, 30, 0.16);
}

.ag-sheet-handle {
  width: 36px;
  height: 4px;
  margin: 8px auto 0;
  border-radius: 999px;
  background: var(--line-strong, #e3e3ea);
}

.ag-close {
  position: absolute;
  top: 12px;
  right: 14px;
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  color: var(--muted, #7a7a84);
}

.ag-close:hover {
  color: var(--brand, var(--coral, #ff2b4e));
}

.ag-box {
  padding: 16px 20px calc(22px + var(--safe-bottom, 0px));
}

.ag-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 18px;
}

.ag-mark {
  width: 36px;
  height: 36px;
  border-radius: 11px;
  background: var(--brand, var(--coral, #ff2b4e));
  color: #fff;
  font-size: 19px;
  font-weight: 700;
  display: grid;
  place-items: center;
  box-shadow: 0 6px 16px rgba(255, 43, 78, 0.3);
}

.ag-name {
  font-size: 17px;
  font-weight: 700;
}

.ag-slogan {
  font-size: 12px;
  font-weight: 500;
  color: var(--brand, var(--coral, #ff2b4e));
  background: var(--brand-soft, #fff1f3);
  padding: 2px 8px;
  border-radius: 999px;
  margin-left: 2px;
}

h1 {
  margin: 0;
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.ag-sub {
  margin: 8px 0 0;
  font-size: 13.5px;
  color: var(--ink-3, var(--muted, #7a7a84));
  line-height: 1.7;
}

.ag-form {
  margin-top: 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.ag-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.ag-field > span {
  font-size: 12.5px;
  color: var(--ink-3, var(--muted, #7a7a84));
}

.ag-input-row {
  display: flex;
  gap: 8px;
}

.ag-field input:not(.ag-code-real),
.ag-send {
  height: 46px;
  border-radius: var(--r-md, 12px);
  font-size: 14px;
}

.ag-field input:not(.ag-code-real) {
  flex: 1;
  min-width: 0;
  padding: 0 14px;
  border: 1px solid var(--line-2, var(--line-strong, #e3e3ea));
  background: #fff;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.ag-field input:not(.ag-code-real):focus {
  border-color: #ffb7c4;
  box-shadow: 0 0 0 3px rgba(255, 43, 78, 0.08);
}

.ag-send {
  flex: none;
  padding: 0 14px;
  border: 1px solid var(--line-2, var(--line-strong, #e3e3ea));
  background: #fff;
  color: var(--brand, var(--coral, #ff2b4e));
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.ag-send:disabled {
  color: var(--muted-2, #9b9ba4);
  background: var(--bg-2, var(--paper-warm, #fafafb));
  cursor: not-allowed;
}

.ag-code-wrap {
  position: relative;
}

.ag-code-real {
  position: absolute;
  inset: 0;
  z-index: 2;
  width: 100%;
  height: 100%;
  padding: 0;
  border: none;
  background: transparent;
  opacity: 0;
  font-size: 16px;
  caret-color: transparent;
}

.ag-code-cells {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
}

.ag-cell {
  height: 54px;
  border-radius: var(--r-md, 12px);
  border: 1px solid var(--line-2, var(--line-strong, #e3e3ea));
  background: #fff;
  display: grid;
  place-items: center;
  font-size: 21px;
  font-weight: 700;
  color: var(--ink);
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
}

.ag-cell.ag-filled {
  border-color: #ffc9d4;
  background: #fff7f9;
}

.ag-cell.ag-active {
  border-color: var(--brand, var(--coral, #ff2b4e));
  box-shadow: 0 0 0 3px rgba(255, 43, 78, 0.1);
}

.ag-cell.ag-active::after {
  content: "";
  width: 2px;
  height: 22px;
  border-radius: 1px;
  background: var(--brand, var(--coral, #ff2b4e));
  animation: ag-caret-blink 1s steps(1) infinite;
}

@keyframes ag-caret-blink {
  50% {
    opacity: 0;
  }
}

.ag-dev-code {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff8ec;
  border: 1px solid #ffe6c2;
  font-size: 12.5px;
  color: #96601a;
}

.ag-dev-code b {
  letter-spacing: 1px;
  color: #7a4b0f;
}

.ag-sent {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f0faf3;
  border: 1px solid #cfeeda;
  font-size: 12.5px;
  line-height: 1.6;
  color: #14713d;
}

.ag-sent b {
  font-weight: 600;
  word-break: break-all;
}

.ag-error {
  margin: 0;
  font-size: 12.5px;
  color: var(--brand, var(--coral, #ff2b4e));
}

.ag-submit {
  width: 100%;
  height: 46px;
  border-radius: var(--r-md, 12px);
  background: var(--brand, var(--coral, #ff2b4e));
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(255, 43, 78, 0.24);
}

.ag-submit:hover:not(:disabled) {
  background: var(--brand-dark, var(--coral-deep, #e01f3f));
}

.ag-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
}

.ag-tips {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.ag-tips p {
  margin: 0;
  font-size: 12px;
  color: var(--muted, #7a7a84);
}

.ag-guest {
  display: block;
  margin: 20px auto 0;
  font-size: 13px;
  color: var(--ink-3, var(--muted, #7a7a84));
}

.ag-guest:hover {
  color: var(--brand, var(--coral, #ff2b4e));
}

.ag-sheet-enter-active,
.ag-sheet-leave-active {
  transition: opacity 0.2s ease;
}

/* 关闭动画期间不再拦截下层点击（例如登录后立刻点退出/其他按钮） */
.ag-sheet-leave-active {
  pointer-events: none;
}

.ag-sheet-enter-active .ag-sheet,
.ag-sheet-leave-active .ag-sheet {
  transition: transform 0.22s ease;
}

.ag-sheet-enter-from,
.ag-sheet-leave-to {
  opacity: 0;
}

.ag-sheet-enter-from .ag-sheet,
.ag-sheet-leave-to .ag-sheet {
  transform: translateY(100%);
}

@media (max-width: 640px) {
  h1 {
    font-size: 24px;
  }

  .ag-code-cells {
    gap: 6px;
  }

  .ag-cell {
    height: 50px;
    font-size: 19px;
  }

  .ag-field input:not(.ag-code-real),
  .ag-send {
    height: 48px;
  }
}
</style>
