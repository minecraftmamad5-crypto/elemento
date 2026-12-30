import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { EventDetailView } from './components/EventDetailView';
import { EventModal } from './components/EventModal';
import { HomeView } from './components/HomeView';
import { ImportShareBanner } from './components/ImportShareBanner';
import { QuickCalcView } from './components/QuickCalcView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { TopNav } from './components/TopNav';
import {
  initializeHostSdk,
  setBackButtonState,
  subscribeThemeChange,
  triggerHaptic,
  watchHostSdkReady,
} from './lib/hostSdk';
import { decodeZeroServerShareHash } from './lib/share';
import {
  DEFAULT_SETTINGS,
  clearAllLocalData,
  loadEvents,
  loadSettings,
  saveEvents,
  saveSettings,
} from './lib/storage';
import type { AppSettings, AppView, EventGroup, EventTab, HostContext } from './types/app';

function viewToHash(view: AppView): string {
  switch (view.name) {
    case 'home':
      return '#/';
    case 'quick':
      return '#/quick';
    case 'reports':
      return '#/reports';
    case 'settings':
      return '#/settings';
    case 'event':
      return view.tab && view.tab !== 'expenses'
        ? `#/event/${encodeURIComponent(view.eventId)}/${view.tab}`
        : `#/event/${encodeURIComponent(view.eventId)}`;
  }
}

function hashToView(hash: string): AppView {
  const clean = hash.replace(/^#/, '') || '/';
  if (clean.startsWith('/quick')) return { name: 'quick' };
  if (clean.startsWith('/reports')) return { name: 'reports' };
  if (clean.startsWith('/settings')) return { name: 'settings' };
  const eventMatch = /^\/event\/([^/]+)(?:\/(expenses|settlement|budget|members))?/.exec(clean);
  if (eventMatch) {
    return {
      name: 'event',
      eventId: decodeURIComponent(eventMatch[1]),
      tab: (eventMatch[2] as EventTab) || 'expenses',
    };
  }
  return { name: 'home' };
}

export default function App() {
  const [events, setEvents] = useState<EventGroup[]>(() => loadEvents());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [hostContext, setHostContext] = useState<HostContext>(() => initializeHostSdk());
  const [view, setView] = useState<AppView>(() => hashToView(window.location.hash));
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventGroup | null>(null);
  const [pendingSharedEvent, setPendingSharedEvent] = useState<EventGroup | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hasChildModal, setHasChildModal] = useState(false);

  const historyStackRef = useRef<AppView[]>(
    view.name === 'home' ? [{ name: 'home' }] : [{ name: 'home' }, view]
  );
  const childModalCloseRef = useRef<(() => void) | null>(null);
  const suppressPopRef = useRef(false);

  const handleRegisterBackModal = useCallback((closeFn: (() => void) | null) => {
    childModalCloseRef.current = closeFn;
    setHasChildModal(Boolean(closeFn));
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Preload host WebView SDK & catch async SDK script readiness
  useEffect(() => {
    const stopWatch = watchHostSdkReady((ctx) => {
      setHostContext(ctx);
    });
    const unsubTheme = subscribeThemeChange((scheme) => {
      setSettings((prev) =>
        prev.theme === 'system' ? prev : { ...prev, theme: scheme }
      );
    });
    return () => {
      stopWatch();
      unsubTheme();
    };
  }, []);

  // Persist changes locally
  useEffect(() => {
    saveEvents(events);
  }, [events]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Sync Tailwind dark class with preference, system, or host color scheme
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldDark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' &&
          (hostContext.colorScheme === 'dark' || (hostContext.colorScheme === null && prefersDark)));
      root.classList.toggle('dark', shouldDark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [hostContext.colorScheme, settings.theme]);

  // Detect shared hash links & keep internal view synced with browser/hardware Back (popstate)
  useEffect(() => {
    const checkHash = () => {
      if (suppressPopRef.current) {
        suppressPopRef.current = false;
        return;
      }
      const decoded = decodeZeroServerShareHash(window.location.hash);
      if (decoded) {
        setPendingSharedEvent(decoded);
        return;
      }
      if (modalOpenRef.current) {
        handleBackRef.current?.();
        window.history.pushState({ hamkharjView: viewRef.current.name }, '', viewToHash(viewRef.current));
        return;
      }
      const next = hashToView(window.location.hash);
      setView(next);
      if (next.name === 'home') {
        historyStackRef.current = [{ name: 'home' }];
      } else {
        const stack = historyStackRef.current;
        const last = stack[stack.length - 1];
        if (!last || viewToHash(last) !== viewToHash(next)) {
          const prevIdx = stack.findIndex((item) => viewToHash(item) === viewToHash(next));
          historyStackRef.current =
            prevIdx >= 0 ? stack.slice(0, prevIdx + 1) : [...stack, next];
        }
      }
    };
    const initialShared = decodeZeroServerShareHash(window.location.hash);
    if (initialShared) {
      setPendingSharedEvent(initialShared);
    } else if (window.location.hash === '' || window.location.hash === '#') {
      window.history.replaceState({ hamkharjView: 'home' }, '', '#/');
    }
    window.addEventListener('hashchange', checkHash);
    window.addEventListener('popstate', checkHash);
    return () => {
      window.removeEventListener('hashchange', checkHash);
      window.removeEventListener('popstate', checkHash);
    };
  }, []);

  const navigate = useCallback((next: AppView) => {
    const nextHash = viewToHash(next);
    const stack = historyStackRef.current;
    const current = stack[stack.length - 1];

    if (!current || viewToHash(current) !== nextHash) {
      if (next.name === 'home') {
        historyStackRef.current = [{ name: 'home' }];
      } else {
        historyStackRef.current = [...stack, next];
      }
      window.history.pushState({ hamkharjView: next.name }, '', nextHash);
    }

    setView(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    triggerHaptic('light');
  }, []);

  const handleBack = useCallback(() => {
    if (eventModalOpen) {
      setEventModalOpen(false);
      setEditingEvent(null);
      triggerHaptic('light');
      return;
    }
    if (pendingSharedEvent) {
      setPendingSharedEvent(null);
      window.history.replaceState({ hamkharjView: 'home' }, '', '#/');
      historyStackRef.current = [{ name: 'home' }];
      setView({ name: 'home' });
      triggerHaptic('light');
      return;
    }
    if (childModalCloseRef.current) {
      childModalCloseRef.current();
      triggerHaptic('light');
      return;
    }

    const stack = historyStackRef.current;
    if (stack.length > 1) {
      const nextStack = stack.slice(0, -1);
      const previous = nextStack[nextStack.length - 1];
      historyStackRef.current = nextStack;
      setView(previous);
      suppressPopRef.current = true;
      window.history.replaceState({ hamkharjView: previous.name }, '', viewToHash(previous));
      window.setTimeout(() => {
        suppressPopRef.current = false;
      }, 60);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      triggerHaptic('light');
      return;
    }

    if (view.name !== 'home') {
      historyStackRef.current = [{ name: 'home' }];
      setView({ name: 'home' });
      suppressPopRef.current = true;
      window.history.replaceState({ hamkharjView: 'home' }, '', '#/');
      window.setTimeout(() => {
        suppressPopRef.current = false;
      }, 60);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      triggerHaptic('light');
    }
  }, [eventModalOpen, pendingSharedEvent, view.name]);

  const modalOpenRef = useRef(false);
  const viewRef = useRef<AppView>(view);
  const handleBackRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    modalOpenRef.current = eventModalOpen || Boolean(pendingSharedEvent) || hasChildModal;
    viewRef.current = view;
    handleBackRef.current = handleBack;
  }, [eventModalOpen, handleBack, hasChildModal, pendingSharedEvent, view]);

  // Keep host WebView BackButton strictly synced: show on any inner page or open modal, hide on home
  useEffect(() => {
    const shouldShow =
      view.name !== 'home' ||
      eventModalOpen ||
      Boolean(pendingSharedEvent) ||
      hasChildModal;
    setBackButtonState(shouldShow, handleBack);
  }, [eventModalOpen, handleBack, hasChildModal, pendingSharedEvent, view.name]);

  const activeEvent = useMemo(() => {
    if (view.name !== 'event') return null;
    return events.find((e) => e.id === view.eventId) ?? null;
  }, [events, view]);

  const handleSaveEvent = (saved: EventGroup) => {
    const exists = events.some((e) => e.id === saved.id);
    setEvents((prev) =>
      exists ? prev.map((e) => (e.id === saved.id ? saved : e)) : [saved, ...prev]
    );
    setEventModalOpen(false);
    setEditingEvent(null);
    triggerHaptic('success');
    showToast(exists ? 'مشخصات رویداد به‌روزرسانی شد.' : 'رویداد جدید ایجاد شد.');
    if (!exists) {
      navigate({ name: 'event', eventId: saved.id, tab: 'expenses' });
    }
  };

  const handleUpdateEvent = (updated: EventGroup) => {
    setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
  };

  const handleDeleteEvent = (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    navigate({ name: 'home' });
    showToast('رویداد با موفقیت حذف شد.');
  };

  const handleImportSharedEvent = () => {
    if (!pendingSharedEvent) return;
    setEvents((prev) => [pendingSharedEvent, ...prev]);
    const targetId = pendingSharedEvent.id;
    setPendingSharedEvent(null);
    showToast('رویداد اشتراک‌گذاری‌شده به لیست شما اضافه شد.');
    navigate({ name: 'event', eventId: targetId, tab: 'settlement' });
  };

  const handleDismissSharedEvent = () => {
    setPendingSharedEvent(null);
    window.location.hash = '#/';
    setView({ name: 'home' });
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleImportEventsBundle = (imported: EventGroup[]) => {
    setEvents((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const merged = [...prev];
      for (const item of imported) {
        if (existingIds.has(item.id)) {
          const idx = merged.findIndex((e) => e.id === item.id);
          if (idx >= 0) merged[idx] = item;
        } else {
          merged.unshift(item);
        }
      }
      return merged;
    });
  };

  const handleResetAllData = () => {
    clearAllLocalData();
    setEvents([]);
    setSettings(DEFAULT_SETTINGS);
    navigate({ name: 'home' });
    showToast('تمام داده‌ها پاک‌سازی و تنظیمات به حالت اولیه بازگردانده شد.');
  };

  const pageTitle = (() => {
    if (view.name === 'event') return activeEvent?.name ?? 'جزئیات رویداد';
    if (view.name === 'quick') return 'محاسبه سریع دانگ';
    if (view.name === 'reports') return 'گزارش‌ها';
    if (view.name === 'settings') return 'تنظیمات';
    return 'هم‌خرج';
  })();

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F6] text-[#0F1F1D] transition-colors dark:bg-[#0C1211] dark:text-[#ECF2F0]">
      <TopNav
        view={view}
        pageTitle={pageTitle}
        onNavigate={navigate}
        onCreateEvent={() => {
          setEditingEvent(null);
          setEventModalOpen(true);
        }}
        onBack={handleBack}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-8 sm:px-6 sm:pt-7 md:pb-14">
        {view.name === 'home' && (
          <HomeView
            events={events}
            hostContext={hostContext}
            onOpenEvent={(eventId) => navigate({ name: 'event', eventId, tab: 'expenses' })}
            onCreateEvent={() => {
              setEditingEvent(null);
              setEventModalOpen(true);
            }}
            onOpenQuickCalc={() => navigate({ name: 'quick' })}
          />
        )}

        {view.name === 'event' && activeEvent && (
          <EventDetailView
            event={activeEvent}
            initialTab={view.tab}
            onTabChange={(tab) => {
              window.history.replaceState(null, '', viewToHash({ name: 'event', eventId: activeEvent.id, tab }));
            }}
            onBack={handleBack}
            onUpdateEvent={handleUpdateEvent}
            onEditEventMeta={() => {
              setEditingEvent(activeEvent);
              setEventModalOpen(true);
            }}
            onDeleteEvent={handleDeleteEvent}
            onToast={showToast}
            onRegisterBackModal={handleRegisterBackModal}
          />
        )}

        {view.name === 'event' && !activeEvent && (
          <div className="rounded-2xl border border-[#E0E5E3] bg-white p-10 text-center dark:border-[#22302D] dark:bg-[#131C1A]">
            <h1 className="text-lg font-bold">این رویداد پیدا نشد</h1>
            <p className="mt-1.5 text-sm text-[#52625E] dark:text-[#93A4A0]">
              ممکن است حذف شده باشد یا آدرس آن تغییر کرده باشد.
            </p>
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="mt-5 min-h-[44px] rounded-lg bg-[#0B6E63] px-5 text-sm font-semibold text-white dark:bg-[#198C7E]"
            >
              بازگشت به صفحه اصلی
            </button>
          </div>
        )}

        {view.name === 'quick' && (
          <QuickCalcView
            defaultCurrency={settings.defaultCurrency}
            onConvertToEvent={(event) => {
              setEvents((prev) => [event, ...prev]);
              showToast('فاکتور به‌عنوان یک رویداد جدید ذخیره شد.');
              navigate({ name: 'event', eventId: event.id, tab: 'settlement' });
            }}
            onToast={showToast}
          />
        )}

        {view.name === 'reports' && (
          <ReportsView
            events={events}
            onOpenEvent={(eventId) => navigate({ name: 'event', eventId, tab: 'expenses' })}
            onToast={showToast}
          />
        )}

        {view.name === 'settings' && (
          <SettingsView
            settings={settings}
            events={events}
            onUpdateSettings={handleUpdateSettings}
            onImportEvents={handleImportEventsBundle}
            onResetAllData={handleResetAllData}
            onToast={showToast}
          />
        )}
      </main>

      <footer className="no-print border-t border-[#E0E5E3] bg-white/70 pt-4 pb-20 md:py-5 dark:border-[#22302D] dark:bg-[#0F1715]/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-[#52625E] sm:px-6 md:flex-row md:text-right dark:text-[#93A4A0]">
          <span>هم‌خرج — محاسبه و تقسیم شفاف هزینه‌های گروهی</span>
          <span className="font-medium text-[#354541] dark:text-[#C5D3CF]">
            ساخته شده توسط گروه المنتو
          </span>
          <button
            type="button"
            onClick={() => navigate({ name: 'settings' })}
            className="hidden font-medium hover:text-[#0B6E63] md:inline-block dark:hover:text-[#38B6A7]"
          >
            تنظیمات و حریم خصوصی
          </button>
        </div>
      </footer>

      <BottomNav view={view} onNavigate={navigate} />

      {eventModalOpen && (
        <EventModal
          defaultCurrency={settings.defaultCurrency}
          initialEvent={editingEvent}
          onClose={() => {
            setEventModalOpen(false);
            setEditingEvent(null);
          }}
          onSave={handleSaveEvent}
        />
      )}

      {pendingSharedEvent && (
        <ImportShareBanner
          sharedEvent={pendingSharedEvent}
          onAccept={handleImportSharedEvent}
          onDismiss={handleDismissSharedEvent}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-[#0F1F1D] px-4 py-3 text-center text-xs font-medium text-white shadow-lg md:bottom-6 dark:bg-[#ECF2F0] dark:text-[#0F1F1D]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
