export interface HeaderBrand {
  /** 品牌名（如 每日健身打卡 / 听文） */
  name: string;
  /** 副标题（一行小字，如 每天动一动） */
  sub?: string;
  /** 未使用 logo 插槽时的方形字标字符（如 健） */
  mark?: string;
  /** 点击品牌跳转地址，默认 '/' */
  to?: string;
  /** 无障碍标签 */
  ariaLabel?: string;
}

export interface HeaderNavItem {
  key: string;
  label: string;
  to: string;
  /** 可选角标（如未读消息数），超过 99 显示 99+ */
  badge?: number | string;
}
