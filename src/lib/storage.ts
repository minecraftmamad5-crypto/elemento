import { getTodayIso } from './jalali';
import { validateEventGroup } from './privacy';
import type { AppSettings, EventGroup } from '../types/app';

const EVENTS_KEY = 'hamkharj_events_v1';
const SETTINGS_KEY = 'hamkharj_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  remindersEnabled: false, // Rule 10: never auto-enable notifications
  hasSeenWelcome: false,
  defaultCurrency: 'toman',
  autoMaskSensitivePreview: true,
};

function daysAgoIso(daysAgo: number): string {
  const base = new Date();
  base.setDate(base.getDate() - daysAgo);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSampleEvents(): EventGroup[] {
  const now = Date.now();
  return [
    {
      id: 'evt-lahijan',
      name: 'سفر سه‌روزه لاهیجان و ماسوله',
      description: 'برنامه‌ریزی و تقسیم هزینه‌های اقامت، سوخت و خوراک سفر پاییزی شمال.',
      template: 'travel',
      cover: 'travel',
      currency: 'toman',
      budgetTotal: 22_000_000,
      budgetByCategory: [
        { category: 'lodging', plannedAmount: 9_000_000 },
        { category: 'food', plannedAmount: 7_500_000 },
        { category: 'transport', plannedAmount: 3_500_000 },
        { category: 'entertainment', plannedAmount: 2_000_000 },
      ],
      members: [
        { id: 'm-ali', name: 'علی رضایی', defaultWeight: 2 },
        { id: 'm-sara', name: 'سارا محمدی', defaultWeight: 2 },
        { id: 'm-reza', name: 'رضا کریمی', defaultWeight: 1 },
        { id: 'm-neda', name: 'ندا جعفری', defaultWeight: 1 },
      ],
      expenses: [
        {
          id: 'exp-101',
          title: 'رزرو اقامتگاه بوم‌گردی (۲ شب)',
          amount: 8_400_000,
          category: 'lodging',
          date: daysAgoIso(4),
          paidBy: 'm-ali',
          splitMethod: 'weighted',
          splits: [
            { memberId: 'm-ali', included: true, weight: 2 },
            { memberId: 'm-sara', included: true, weight: 2 },
            { memberId: 'm-reza', included: true, weight: 1 },
            { memberId: 'm-neda', included: true, weight: 1 },
          ],
          note: 'کل مبلغ برای دو خانواده یک‌نفره و دونفره محاسبه شد.',
          createdAt: now - 350_000_000,
        },
        {
          id: 'exp-102',
          title: 'شام محلی و کباب ترش روز اول',
          amount: 3_150_000,
          category: 'food',
          date: daysAgoIso(3),
          paidBy: 'm-sara',
          splitMethod: 'equal',
          splits: [
            { memberId: 'm-ali', included: true, weight: 1 },
            { memberId: 'm-sara', included: true, weight: 1 },
            { memberId: 'm-reza', included: true, weight: 1 },
            { memberId: 'm-neda', included: true, weight: 1 },
          ],
          createdAt: now - 260_000_000,
        },
        {
          id: 'exp-103',
          title: 'بنزین رفت‌وبرگشت و عوارض آزادراه',
          amount: 1_920_000,
          category: 'transport',
          date: daysAgoIso(2),
          paidBy: 'm-reza',
          splitMethod: 'equal',
          splits: [
            { memberId: 'm-ali', included: true, weight: 1 },
            { memberId: 'm-sara', included: true, weight: 1 },
            { memberId: 'm-reza', included: true, weight: 1 },
            { memberId: 'm-neda', included: true, weight: 1 },
          ],
          createdAt: now - 170_000_000,
        },
        {
          id: 'exp-104',
          title: 'خرید چای و سوغاتی گروهی + عصرانه',
          amount: 2_380_000,
          category: 'shopping',
          date: daysAgoIso(1),
          paidBy: 'm-neda',
          splitMethod: 'equal',
          splits: [
            { memberId: 'm-ali', included: true, weight: 1 },
            { memberId: 'm-sara', included: true, weight: 1 },
            { memberId: 'm-reza', included: true, weight: 1 },
            { memberId: 'm-neda', included: true, weight: 1 },
          ],
          createdAt: now - 80_000_000,
        },
        {
          id: 'exp-105',
          title: 'بلیط تله‌کابین و بازدید باغ چای',
          amount: 1_640_000,
          category: 'entertainment',
          date: getTodayIso(),
          paidBy: 'm-ali',
          splitMethod: 'equal',
          splits: [
            { memberId: 'm-ali', included: true, weight: 1 },
            { memberId: 'm-sara', included: true, weight: 1 },
            { memberId: 'm-reza', included: true, weight: 1 },
            { memberId: 'm-neda', included: true, weight: 1 },
          ],
          createdAt: now - 10_000_000,
        },
      ],
      settlements: [
        {
          id: 'stl-1',
          fromMemberId: 'm-reza',
          toMemberId: 'm-ali',
          amount: 1_000_000,
          date: getTodayIso(),
          note: 'علی‌الحساب تسویه مرحله اول',
          createdAt: now - 3_000_000,
        },
      ],
      archived: false,
      createdAt: now - 400_000_000,
      updatedAt: now - 3_000_000,
    },
    {
      id: 'evt-building',
      name: 'شارژ ساختمان بهارستان',
      description: 'ثبت شفاف هزینه‌های سرویس آسانسور، قبوض مشاعات و نظافت ماهانه.',
      template: 'building',
      cover: 'building',
      currency: 'toman',
      budgetTotal: 10_000_000,
      budgetByCategory: [
        { category: 'utilities', plannedAmount: 7_000_000 },
        { category: 'other', plannedAmount: 3_000_000 },
      ],
      members: [
        { id: 'b-u1', name: 'واحد ۱ (امینی)', defaultWeight: 1 },
        { id: 'b-u2', name: 'واحد ۲ (فرهادی)', defaultWeight: 1 },
        { id: 'b-u3', name: 'واحد ۳ (طاهری)', defaultWeight: 1 },
        { id: 'b-u4', name: 'واحد ۴ (نیکنام)', defaultWeight: 1 },
      ],
      expenses: [
        {
          id: 'exp-201',
          title: 'سرویس دوره‌ای آسانسور و تعویض چراغ راه‌پله',
          amount: 3_600_000,
          category: 'utilities',
          date: daysAgoIso(12),
          paidBy: 'b-u1',
          splitMethod: 'equal',
          splits: [
            { memberId: 'b-u1', included: true, weight: 1 },
            { memberId: 'b-u2', included: true, weight: 1 },
            { memberId: 'b-u3', included: true, weight: 1 },
            { memberId: 'b-u4', included: true, weight: 1 },
          ],
          createdAt: now - 1_000_000_000,
        },
        {
          id: 'exp-202',
          title: 'قبض آب و برق مشاعات',
          amount: 2_240_000,
          category: 'utilities',
          date: daysAgoIso(6),
          paidBy: 'b-u2',
          splitMethod: 'equal',
          splits: [
            { memberId: 'b-u1', included: true, weight: 1 },
            { memberId: 'b-u2', included: true, weight: 1 },
            { memberId: 'b-u3', included: true, weight: 1 },
            { memberId: 'b-u4', included: true, weight: 1 },
          ],
          createdAt: now - 520_000_000,
        },
        {
          id: 'exp-203',
          title: 'حق‌الزحمه نظافت و مواد شوینده مشاعات',
          amount: 1_800_000,
          category: 'other',
          date: daysAgoIso(2),
          paidBy: 'b-u1',
          splitMethod: 'equal',
          splits: [
            { memberId: 'b-u1', included: true, weight: 1 },
            { memberId: 'b-u2', included: true, weight: 1 },
            { memberId: 'b-u3', included: true, weight: 1 },
            { memberId: 'b-u4', included: true, weight: 1 },
          ],
          createdAt: now - 180_000_000,
        },
      ],
      settlements: [],
      archived: false,
      createdAt: now - 1_200_000_000,
      updatedAt: now - 180_000_000,
    },
    {
      id: 'evt-dorm',
      name: 'خرج مشترک اتاق ۴۱۲ خوابگاه',
      description: 'خریدهای هفتگی خواربار، اینترنت و وسایل مشترک دانشجویان.',
      template: 'dorm',
      cover: 'dorm',
      currency: 'toman',
      budgetTotal: 4_500_000,
      budgetByCategory: [
        { category: 'food', plannedAmount: 3_000_000 },
        { category: 'utilities', plannedAmount: 1_500_000 },
      ],
      members: [
        { id: 'd-m1', name: 'مهدی حسینی', defaultWeight: 1 },
        { id: 'd-m2', name: 'امیرحسین نادری', defaultWeight: 1 },
        { id: 'd-m3', name: 'پارسا قاسمی', defaultWeight: 1 },
      ],
      expenses: [
        {
          id: 'exp-301',
          title: 'خرید ماهانه برنج، روغن و حبوبات',
          amount: 1_950_000,
          category: 'food',
          date: daysAgoIso(9),
          paidBy: 'd-m1',
          splitMethod: 'equal',
          splits: [
            { memberId: 'd-m1', included: true, weight: 1 },
            { memberId: 'd-m2', included: true, weight: 1 },
            { memberId: 'd-m3', included: true, weight: 1 },
          ],
          createdAt: now - 760_000_000,
        },
        {
          id: 'exp-302',
          title: 'بسته اینترنت مشترک و شارژ پرینتر',
          amount: 690_000,
          category: 'utilities',
          date: daysAgoIso(4),
          paidBy: 'd-m3',
          splitMethod: 'equal',
          splits: [
            { memberId: 'd-m1', included: true, weight: 1 },
            { memberId: 'd-m2', included: true, weight: 1 },
            { memberId: 'd-m3', included: true, weight: 1 },
          ],
          createdAt: now - 330_000_000,
        },
      ],
      settlements: [],
      archived: false,
      createdAt: now - 900_000_000,
      updatedAt: now - 330_000_000,
    },
  ];
}

export function loadEvents(): EventGroup[] {
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    if (!raw) {
      const sample = createSampleEvents();
      saveEvents(sample);
      return sample;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createSampleEvents();
    const valid = parsed
      .map((item) => validateEventGroup(item))
      .filter((item): item is EventGroup => item !== null);
    return valid;
  } catch {
    return createSampleEvents();
  }
}

export function saveEvents(events: EventGroup[]): void {
  try {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
  } catch {
    // Handle storage quota gracefully
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'light',
      remindersEnabled: Boolean(parsed.remindersEnabled),
      hasSeenWelcome: Boolean(parsed.hasSeenWelcome),
      defaultCurrency: parsed.defaultCurrency === 'rial' ? 'rial' : 'toman',
      autoMaskSensitivePreview:
        typeof parsed.autoMaskSensitivePreview === 'boolean'
          ? parsed.autoMaskSensitivePreview
          : true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(EVENTS_KEY);
    localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
