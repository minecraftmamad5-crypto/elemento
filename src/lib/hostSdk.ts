import type { HostContext, HostEnvironment, HostUserPreview } from '../types/app';

interface WebAppBackButton {
  isVisible?: boolean;
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick?: (cb: () => void) => void;
}

interface WebAppHaptic {
  impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void;
  notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
  selectionChanged?: () => void;
}

interface WebAppThemeParams {
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  button_color?: string;
  button_text_color?: string;
  secondary_bg_color?: string;
}

interface HostWebAppInstance {
  initData?: string;
  initDataUnsafe?: {
    auth_date?: number | string;
    user?: {
      id?: number;
      first_name?: string;
      last_name?: string;
      username?: string;
    };
  };
  platform?: string;
  colorScheme?: 'light' | 'dark';
  themeParams?: WebAppThemeParams;
  ready?: () => void;
  expand?: () => void;
  close?: () => void;
  openLink?: (url: string) => void;
  onEvent?: (eventType: string, cb: () => void) => void;
  offEvent?: (eventType: string, cb: () => void) => void;
  BackButton?: WebAppBackButton;
  HapticFeedback?: WebAppHaptic;
}

declare global {
  interface Window {
    Eitaa?: {
      WebApp?: HostWebAppInstance;
    };
  }
}

const AUTH_DATE_MAX_AGE_SECONDS = 24 * 60 * 60; // 24 hours freshness window

function getWebApp(): HostWebAppInstance | null {
  try {
    return window.Eitaa?.WebApp ?? null;
  } catch {
    return null;
  }
}

function detectEnvironment(webApp: HostWebAppInstance | null): HostEnvironment {
  const inIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  if (webApp && webApp.initData) {
    const plat = (webApp.platform || '').toLowerCase();
    if (plat.includes('android') || plat.includes('ios')) return 'android-webview';
    if (plat.includes('desktop') || plat.includes('tdesktop') || plat.includes('macos') || plat.includes('windows')) {
      return 'desktop-webview';
    }
    if (inIframe || plat.includes('web')) return 'web-iframe';
  }

  if (inIframe) return 'web-iframe';
  return 'browser';
}

function parseHexColor(val?: string): string | null {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null;
}

export function initializeHostSdk(): HostContext {
  const webApp = getWebApp();
  if (webApp) {
    try {
      webApp.ready?.();
      webApp.expand?.();
    } catch {
      // Gracefully ignore restricted host calls in preview sandboxes
    }
  }

  const rawInitData = typeof webApp?.initData === 'string' ? webApp.initData : '';
  const hasInitData = rawInitData.trim().length > 0;

  let authDateUnix: number | null = null;
  let authDateFresh: boolean | null = null;

  const rawAuthDate = webApp?.initDataUnsafe?.auth_date;
  if (rawAuthDate !== undefined && rawAuthDate !== null) {
    const parsed = Number(rawAuthDate);
    if (Number.isFinite(parsed) && parsed > 0) {
      authDateUnix = parsed;
      const nowSec = Math.floor(Date.now() / 1000);
      authDateFresh = nowSec - parsed >= -300 && nowSec - parsed <= AUTH_DATE_MAX_AGE_SECONDS;
    }
  }

  const unsafeUser = webApp?.initDataUnsafe?.user;
  const userPreview: HostUserPreview | null = unsafeUser
    ? {
        id: typeof unsafeUser.id === 'number' ? unsafeUser.id : undefined,
        firstName: typeof unsafeUser.first_name === 'string' ? unsafeUser.first_name.slice(0, 60) : undefined,
        lastName: typeof unsafeUser.last_name === 'string' ? unsafeUser.last_name.slice(0, 60) : undefined,
        username: typeof unsafeUser.username === 'string' ? unsafeUser.username.slice(0, 40) : undefined,
      }
    : null;

  const colorScheme =
    webApp?.colorScheme === 'dark' || webApp?.colorScheme === 'light'
      ? webApp.colorScheme
      : null;

  return {
    environment: detectEnvironment(webApp),
    sdkAvailable: Boolean(webApp),
    hasInitData,
    initDataRawLength: rawInitData.length,
    authDateUnix,
    authDateFresh,
    platform: typeof webApp?.platform === 'string' && webApp.platform ? webApp.platform : 'web-browser',
    colorScheme,
    userPreview,
    themeAccent: parseHexColor(webApp?.themeParams?.button_color),
  };
}

let activeBackHandler: (() => void) | null = null;

export function syncBackButton(isHome: boolean, onBack: () => void): () => void {
  const webApp = getWebApp();
  const bb = webApp?.BackButton;
  if (!bb) return () => {};

  try {
    if (activeBackHandler && bb.offClick) {
      bb.offClick(activeBackHandler);
    }
    activeBackHandler = onBack;
    if (isHome) {
      bb.hide();
    } else {
      bb.show();
      bb.onClick(onBack);
    }
  } catch {
    // Ignore host errors
  }

  return () => {
    try {
      if (bb.offClick && activeBackHandler === onBack) {
        bb.offClick(onBack);
        activeBackHandler = null;
      }
    } catch {
      // Ignore cleanup errors
    }
  };
}

export function triggerHaptic(type: 'light' | 'success' | 'warning' = 'light'): void {
  const haptic = getWebApp()?.HapticFeedback;
  if (!haptic) return;
  try {
    if (type === 'light') {
      haptic.selectionChanged?.();
    } else {
      haptic.notificationOccurred?.(type);
    }
  } catch {
    // No-op outside supported hosts
  }
}

export function openSafeExternalLink(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;

  const webApp = getWebApp();
  if (webApp?.openLink) {
    try {
      webApp.openLink(parsed.toString());
      return true;
    } catch {
      // Fall through to safe anchor click
    }
  }

  const anchor = document.createElement('a');
  anchor.href = parsed.toString();
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}

export function subscribeThemeChange(onChange: (scheme: 'light' | 'dark') => void): () => void {
  const webApp = getWebApp();
  if (!webApp?.onEvent) return () => {};
  const handler = () => {
    if (webApp.colorScheme === 'dark' || webApp.colorScheme === 'light') {
      onChange(webApp.colorScheme);
    }
  };
  try {
    webApp.onEvent('themeChanged', handler);
    return () => {
      webApp.offEvent?.('themeChanged', handler);
    };
  } catch {
    return () => {};
  }
}

export function getEnvironmentLabel(env: HostEnvironment): string {
  switch (env) {
    case 'android-webview':
      return 'محیط وب‌ویو موبایل';
    case 'desktop-webview':
      return 'محیط وب‌ویو دسکتاپ';
    case 'web-iframe':
      return 'محیط وب (آی‌فریم)';
    default:
      return 'مرورگر مستقل (حالت محلی)';
  }
}

export const CLOUDFLARE_VERIFIER_SNIPPET = `// Cloudflare Worker (رایگان تا ۱۰۰ هزار درخواست در روز)
// اعتبارسنجی امن initData و تاریخ انقضای auth_date در سمت سرور

const MAX_AGE_SECONDS = 86400; // ۲۴ ساعت

async function hmacSha256(keyData, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    typeof keyData === "string" ? enc.encode(keyData) : keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

function toHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualHex(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const { initData } = await request.json();
    if (!initData || typeof initData !== "string") {
      return Response.json({ ok: false, error: "missing_init_data" }, { status: 400 });
    }

    const params = new URLSearchParams(initData);
    const hash = params.get("hash") || "";
    const authDate = Number(params.get("auth_date") || 0);
    const now = Math.floor(Date.now() / 1000);

    if (!hash || !authDate || now - authDate > MAX_AGE_SECONDS || now - authDate < -300) {
      return Response.json({ ok: false, error: "expired_or_invalid_auth_date" }, { status: 401 });
    }

    params.delete("hash");
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => \`\${k}=\${v}\`)
      .join("\\n");

    const secretKey = await hmacSha256("WebAppData", env.BOT_TOKEN);
    const computedHash = toHex(await hmacSha256(secretKey, dataCheckString));

    if (!timingSafeEqualHex(computedHash, hash.toLowerCase())) {
      return Response.json({ ok: false, error: "invalid_signature" }, { status: 401 });
    }

    return Response.json({ ok: true, auth_date: authDate });
  },
};`;
