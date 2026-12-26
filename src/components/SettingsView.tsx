import { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CLOUDFLARE_VERIFIER_SNIPPET,
  getEnvironmentLabel,
} from '../lib/hostSdk';
import { getRelativeUnixDate, toPersianDigits } from '../lib/jalali';
import { parseValidatedImportBundle } from '../lib/privacy';
import { copyTextSafely, triggerSafeDownload } from '../lib/share';
import type {
  AppSettings,
  CurrencyUnit,
  EventGroup,
  HostContext,
  ThemePreference,
} from '../types/app';

interface SettingsViewProps {
  settings: AppSettings;
  events: EventGroup[];
  hostContext: HostContext;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportEvents: (imported: EventGroup[]) => void;
  onResetAllData: () => void;
  onToast: (message: string) => void;
}

const COMPLIANCE_ITEMS = [
  'ورود فقط بر پایه initData وب‌ویو و بدون درخواست شماره تماس یا فرم لاگین دستی',
  'جداسازی نمایش اولیه (initDataUnsafe) از اعتبارسنجی امن سمت سرور همراه با بررسی تاریخ انقضا (auth_date)',
  'پشتیبانی کامل از دکمه بازگشت (BackButton) در تمامی صفحات داخلی و بستن روی صفحه اصلی',
  'ذخیره‌سازی صفر شماره کارت بانکی، شبا یا اطلاعات حساس + هشدار خودکار هنگام تایپ اشتباهی در یادداشت‌ها',
  'نبود گفت‌وگوی درون‌برنامه‌ای، تبلیغات شخص ثالث، پیام ناشناس یا هرگونه لینک دانلود اجرایی',
  'مقاوم در برابر XSS و CSV Formula Injection + اعتبارسنجی دقیق فایل‌های پشتیبان و لینک اشتراک‌گذاری',
  'فعال‌سازی اختیاری یادآورها (پیش‌فرض خاموش) با امکان لغو فوری با یک لمس',
  'نام و هویت مستقل برند «هم‌خرج» بدون استفاده از نام یا نشان تجاری پیام‌رسان میزبان',
  'سازگار با اندروید، دسکتاپ، آی‌فریم وب و میزبانی کاملاً رایگان روی GitHub Pages',
];

export function SettingsView({
  settings,
  events,
  hostContext,
  onUpdateSettings,
  onImportEvents,
  onResetAllData,
  onToast,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [devGuideOpen, setDevGuideOpen] = useState(false);
  const [copiedWorker, setCopiedWorker] = useState(false);

  const handleExportBackup = () => {
    const bundle = {
      app: 'hamkharj',
      version: 1,
      exportedAt: Date.now(),
      events,
    };
    triggerSafeDownload(
      JSON.stringify(bundle, null, 2),
      'hamkharj-backup.json',
      'application/json;charset=utf-8'
    );
    onToast('فایل پشتیبان روی دستگاه شما ذخیره شد.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) {
      onToast('حجم فایل پشتیبان بیش از حد مجاز (۲ مگابایت) است.');
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseValidatedImportBundle(text);
      if (!parsed) {
        onToast('ساختار فایل پشتیبان معتبر نیست یا آسیب دیده است.');
        return;
      }
      onImportEvents(parsed.events);
      onToast(`${toPersianDigits(parsed.events.length)} رویداد با موفقیت بازیابی شد.`);
    } catch {
      onToast('خطا در خواندن فایل انتخاب‌شده.');
    }
  };

  const handleCopyWorker = async () => {
    const ok = await copyTextSafely(CLOUDFLARE_VERIFIER_SNIPPET);
    if (ok) {
      setCopiedWorker(true);
      onToast('کد اعتبارسنجی Cloudflare Worker کپی شد.');
      setTimeout(() => setCopiedWorker(false), 2000);
    }
  };

  return (
    <div className="animate-panel-enter space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0F1F1D] dark:text-[#ECF2F0]">
          تنظیمات و حریم خصوصی
        </h1>
        <p className="mt-1 text-sm text-[#52625E] dark:text-[#93A4A0]">
          کنترل ظاهر برنامک، پشتیبان‌گیری محلی و تنظیمات شفاف دسترسی‌ها.
        </p>
      </div>

      {/* Appearance & Defaults */}
      <section className="space-y-5 rounded-2xl border border-[#E0E5E3] bg-white p-5 sm:p-6 dark:border-[#22302D] dark:bg-[#131C1A]">
        <h2 className="text-base font-bold text-[#0F1F1D] dark:text-[#ECF2F0]">ظاهر و پیش‌فرض‌ها</h2>

        <div className="flex flex-col justify-between gap-3 border-b border-[#EAEFED] pb-5 sm:flex-row sm:items-center dark:border-[#202D2A]">
          <div>
            <p className="text-sm font-semibold text-[#0F1F1D] dark:text-[#ECF2F0]">پوسته نمایشی</p>
            <p className="text-xs text-[#52625E] dark:text-[#93A4A0]">
              انتخاب حالت روشن، تیره یا هماهنگ با تنظیمات سیستم.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#EAEFED] p-1 sm:w-64 dark:bg-[#172320]">
            {(
              [
                { id: 'light', label: 'روشن' },
                { id: 'dark', label: 'تیره' },
                { id: 'system', label: 'سیستم' },
              ] as Array<{ id: ThemePreference; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: opt.id })}
                className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                  settings.theme === opt.id
                    ? 'bg-white text-[#0F1F1D] shadow-sm dark:bg-[#0C1211] dark:text-[#ECF2F0]'
                    : 'text-[#52625E] dark:text-[#93A4A0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-b border-[#EAEFED] pb-5 sm:flex-row sm:items-center dark:border-[#202D2A]">
          <div>
            <p className="text-sm font-semibold text-[#0F1F1D] dark:text-[#ECF2F0]">واحد پول پیش‌فرض</p>
            <p className="text-xs text-[#52625E] dark:text-[#93A4A0]">
              برای رویدادها و محاسبات سریع جدید اعمال می‌شود.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#EAEFED] p-1 sm:w-48 dark:bg-[#172320]">
            {(
              [
                { id: 'toman', label: 'تومان' },
                { id: 'rial', label: 'ریال' },
              ] as Array<{ id: CurrencyUnit; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ defaultCurrency: opt.id })}
                className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                  settings.defaultCurrency === opt.id
                    ? 'bg-white text-[#0F1F1D] shadow-sm dark:bg-[#0C1211] dark:text-[#ECF2F0]'
                    : 'text-[#52625E] dark:text-[#93A4A0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0F1F1D] dark:text-[#ECF2F0]">
              یادآور محلی مرور تسویه‌ها (اختیاری)
            </p>
            <p className="mt-0.5 text-xs text-[#52625E] dark:text-[#93A4A0]">
              به‌طور پیش‌فرض خاموش است. بدون هیچ مجوز خودکار، هر زمان خواستید می‌توانید اشتراک یادآور را با یک لمس لغو کنید.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.remindersEnabled}
            onClick={() => {
              const next = !settings.remindersEnabled;
              onUpdateSettings({ remindersEnabled: next });
              onToast(next ? 'یادآور محلی فعال شد.' : 'اشتراک یادآور با موفقیت لغو شد.');
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              settings.remindersEnabled ? 'bg-[#0B6E63] dark:bg-[#198C7E]' : 'bg-[#CBD5D2] dark:bg-[#2A3A36]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.remindersEnabled ? '-translate-x-6' : '-translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Data Backup & Privacy Pledge */}
      <section className="space-y-5 rounded-2xl border border-[#E0E5E3] bg-white p-5 sm:p-6 dark:border-[#22302D] dark:bg-[#131C1A]">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#0B6E63] dark:text-[#38B6A7]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F1F1D] dark:text-[#ECF2F0]">
            مدیریت داده‌ها و تعهد حریم خصوصی
          </h2>
        </div>

        <p className="text-sm leading-relaxed text-[#52625E] dark:text-[#93A4A0]">
          هم‌خرج تمامی اطلاعات را فقط روی حافظه محلی دستگاه شما (localStorage) نگهداری می‌کند. هیچ داده‌ای به سرور ثالث ارسال نمی‌شود، شماره تماس یا کد فعال‌سازی درخواست نمی‌گردد و هیچ اطلاعات بانکی یا شماره کارتی ذخیره نخواهد شد.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E63] px-4 text-xs font-semibold text-white hover:bg-[#08554C] dark:bg-[#198C7E]"
          >
            <Download className="h-4 w-4" />
            <span>تهیه فایل پشتیبان (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCDA] bg-white px-4 text-xs font-semibold text-[#0F1F1D] hover:bg-[#F3F6F5] dark:border-[#2A3A36] dark:bg-[#182421] dark:text-[#ECF2F0]"
          >
            <Upload className="h-4 w-4" />
            <span>بازیابی از فایل پشتیبان</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E6C5C5] bg-white px-4 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-[#512C2C] dark:bg-[#131C1A] dark:text-red-300 dark:hover:bg-red-950/30"
          >
            <Trash2 className="h-4 w-4" />
            <span>پاک‌سازی کامل داده‌های دستگاه</span>
          </button>
        </div>

        {confirmReset && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center dark:border-red-900/60 dark:bg-red-950/30"
          >
            <p className="text-xs font-medium text-red-900 dark:text-red-200">
              آیا مطمئن هستید که می‌خواهید تمام رویدادها و تنظیمات ذخیره‌شده روی این دستگاه را پاک کنید؟
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[38px] rounded-lg border border-[#D4DCDA] bg-white px-3 text-xs font-medium text-[#0F1F1D] dark:border-[#2A3A36] dark:bg-[#131C1A] dark:text-[#ECF2F0]"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetAllData();
                }}
                className="min-h-[38px] rounded-lg bg-red-700 px-3.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                پاک‌سازی نهایی
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Collapsible Developer & Review Readiness Reference */}
      <section className="overflow-hidden rounded-2xl border border-[#E0E5E3] bg-white dark:border-[#22302D] dark:bg-[#131C1A]">
        <button
          type="button"
          onClick={() => setDevGuideOpen((o) => !o)}
          className="flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-4 text-right hover:bg-[#FAFBFA] sm:px-6 dark:hover:bg-[#17221F]"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#0B6E63] dark:text-[#38B6A7]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-[#0F1F1D] dark:text-[#ECF2F0]">
                راهنمای فنی انتشار رایگان و بررسی انطباق با ضوابط
              </h2>
              <p className="text-xs text-[#52625E] dark:text-[#93A4A0]">
                مشاهده وضعیت محیط اجرا، چک‌لیست انطباق و کد رایگان اعتبارسنجی سمت سرور
              </p>
            </div>
          </div>
          {devGuideOpen ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-[#52625E]" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-[#52625E]" />
          )}
        </button>

        {devGuideOpen && (
          <div className="space-y-6 border-t border-[#EAEFED] px-5 py-5 sm:px-6 dark:border-[#202D2A]">
            <dl className="grid grid-cols-1 gap-4 rounded-xl bg-[#F8FAF9] p-4 text-xs sm:grid-cols-2 dark:bg-[#0E1614]">
              <div>
                <dt className="text-[#52625E] dark:text-[#93A4A0]">محیط اجرایی فعلی</dt>
                <dd className="mt-1 font-semibold text-[#0F1F1D] dark:text-[#ECF2F0]">
                  {getEnvironmentLabel(hostContext.environment)}
                </dd>
              </div>
              <div>
                <dt className="text-[#52625E] dark:text-[#93A4A0]">وضعیت داده اولیه (initData)</dt>
                <dd className="mt-1 font-semibold text-[#0F1F1D] dark:text-[#ECF2F0]">
                  {hostContext.hasInitData
                    ? `دریافت شد (${toPersianDigits(hostContext.initDataRawLength)} کاراکتر — نیازمند تأیید سمت سرور)`
                    : 'حالت مرورگر آزاد (داده‌ای از وب‌ویو ارسال نشده)'}
                </dd>
              </div>
              <div>
                <dt className="text-[#52625E] dark:text-[#93A4A0]">بررسی تازگی auth_date</dt>
                <dd className="mt-1 font-semibold text-[#0F1F1D] dark:text-[#ECF2F0]">
                  {hostContext.authDateUnix
                    ? `${getRelativeUnixDate(hostContext.authDateUnix)} — ${
                        hostContext.authDateFresh ? 'در بازه معتبر ۲۴ ساعته' : 'منقضی‌شده'
                      }`
                    : 'در مرورگر عادی وجود ندارد'}
                </dd>
              </div>
              <div>
                <dt className="text-[#52625E] dark:text-[#93A4A0]">روش میزبانی پیشنهادی</dt>
                <dd className="mt-1 font-semibold text-[#0F1F1D] dark:text-[#ECF2F0]">
                  GitHub Pages با HTTPS رایگان و مسیر‌یابی Hash
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-bold text-[#0F1F1D] dark:text-[#ECF2F0]">
                اصول و ضوابط پیاده‌سازی‌شده در این نسخه
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#354541] dark:text-[#C5D3CF]">
                {COMPLIANCE_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B6E63] dark:text-[#38B6A7]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#0F1F1D] dark:text-[#ECF2F0]">
                  اسکریپت رایگان اعتبارسنجی HMAC-SHA256 در سمت سرور (Cloudflare Worker)
                </h3>
                <button
                  type="button"
                  onClick={handleCopyWorker}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#D4DCDA] bg-white px-2.5 text-[11px] font-semibold text-[#0F1F1D] hover:bg-[#F3F6F5] dark:border-[#2A3A36] dark:bg-[#182421] dark:text-[#ECF2F0]"
                >
                  {copiedWorker ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedWorker ? 'کپی شد' : 'کپی کد'}</span>
                </button>
              </div>
              <pre
                dir="ltr"
                className="max-h-60 overflow-auto rounded-xl border border-[#E0E5E3] bg-[#0F1715] p-4 text-left font-mono text-[11px] leading-relaxed text-[#D8E5E2] dark:border-[#22302D]"
              >
                {CLOUDFLARE_VERIFIER_SNIPPET}
              </pre>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
