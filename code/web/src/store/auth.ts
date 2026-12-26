import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "admin" | "teacher" | "student" | "parent";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  avatarUrl?: string | null;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  firebaseToken: string | null;
  user: User | null;
  setSession: (s: Pick<AuthState, "accessToken" | "refreshToken" | "firebaseToken" | "user">) => void;
  updateUser: (patch: Partial<User>) => void;
  clear: () => void;
}

const empty = { accessToken: null, refreshToken: null, firebaseToken: null, user: null };

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      ...empty,
      setSession: (session) => set(session),
      updateUser: (patch) => set((s) => (s.user ? { user: { ...s.user, ...patch } } : s)),
      clear: () => set(empty),
    }),
    { name: "edumanage-auth" },
  ),
);
