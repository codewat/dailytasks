import type { DailyTask } from '@/types/task';

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAY_LABELS = SHORT_DAYS;

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function getDayOfWeek(dateKey: string): number {
  return parseDateKey(dateKey).getDay(); // 0=Sun..6=Sat
}

export function formatRelativeDayLabel(dateKey: string): string {
  const today = getTodayKey();
  if (dateKey === today) return 'Today';
  if (dateKey === addDays(today, 1)) return 'Tomorrow';
  if (dateKey === addDays(today, -1)) return 'Yesterday';
  const d = parseDateKey(dateKey);
  return `${SHORT_DAYS[d.getDay()]}, ${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function formatFullDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${SHORT_DAYS[d.getDay()]}, ${FULL_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return `${FULL_MONTHS[monthIndex]} ${year}`;
}

export function parseTime24(
  time24?: string
): { hour: number; minute: number; second: number } | null {
  if (!time24) return null;
  const parts = time24.split(':');
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  const second = parts.length >= 3 ? Number(parts[2]) : 0;
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    Number.isNaN(second) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }
  return { hour, minute, second };
}

export function normalizeTime24(time24?: string): string {
  const parsed = parseTime24(time24);
  if (!parsed) return '99:99:99';
  return `${pad2(parsed.hour)}:${pad2(parsed.minute)}:${pad2(parsed.second)}`;
}

export function formatTime12h(
  time24?: string,
  alwaysShowSeconds = false
): string {
  if (!time24) return 'Anytime';
  const parsed = parseTime24(time24);
  if (!parsed) return time24;
  const suffix = parsed.hour >= 12 ? 'PM' : 'AM';
  const hour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12;
  const showSec = alwaysShowSeconds || parsed.second > 0;
  return showSec
    ? `${hour12}:${pad2(parsed.minute)}:${pad2(parsed.second)} ${suffix}`
    : `${hour12}:${pad2(parsed.minute)} ${suffix}`;
}

export function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${pad2(mins)}:${pad2(secs)}`;
}

export function isTaskScheduledForDate(task: DailyTask, dateKey: string): boolean {
  if (task.repeatMode === 'everyday') {
    return true;
  }
  if (task.repeatMode === 'once') {
    return task.specificDate === dateKey;
  }
  if (task.repeatMode === 'weekdays') {
    const dow = getDayOfWeek(dateKey);
    return (task.weekdays ?? []).includes(dow);
  }
  return false;
}

export function sortTasksForDay(tasks: DailyTask[]): DailyTask[] {
  return [...tasks].sort((a, b) => {
    if (a.time && b.time) {
      const cmp = normalizeTime24(a.time).localeCompare(normalizeTime24(b.time));
      if (cmp !== 0) return cmp;
    } else if (a.time && !b.time) {
      return -1;
    } else if (!a.time && b.time) {
      return 1;
    }
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function getScheduleSummary(task: DailyTask): string {
  if (task.repeatMode === 'everyday') {
    return 'Every day';
  }
  if (task.repeatMode === 'once') {
    if (!task.specificDate) return 'One-time';
    return formatRelativeDayLabel(task.specificDate);
  }
  const days = [...(task.weekdays ?? [])].sort((a, b) => a - b);
  if (days.length === 0) return 'No days selected';
  if (days.length === 7) return 'Every day';
  if (
    days.length === 5 &&
    days[0] === 1 &&
    days[1] === 2 &&
    days[2] === 3 &&
    days[3] === 4 &&
    days[4] === 5
  ) {
    return 'Weekdays (Mon–Fri)';
  }
  if (days.length === 2 && days[0] === 0 && days[1] === 6) {
    return 'Weekends';
  }
  return days.map((d) => SHORT_DAYS[d]).join(', ');
}

export interface WeekStripDay {
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
}

/** Returns 7 days centered/anchored around selectedDate (Sun..Sat of that week) */
export function getWeekStrip(anchorDateKey: string): WeekStripDay[] {
  const anchor = parseDateKey(anchorDateKey);
  const startOfWeek = new Date(anchor);
  startOfWeek.setDate(anchor.getDate() - anchor.getDay());
  const today = getTodayKey();
  const result: WeekStripDay[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    const key = toDateKey(d);
    result.push({
      dateKey: key,
      dayShort: SHORT_DAYS[d.getDay()],
      dayNumber: d.getDate(),
      isToday: key === today,
    });
  }
  return result;
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

/** Returns 42 cells (6 weeks × 7 columns) for a clean month calendar grid */
export function getMonthCalendarCells(year: number, monthIndex: number): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, monthIndex, 1 - startOffset, 12, 0, 0);
  const today = getTodayKey();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    const key = toDateKey(d);
    cells.push({
      dateKey: key,
      dayNumber: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex,
      isToday: key === today,
    });
  }
  return cells;
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
