import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search, ShieldCheck } from 'lucide-react';
import { COVER_ASSETS } from '../lib/assets';
import { formatJalaliDate, formatMoney, toPersianDigits } from '../lib/jalali';
import {
  calculateEventBalances,
  computeMinimumTransfers,
  getEventTotalSpend,
} from '../lib/settlement';
import type { EventGroup, EventTemplate, HostContext } from '../types/app';
import { AppImage } from './AppImage';

interface HomeViewProps {
  events: EventGroup[];
  hostContext: HostContext;
  showWelcomeBanner: boolean;
  onDismissWelcome: () => void;
  onOpenEvent: (eventId: string) => void;
  onCreateEvent: () => void;
  onOpenQuickCalc: () => void;
}

const TEMPLATE_LABELS: Record<'all' | EventTemplate, string> = {
  all: 'همه',
  travel: 'سفر',
  building: 'ساختمان',
  dorm: 'خوابگاه',
  family: 'خانوادگی',
  team: 'تیمی',
};

export function HomeView({
  events,
  hostContext,
  showWelcomeBanner,
  onDismissWelcome,
  onOpenEvent,
  onCreateEvent,
  onOpenQuickCalc,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | EventTemplate>('all');
  const [showArchived, setShowArchived] = useState(false);

  const metrics = useMemo(() => {
    const active = events.filter((e) => !e.archived);
    let totalToman = 0;
    let pendingTransfers = 0;
    let budgetUsedCount = 0;
    let budgetRatioSum = 0;

    for (const evt of active) {
      const spend = getEventTotalSpend(evt);
      totalToman += evt.currency === 'rial' ? Math.round(spend / 10) : spend;
      const balances = calculateEventBalances(evt);
      pendingTransfers += computeMinimumTransfers(balances).length;
      if (evt.budgetTotal > 0) {
        budgetUsedCount++;
        budgetRatioSum += Math.min(200, Math.round((spend / evt.budgetTotal) * 100));
      }
    }

    return {
      totalToman,
      activeCount: active.length,
      pendingTransfers,
      avgBudgetPercent: budgetUsedCount > 0 ? Math.round(budgetRatioSum / budgetUsedCount) : 0,
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((e) => (showArchived ? e.archived : !e.archived))
      .filter((e) => (filter === 'all' ? true : e.template === filter))
      .filter((e) =>
        q
          ? e.name.toLowerCase().includes(q) ||
            e.description.toLowerCase().includes(q) ||
            e.members.some((m) => m.name.toLowerCase().includes(q))
          : true
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [events, filter, query, showArchived]);

  const greetingName = hostContext.userPreview?.firstName;

  return (
    <div className="animate-panel-enter space-y-8">
      {/* Editorial Hero Split */}
      <section className="overflow-hidden rounded-2xl border border-[#E0E5E3] bg-white dark:border-[#22302D] dark:bg-[#131C1A]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
            <p className="mb-2 text-xs font-medium text-[#52625E] dark:text-[#93A4A0]">
              {greetingName ? `سلام ${greetingName} عزیز` : 'مدیریت خصوصی و بدون سرور'}
              <span className="mx-2 text-[#C4CECB]" aria-hidden="true">·</span>
              <span>بدون ذخیره شماره کارت</span>
            </p>
            <h1 className="text-balance text-2xl font-extrabold leading-snug tracking-tight text-[#0F1F1D] sm:text-3xl lg:text-[2.15rem] dark:text-[#ECF2F0]">
              خرج‌های گروهی را شفاف ثبت کنید، با کمترین انتقال تسویه شوید.
            </h1>
            <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[#52625E] sm:text-[15px] dark:text-[#93A4A0]">
              سهم مساوی، وزنی یا درصدی هر عضو را با تاریخ شمسی محاسبه کنید و صورتحساب آماده ارسال را بدون نیاز به ثبت‌نام یا ارسال داده به سرور خارجی در گروه بگذارید.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onCreateEvent}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E63] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#08554C] whitespace-nowrap dark:bg-[#198C7E] dark:hover:bg-[#147468]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>ایجاد رویداد جدید</span>
              </button>
              <button
                type="button"
                onClick={onOpenQuickCalc}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D4DCDA] bg-white px-4 text-sm font-medium text-[#0F1F1D] transition-colors hover:bg-[#F3F6F5] whitespace-nowrap dark:border-[#2A3A36] dark:bg-[#182421] dark:text-[#ECF2F0] dark:hover:bg-[#20302C]"
              >
                <span>محاسبه سریع دانگ</span>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="relative min-h-[190px] lg:col-span-5 lg:min-h-[270px]">
            <AppImage
              src={COVER_ASSETS.abstract}
              alt="نمای هندسی مینیمال معماری هم‌خرج"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Welcome Privacy Notice (shown once on first visit, dismissible) */}
      {showWelcomeBanner && (
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-[#CFE0DC] bg-[#F2F8F6] px-5 py-4 sm:flex-row sm:items-center dark:border-[#24403A] dark:bg-[#11201D]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0B6E63] dark:text-[#38B6A7]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-[#0F1F1D] dark:text-[#ECF2F0]">
                خوش آمدید؛ تمام اطلاعات فقط روی دستگاه شما نگهداری می‌شود
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#465954] dark:text-[#9BB0AA]">
                هم‌خرج هیچ شماره کارتی ذخیره نمی‌کند، تبلیغ شخص ثالث ندارد و حتی بدون اینترنت هم کار می‌کند. سه نمونه آماده برای آشنایی سریع قرار داده‌ایم که می‌توانید آن‌ها را ویرایش یا حذف کنید.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissWelcome}
            className="min-h-[40px] shrink-0 rounded-lg border border-[#BDD2CD] bg-white px-4 text-xs font-semibold text-[#0B6E63] hover:bg-[#E7F2EF] whitespace-nowrap dark:border-[#2E5049] dark:bg-[#162925] dark:text-[#4BC5B6]"
          >
            متوجه شدم
          </button>
        </section>
      )}

      {/* Full-width 4-column summary strip */}
      <section className="grid grid-cols-2 divide-y divide-[#E0E5E3] overflow-hidden rounded-2xl border border-[#E0E5E3] bg-white lg:grid-cols-4 lg:divide-y-0 lg:divide-x lg:divide-x-reverse dark:divide-[#22302D] dark:border-[#22302D] dark:bg-[#131C1A]">
        <div className="p-5">
          <p className="text-xs font-medium text-[#52625E] dark:text-[#93A4A0]">جمع مخارج فعال</p>
          <p className="mt-1.5 text-lg font-bold text-[#0F1F1D] tabular-nums sm:text-xl dark:text-[#ECF2F0]">
            {formatMoney(metrics.totalToman, 'toman')}
          </p>
        </div>
        <div className="border-r border-[#E0E5E3] p-5 lg:border-r-0 dark:border-[#22302D]">
          <p className="text-xs font-medium text-[#52625E] dark:text-[#93A4A0]">رویدادهای جاری</p>
          <p className="mt-1.5 text-lg font-bold text-[#0F1F1D] tabular-nums sm:text-xl dark:text-[#ECF2F0]">
            {toPersianDigits(metrics.activeCount)} رویداد
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#52625E] dark:text-[#93A4A0]">انتقال‌های باقی‌مانده</p>
          <p className="mt-1.5 text-lg font-bold text-[#0F1F1D] tabular-nums sm:text-xl dark:text-[#ECF2F0]">
            {metrics.pendingTransfers === 0
              ? 'همه تسویه شده'
              : `${toPersianDigits(metrics.pendingTransfers)} انتقال`}
          </p>
        </div>
        <div className="border-r border-[#E0E5E3] p-5 lg:border-r-0 dark:border-[#22302D]">
          <p className="text-xs font-medium text-[#52625E] dark:text-[#93A4A0]">میانگین مصرف بودجه</p>
          <p className="mt-1.5 text-lg font-bold text-[#0F1F1D] tabular-nums sm:text-xl dark:text-[#ECF2F0]">
            {toPersianDigits(metrics.avgBudgetPercent)}٪
          </p>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#EAEFED] p-1 dark:bg-[#16211E]">
            {(['all', 'travel', 'building', 'dorm', 'family', 'team'] as const).map((key) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#0F1F1D] shadow-sm dark:bg-[#0C1211] dark:text-[#ECF2F0]'
                      : 'text-[#52625E] hover:text-[#0F1F1D] dark:text-[#93A4A0] dark:hover:text-[#ECF2F0]'
                  }`}
                >
                  {TEMPLATE_LABELS[key]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8A86]" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجو در نام رویداد یا اعضا..."
                className="min-h-[42px] w-full rounded-lg border border-[#D4DCDA] bg-white pr-9 pl-3 text-sm text-[#0F1F1D] placeholder:text-[#8A9995] dark:border-[#2A3A36] dark:bg-[#131C1A] dark:text-[#ECF2F0]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowArchived((prev) => !prev)}
              className={`min-h-[42px] rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                showArchived
                  ? 'border-[#0B6E63] bg-[#E5F2F0] text-[#0B6E63] dark:border-[#38B6A7] dark:bg-[#152B27] dark:text-[#38B6A7]'
                  : 'border-[#D4DCDA] bg-white text-[#52625E] hover:text-[#0F1F1D] dark:border-[#2A3A36] dark:bg-[#131C1A] dark:text-[#93A4A0]'
              }`}
            >
              {showArchived ? 'بایگانی‌شده‌ها' : 'بایگانی'}
            </button>
          </div>
        </div>

        {/* Event Grid */}
        {filteredEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CFD8D5] bg-white px-6 py-14 text-center dark:border-[#283935] dark:bg-[#131C1A]">
            <p className="text-base font-bold text-[#0F1F1D] dark:text-[#ECF2F0]">
              {showArchived
                ? 'هیچ رویداد بایگانی‌شده‌ای وجود ندارد'
                : 'رویدادی مطابق فیلتر انتخاب‌شده پیدا نشد'}
            </p>
            <p className="mt-1.5 text-sm text-[#52625E] dark:text-[#93A4A0]">
              {showArchived
                ? 'می‌توانید رویدادهای تمام‌شده را از صفحه جزئیات به بایگانی منتقل کنید.'
                : 'با دکمه زیر یک سفر، ساختمان یا دورهمی جدید ثبت کنید.'}
            </p>
            {!showArchived && (
              <button
                type="button"
                onClick={onCreateEvent}
                className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0B6E63] px-5 text-sm font-semibold text-white hover:bg-[#08554C] dark:bg-[#198C7E]"
              >
                <Plus className="h-4 w-4" />
                <span>ساخت اولین رویداد</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => {
              const totalSpend = getEventTotalSpend(event);
              const balances = calculateEventBalances(event);
              const transfers = computeMinimumTransfers(balances);
              const budgetPct =
                event.budgetTotal > 0
                  ? Math.round((totalSpend / event.budgetTotal) * 100)
                  : null;
              const overBudget = budgetPct !== null && budgetPct > 100;
              const latestDate = event.expenses.length
                ? [...event.expenses].sort((a, b) => b.date.localeCompare(a.date))[0].date
                : null;

              return (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => onOpenEvent(event.id)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E0E5E3] bg-white text-right transition-colors hover:border-[#0B6E63]/60 dark:border-[#22302D] dark:bg-[#131C1A] dark:hover:border-[#38B6A7]/60"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#EAEFED] dark:bg-[#1A2623]">
                    <AppImage
                      src={COVER_ASSETS[event.cover]}
                      alt={event.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-1.5 text-xs text-[#52625E] dark:text-[#93A4A0]">
                      <span>{TEMPLATE_LABELS[event.template]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{toPersianDigits(event.members.length)} نفر</span>
                      {latestDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatJalaliDate(latestDate)}</span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-2 text-base font-bold text-[#0F1F1D] transition-colors group-hover:text-[#0B6E63] dark:text-[#ECF2F0] dark:group-hover:text-[#38B6A7]">
                      {event.name}
                    </h3>

                    {event.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#52625E] dark:text-[#93A4A0]">
                        {event.description}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      <div className="flex items-baseline justify-between gap-2 border-t border-[#EAEFED] pt-3.5 dark:border-[#202D2A]">
                        <span className="text-base font-bold text-[#0F1F1D] tabular-nums dark:text-[#ECF2F0]">
                          {formatMoney(totalSpend, event.currency)}
                        </span>
                        <span className="text-xs font-medium text-[#52625E] tabular-nums dark:text-[#93A4A0]">
                          {transfers.length === 0
                            ? 'تسویه‌شده'
                            : `${toPersianDigits(transfers.length)} انتقال برای تسویه`}
                        </span>
                      </div>

                      {budgetPct !== null && (
                        <div className="mt-2.5">
                          <div className="mb-1 flex items-center justify-between text-[11px] text-[#52625E] tabular-nums dark:text-[#93A4A0]">
                            <span>{overBudget ? 'عبور از بودجه' : 'پیشرفت بودجه'}</span>
                            <span>{toPersianDigits(budgetPct)}٪</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAEFED] dark:bg-[#1E2B28]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                overBudget ? 'bg-[#B45309]' : 'bg-[#0B6E63] dark:bg-[#38B6A7]'
                              }`}
                              style={{ width: `${Math.min(100, budgetPct)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
