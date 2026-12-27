/** 任意门入口访问记录：点过哪个应用，就把它对应的 NEW 角标收起（按浏览器本地记录） */
const VISITED_KEY = 'px-explore-visited-v1';

export function getVisitedChannels(): string[] {
  try {
    const raw = localStorage.getItem(VISITED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markChannelVisited(id: string): void {
  if (!id) return;
  try {
    const list = getVisitedChannels();
    if (!list.includes(id)) {
      list.push(id);
      localStorage.setItem(VISITED_KEY, JSON.stringify(list));
    }
  } catch {
    /* localStorage 不可用时忽略 */
  }
}

/** 是否展示入口角标：NEW 角标在用户访问过对应入口后隐藏，其他角标（数字等）照常显示 */
export function shouldShowChannelBadge(badge: string | undefined, id: string, visited: Set<string>): boolean {
  if (!badge) return false;
  if (badge === 'NEW' && visited.has(id)) return false;
  return true;
}
