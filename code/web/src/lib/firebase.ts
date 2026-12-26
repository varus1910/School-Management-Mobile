// Firestore chỉ dùng để nhận tin realtime; gửi/xoá tin vẫn đi qua API backend
import { getApps, initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithCustomToken, signOut } from "firebase/auth";
import { collection, doc, getFirestore, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useAuth } from "../store/auth";
import type { MessageResponse } from "../types/conversation";

const env = import.meta.env;
export const firebaseReady = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);

function services() {
  const app =
    getApps()[0] ??
    initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    });
  return { auth: getAuth(app), db: getFirestore(app) };
}

// Đăng xuất web thì đăng xuất luôn Firebase
useAuth.subscribe((state, previous) => {
  if (firebaseReady && previous.user && !state.user) signOut(services().auth).catch(() => {});
});

export interface LiveConversation {
  id: string;
  lastMessage: MessageResponse | null;
  lastMessageAt: number;
  unread: number;
  recalledId?: string;
  members: string[];
  /** Số tin chưa đọc của từng thành viên, dùng để biết người kia đã xem chưa */
  unreadCounts: Record<string, number>;
}

/** Lắng nghe các cuộc trò chuyện của tôi; `failed` = true khi không kết nối được Firebase */
export function useLiveConversations() {
  const userId = useAuth((s) => s.user?.id);
  const token = useAuth((s) => s.firebaseToken);
  const [live, setLive] = useState<LiveConversation[]>([]);
  const [failed, setFailed] = useState(!firebaseReady);

  useEffect(() => {
    if (!firebaseReady || !userId) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const { auth, db } = services();
      await auth.authStateReady();
      if (auth.currentUser?.uid !== userId && token) {
        await signInWithCustomToken(auth, token).catch((e) => console.log("Firebase sign-in error:", e.code));
      }
      if (cancelled) return;
      stop = onSnapshot(
        query(collection(db, "conversations"), where("members", "array-contains", userId)),
        (snapshot) => {
          setFailed(false);
          setLive(
            snapshot.docs.map((doc) => {
              const data = doc.data();
              return {
                id: doc.id,
                lastMessage: typeof data.lastMessage === "object" ? data.lastMessage : null,
                lastMessageAt: data.lastMessageAt?.toMillis?.() ?? 0,
                unread: data.unreadCounts?.[userId] ?? 0,
                recalledId: data.lastRecalledMessage?.messageId,
                members: data.members ?? [],
                unreadCounts: data.unreadCounts ?? {},
              };
            }),
          );
        },
        (error) => {
          console.log("Firestore error:", error.code);
          setFailed(true);
        },
      );
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [userId, token]);

  return { live, failed };
}

/** Gọi `onNew` mỗi khi có thông báo hệ thống mới gửi cho tôi */
export function useLiveNotification(onNew: (title: string) => void) {
  const userId = useAuth((s) => s.user?.id);
  useEffect(() => {
    if (!firebaseReady || !userId) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    let lastId: string | undefined;
    const { auth, db } = services();
    // đăng nhập Firebase do useLiveConversations lo, ở đây chỉ chờ xong
    const unwatch = onAuthStateChanged(auth, (user) => {
      if (!user || cancelled || stop) return;
      stop = onSnapshot(
        doc(db, "notifications", userId),
        (snapshot) => {
          const last = snapshot.data()?.lastNoti;
          // lần đầu chỉ ghi nhớ, không báo lại thông báo cũ
          if (lastId !== undefined && last?.id && last.id !== lastId) onNew(last.title || "Bạn có thông báo mới");
          lastId = last?.id ?? "";
        },
        (error) => console.log("Firestore error:", error.code),
      );
    });
    return () => {
      cancelled = true;
      unwatch();
      stop?.();
    };
  }, [userId]);
}
