import { getCurrentInstance, type ComponentInternalInstance } from 'vue';

/**
 * 共享头部里的站内链接点击：优先走宿主应用的 vue-router（$router 全局属性），
 * 避免共享包强依赖 vue-router；没有路由或带修饰键时退回浏览器默认整页跳转。
 */
export function navigateSpa(inst: ComponentInternalInstance | null, e: MouseEvent, to: string): void {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (!to.startsWith('/')) return;
  const router = inst?.appContext.config.globalProperties.$router as
    | { push?: (target: string) => Promise<unknown> | unknown }
    | undefined;
  if (router && typeof router.push === 'function') {
    e.preventDefault();
    void Promise.resolve(router.push(to)).catch(() => undefined);
  }
}

/** 供组件 setup 里取当前实例（事件回调里再调用 getCurrentInstance 会拿到 null） */
export function useSpaNav() {
  const inst = getCurrentInstance();
  return (e: MouseEvent, to: string) => navigateSpa(inst, e, to);
}
