import { getToken } from './auth-storage.js';

function getCounterEl() {
  return document.getElementById('nav-unread-badge');
}

export async function refreshUnreadBadge() {
  const el = getCounterEl();
  if (!el) return;
  const token = getToken();
  if (!token) { el.hidden = true; el.textContent = ''; return; }
  try {
    const base = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api');
    const res = await fetch(`${base}/notifications/unread-count`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('fail');
    const data = await res.json();
    const count = Number(data?.unreadCount || 0);
    if (count > 0) {
      el.hidden = false;
      el.textContent = count > 99 ? '99+' : String(count);
    } else {
      el.hidden = true;
      el.textContent = '';
    }
  } catch {
    // silencioso
  }
}

export function startUnreadBadgePolling(intervalMs = 20000) {
  refreshUnreadBadge();
  if (window.__anUnreadPoll) window.clearInterval(window.__anUnreadPoll);
  window.__anUnreadPoll = window.setInterval(() => {
    if (!document.hidden) refreshUnreadBadge();
  }, intervalMs);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshUnreadBadge();
  });
}
