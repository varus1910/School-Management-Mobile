import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { useAuth } from "../store/auth";
import { getErrorMessage } from "./error";

export const API_URL: string = import.meta.env.VITE_API_URL || "http://localhost:5196/api";

export const api = axios.create({ baseURL: API_URL, timeout: 60000 }); // database Neon có thể mất vài chục giây khi mới thức dậy

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    // giữ dạng giống lỗi của axios để dùng lại getErrorMessage
    public response?: { status: number; data: any },
  ) {
    super(message);
  }
}

// Server trả HTTP 200 kèm { statusCode: 50xxx, data }
function unwrapEnvelope(body: any) {
  return body && typeof body === "object" && "statusCode" in body ? body.data : body;
}

// Một số API còn bọc thêm { success, data }
function unwrapSuccess(body: any) {
  return body && typeof body === "object" && "success" in body && "data" in body ? body.data : body;
}

function expiresSoon(token: string) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp * 1000 - Date.now() < 2 * 60 * 1000;
  } catch {
    return false;
  }
}

let refreshing: Promise<void> | null = null;

// API refresh yêu cầu access token còn hạn, nên phải làm mới trước khi hết hạn
async function refreshSession() {
  const { accessToken, refreshToken, firebaseToken, user, setSession } = useAuth.getState();
  const response = await axios.post(
    `${API_URL}/auth/refresh`,
    { refreshToken },
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const data = unwrapSuccess(unwrapEnvelope(response.data));
  if (!data?.accessToken) throw new Error("refresh failed");
  setSession({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    firebaseToken: data.firebaseToken ?? firebaseToken,
    user,
  });
}

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const { accessToken, refreshToken } = useAuth.getState();
  const isAuthCall = config.url?.startsWith("/auth/login");
  if (accessToken && refreshToken && !isAuthCall && expiresSoon(accessToken)) {
    refreshing ??= refreshSession().finally(() => (refreshing = null));
    await refreshing.catch(() => {});
  }
  const token = useAuth.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function toError(body: any, status: number, isLogin: boolean) {
  // Token hết hạn hoặc không hợp lệ: đăng xuất, router sẽ đưa về trang đăng nhập
  if (status === 401 && !isLogin) useAuth.getState().clear();
  const detail = body?.data ?? body;
  const response = { status, data: detail };
  const message =
    body?.message || detail?.message || detail?.errorMessage || (detail?.errors || detail?.title ? getErrorMessage({ response }) : "");
  return new ApiError(message || "Đã có lỗi xảy ra, vui lòng thử lại", status, response);
}

api.interceptors.response.use(
  (response: AxiosResponse) => {
    const code = response.data?.statusCode;
    if (code >= 50400) {
      throw toError(response.data, code - 50000, !!response.config.url?.startsWith("/auth/login"));
    }
    response.data = unwrapEnvelope(response.data);
    return response;
  },
  (error: AxiosError<any>) => {
    if (!error.response) {
      throw new ApiError(
        error.code === "ECONNABORTED"
          ? "Máy chủ phản hồi quá lâu, vui lòng thử lại."
          : "Không kết nối được máy chủ. Hãy kiểm tra backend đã chạy chưa.",
        0,
      );
    }
    throw toError(error.response.data, error.response.status, !!error.config?.url?.startsWith("/auth/login"));
  },
);

export async function get<T>(url: string, params?: object): Promise<T> {
  return unwrapSuccess((await api.get<T>(url, { params })).data);
}
