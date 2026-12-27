/** 三站共享的用户公开资料（与培歌行 /api/auth/me 返回一致） */
export interface SharedUser {
  id: string;
  email: string;
  name: string;
  avatarColor: string;
  avatar: string | null;
  bio: string;
  favorites?: string[];
  following?: string[];
}

export type AuthUser = SharedUser;
