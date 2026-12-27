export { default as AuthButton } from "./AuthButton.vue";
export { default as LoginSheet } from "./LoginSheet.vue";
export { default as AppHeader } from "./AppHeader.vue";
export { default as HeaderActions } from "./HeaderActions.vue";
export { default as ExploreMenu } from "./ExploreMenu.vue";
export { channels, groupLabels, groupOrder } from "./channels.js";
export {
  getVisitedChannels,
  markChannelVisited,
  shouldShowChannelBadge,
} from "./channelVisited.js";
export type { ChannelItem, ChannelGroup } from "./channels.js";
export type { HeaderBrand, HeaderNavItem } from "./header.js";
export {
  configureAuthKit,
  authToast,
  useSharedAuthStore,
  useAuthStore,
  type AuthToast,
  type AuthToastKind
} from "./store.js";
export type { SharedUser, AuthUser } from "../types.js";

// 公共消息模块（会话列表 / 聊天页 / 未读数）：三个站点共用，接口由主站提供
export { default as MessagesList } from "./messages/MessagesList.vue";
export { default as MessageThread } from "./messages/MessageThread.vue";
export { configureMessages, messagesApi } from "./messages/api.js";
export { useMessagesStore } from "./messages/store.js";
export type {
  MessageUserCard,
  MessageItem,
  MessageAudioClip,
  MessageImageClip,
  ConversationSummary,
  MessagePayload,
} from "./messages/types.js";
