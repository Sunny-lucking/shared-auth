export interface MessageUserCard {
  id: string;
  name: string;
  avatarColor: string;
  avatar?: string | null;
  bio?: string;
}

export interface MessageAudioClip {
  url: string;
  duration: number;
}

export interface MessageImageClip {
  url: string;
  width?: number | null;
  height?: number | null;
}

export interface MessageItem {
  id: string;
  text: string;
  audio?: MessageAudioClip | null;
  image?: MessageImageClip | null;
  sticker?: string | null;
  senderId: string;
  mine: boolean;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  other: MessageUserCard | null;
  lastText: string;
  lastKind?: 'text' | 'voice' | 'image' | 'sticker';
  lastSenderId: string | null;
  lastAt: string;
  unread: number;
}

export type MessagePayload =
  | string
  | {
      text?: string;
      audio?: MessageAudioClip;
      image?: MessageImageClip;
      sticker?: string;
    };
