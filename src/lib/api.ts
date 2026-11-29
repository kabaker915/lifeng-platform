export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const SITES_MODE = import.meta.env.VITE_SITES === '1';
const API_BASE = SITES_MODE ? '/functions/v1/app/api' : '/api';
const GUEST_TOKEN_KEY = 'lifeng_guest_token';

export function getGuestToken(): string | null {
  try {
    return window.localStorage.getItem(GUEST_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setGuestToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(GUEST_TOKEN_KEY, token);
    else window.localStorage.removeItem(GUEST_TOKEN_KEY);
  } catch {
    // localStorage can be unavailable in restricted browsing contexts.
  }
}

const ERROR_MESSAGES: Record<string, string> = {
  session_required: '登录状态已失效，请刷新页面重新进入。',
  login_required: '请先登录后再继续。',
  invalid_user_context: '登录状态异常，请重新登录。',
  service_unavailable: '服务暂时不可用，请稍后再试。',
  database_invalid_operation: '数据服务还没有准备好，请稍后再试。',
  invalid_input: '提交内容有误，请检查后重试。',
  payload_too_large: '提交内容过长，请精简后再试。',
  not_found: '内容不存在或已被移除。',
  write_conflict: '内容刚刚有更新，请刷新后再试。',
  idempotency_conflict: '这次提交与之前的记录不一致，请刷新后核对。',
  network_error: '网络连接异常，请检查网络后重试。',
};

function friendlyMessage(raw: unknown, status: number): string {
  const message = typeof raw === 'string' ? raw : '';
  if (ERROR_MESSAGES[message]) return ERROR_MESSAGES[message];
  if (/[\u4e00-\u9fa5]/.test(message)) return message;
  if (status === 401) return '登录状态已失效，请刷新页面重新进入。';
  if (status >= 500) return '服务暂时不可用，请稍后再试。';
  if (message) return '操作没有完成，请稍后再试。';
  return `请求失败（${status}）`;
}

interface ApiInit {
  method?: string;
  body?: unknown;
}

export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  const guestToken = getGuestToken();
  if (guestToken) headers['X-Lifeng-Guest'] = guestToken;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: init.method || (init.body !== undefined ? 'POST' : 'GET'),
      credentials: 'include',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, ERROR_MESSAGES.network_error);
  }
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json() : null;
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('lifeng:unauthorized'));
    }
    throw new ApiError(res.status, friendlyMessage(data?.error, res.status));
  }
  return data as T;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${formatDate(iso)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function relativeDay(iso: string): string {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - d.getTime()) / 86400000);
  if (diff <= 0) return '今天';
  if (diff === 1) return '昨天';
  if (diff < 7) return `${diff} 天前`;
  return formatDate(iso);
}
