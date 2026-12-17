export type WeekdayName = 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi';

export interface ScheduleDay {
  id: string; // e.g. "2026-08-18"
  date: Date;
  isoDate: string; // "2026-08-18"
  dayOfWeek: WeekdayName;
  dateLabel: string; // e.g. "13 sept"
  label: string; // e.g. "Lundi 13 sept"
  shortLabel: string; // e.g. "Lun 13 sept"
  dayNumber: number; // 13
  monthShort: string; // "sept"
  isToday: boolean;
  isTomorrow: boolean;
  isPast?: boolean;
  weekIndex: number; // 0 = this week, 1 = next week, 2 = week after
}

const FRENCH_WEEKDAYS: WeekdayName[] = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];

const SHORT_MONTHS: Record<number, string> = {
  0: 'janv',
  1: 'févr',
  2: 'mars',
  3: 'avr',
  4: 'mai',
  5: 'juin',
  6: 'juil',
  7: 'août',
  8: 'sept',
  9: 'oct',
  10: 'nov',
  11: 'déc'
};

/**
 * Formats a Date object into a readable French string like "Lundi 13 sept"
 */
export function formatFrenchWorkDate(date: Date): {
  label: string;
  shortLabel: string;
  dayOfWeek: WeekdayName;
  dayNumber: number;
  monthShort: string;
} {
  const dayIndex = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  // Map 1-5 to Lundi-Vendredi (if 0 or 6 fallback to Lundi)
  const dayOfWeek = (dayIndex >= 1 && dayIndex <= 5) ? FRENCH_WEEKDAYS[dayIndex - 1] : 'Lundi';
  const dayNumber = date.getDate();
  const monthShort = SHORT_MONTHS[date.getMonth()] || 'mois';

  const label = `${dayOfWeek} ${dayNumber} ${monthShort}`;
  const shortLabel = `${dayOfWeek.slice(0, 3)} ${dayNumber} ${monthShort}`;

  return { label, shortLabel, dayOfWeek, dayNumber, monthShort };
}

/**
 * Returns upcoming working days (Monday to Friday only, excluding Saturdays & Sundays)
 * for up to 2 weeks (10 working days / 14 calendar days) from today.
 */
export function getUpcomingWorkDays(weeksCount = 2): ScheduleDay[] {
  const schedule: ScheduleDay[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  // We want approximately 2 weeks of working days (10 to 14 days)
  const targetWorkDays = Math.max(5, weeksCount * 5);
  let currentOffset = 0;
  // Safety cap of 35 days in case of calendar loops
  while (schedule.length < targetWorkDays && currentOffset < 35) {
    const candidate = new Date(today);
    candidate.setDate(today.getDate() + currentOffset);
    const dayOfWeekIndex = candidate.getDay(); // 0 is Sunday, 6 is Saturday

    // Skip Saturday (6) and Sunday (0)
    if (dayOfWeekIndex !== 0 && dayOfWeekIndex !== 6) {
      const year = candidate.getFullYear();
      const month = String(candidate.getMonth() + 1).padStart(2, '0');
      const day = String(candidate.getDate()).padStart(2, '0');
      const isoDate = `${year}-${month}-${day}`;

      const { label, shortLabel, dayOfWeek, dayNumber, monthShort } = formatFrenchWorkDate(candidate);
      const dateLabel = `${dayNumber} ${monthShort}`;

      const isToday = candidate.getTime() === today.getTime();
      const isTomorrow = candidate.getTime() === tomorrow.getTime();
      const weekIndex = Math.floor(schedule.length / 5);

      schedule.push({
        id: isoDate,
        date: candidate,
        isoDate,
        dayOfWeek,
        dateLabel,
        label,
        shortLabel,
        dayNumber,
        monthShort,
        isToday,
        isTomorrow,
        weekIndex
      });
    }

    currentOffset++;
  }

  return schedule;
}

/**
 * Returns the 5 working days (Lundi to Vendredi) of the CURRENT week.
 * - If today is Monday-Friday: Returns Mon, Tue, Wed, Thu, Fri of the current calendar week.
 *   Days prior to today are flagged with isPast: true and cannot be ordered.
 * - If today is Saturday or Sunday: The current work week has ended, so it returns
 *   the 5 working days of the upcoming week (starting Monday) for ordering.
 */
export function getCurrentWeekWorkDays(): ScheduleDay[] {
  const schedule: ScheduleDay[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const dayOfWeekIndex = today.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat

  // Determine the Monday of the relevant week
  const monday = new Date(today);
  if (dayOfWeekIndex === 0) {
    // Sunday: next week starts tomorrow (+1)
    monday.setDate(today.getDate() + 1);
  } else if (dayOfWeekIndex === 6) {
    // Saturday: next week starts in 2 days (+2)
    monday.setDate(today.getDate() + 2);
  } else {
    // Monday (1) to Friday (5): current week Monday is today - (dayOfWeekIndex - 1)
    monday.setDate(today.getDate() - (dayOfWeekIndex - 1));
  }
  monday.setHours(0, 0, 0, 0);

  // Generate exactly 5 working days: Lundi to Vendredi
  for (let i = 0; i < 5; i++) {
    const candidate = new Date(monday);
    candidate.setDate(monday.getDate() + i);
    candidate.setHours(0, 0, 0, 0);

    const year = candidate.getFullYear();
    const month = String(candidate.getMonth() + 1).padStart(2, '0');
    const day = String(candidate.getDate()).padStart(2, '0');
    const isoDate = `${year}-${month}-${day}`;

    const { label, shortLabel, dayOfWeek, dayNumber, monthShort } = formatFrenchWorkDate(candidate);
    const dateLabel = `${dayNumber} ${monthShort}`;

    const isToday = candidate.getTime() === today.getTime();
    const isTomorrow = candidate.getTime() === tomorrow.getTime();
    const isPast = candidate.getTime() < today.getTime();

    schedule.push({
      id: isoDate,
      date: candidate,
      isoDate,
      dayOfWeek,
      dateLabel,
      label,
      shortLabel,
      dayNumber,
      monthShort,
      isToday,
      isTomorrow,
      isPast,
      weekIndex: 0
    });
  }

  return schedule;
}
