
import { ProcessedEpisode } from "@/types";
import { LAST_LOG_TIME_KEY, ONBOARDING_TIME_KEY, CURRENT_HDSS_KEY } from "@/services/LoggingReminderService";

// ── Message pools ───────────────────────────────────────────────────────────

const DAILY_LOGGED = [
  "Episode logged. You've added a vital piece to your Personal Trigger Profile today—every entry brings more clarity to your condition.",
  "Great work logging today! Each entry strengthens your Personal Trigger Profile and sharpens the insights your dashboard can reveal.",
  "Today's episode is recorded. You're actively building your Personal Trigger Profile—one entry at a time, clarity follows.",
];

const DAILY_NUDGE = [
  "No entries recorded today. Taking a moment to log any triggers helps build a more accurate Personal Trigger Profile for your journey.",
  "Nothing logged yet today. Even a quick entry helps keep your Personal Trigger Profile current and your insights sharp.",
  "Today's a blank slate! Logging even mild triggers keeps your Personal Trigger Profile up to date for better analytics.",
];

const INACTIVITY = [
  (days: number) =>
    `It's been ${days} days since your last entry! Consistent logging, even for mild triggers, ensures your Personal Trigger Profile stays up to date.`,
  (days: number) =>
    `No logs recorded in the last ${days} days. Keeping your streak alive helps your Analytics Dashboard give you the most accurate insight into your condition.`,
  (days: number) =>
    `Checking in! You haven't logged an episode in ${days} days. Remember, every entry is a step toward turning sweat into strength and mastering your triggers.`,
];

const WEEKLY_NUDGE = [
  "No entries recorded this week. Consistent logging builds your Personal Trigger Profile and gives you better insight into your condition's unique patterns.",
  "No entries recorded this week. Consistent logging builds your Personal Trigger Profile and gives better insight into managing your daily comfort.",
  "No entries recorded this week. Consistent logging builds your Personal Trigger Profile and gives you better insight into your journey of turning sweat into strength.",
];

const WEEKLY_PROGRESS = [
  (count: number) =>
    `You've logged ${count} episodes this week! Each entry adds a new piece to your Personal Trigger Profile, helping you uncover hidden patterns.`,
  (count: number) =>
    `Great progress this week! Your ${count} logs are the foundation for turning sweat into strength—keep tracking to sharpen your insights.`,
  (count: number) =>
    `${count} episodes logged so far. You're building a clearer picture of your triggers, making it easier to manage your daily comfort.`,
];

const MONTHLY_FEW = [
  (count: number) =>
    `${count} episodes logged this month! These entries power your Analytics Dashboard, helping you map out your journey and understand your condition over time.`,
  (count: number) =>
    `Your ${count} monthly logs are in! Even a few entries help build the foundation for your Personal Trigger Profile, making it easier to spot patterns that matter.`,
  (count: number) =>
    `Every log counts toward turning sweat into strength. Your ${count} monthly entries provide vital data for a clearer view of your progress and daily comfort.`,
];

const MONTHLY_10_PLUS = [
  (count: number) =>
    `${count} episodes logged this month! You're building a strong foundation. Every additional entry helps your Analytics Dashboard pinpoint exactly what triggers your condition.`,
  (count: number) =>
    `Great progress! With ${count}+ logs, your Personal Trigger Profile is starting to take shape. Keep going to unlock even deeper insights into your daily comfort.`,
  (count: number) =>
    `${count} logs recorded! You are actively turning your sweat into strength. A few more entries this month will give your dashboard the data it needs to map your journey clearly.`,
];

const MONTHLY_20_PLUS = [
  "You've had an incredible month! Your consistent logging has built a robust Personal Trigger Profile, giving your Analytics Dashboard the power to reveal your most accurate patterns yet.",
  "A full month of turning sweat into strength! By staying dedicated to your logs, you've created a personalized map of your condition that puts the power of management back in your hands.",
  "Monthly Profile Complete! Your dedication this month means your Analytics Dashboard can now provide deeper, more personalized insights into your journey and daily comfort.",
];

// ── Helpers ─────────────────────────────────────────────────────────────────

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

function startOfWeek(d: Date): Date {
  const c = new Date(d);
  const day = c.getDay();
  const diff = c.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  c.setDate(diff);
  c.setHours(0, 0, 0, 0);
  return c;
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export type WarriorVariant = "success" | "nudge" | "achievement" | "progress";

export function getWarriorInsight(episodes: ProcessedEpisode[]): { message: string, variant: WarriorVariant } {
  const now = new Date();

  // Priority 0: Immediate Post-Log Commendation (within 10 minutes of a real saved log)
  const lastLogTimeStr = localStorage.getItem(LAST_LOG_TIME_KEY);
  const lastLogTime = parseInt(lastLogTimeStr || '0', 10);
  const lastHDSS = parseInt(localStorage.getItem(CURRENT_HDSS_KEY) || '0', 10);
  const lastLogDiff = now.getTime() - lastLogTime;

  if (episodes.length > 0 && lastLogTime > 0 && lastLogDiff < 10 * 60 * 1000 && lastHDSS > 0 && lastLogTimeStr) {
    if (lastHDSS <= 2) {
      return {
        message: `Nice work logging today! HDSS ${lastHDSS} looks more manageable — every entry sharpens your forecast. ✨`,
        variant: "success"
      };
    } else if (lastHDSS === 3) {
      return {
        message: `Tough day with HDSS 3, and you still tracked it. That helps HidroAlly warn you before similar triggers hit 💪`,
        variant: "nudge"
      };
    } else {
      return {
        message: `HDSS 4 is a heavy flare. Take a moment to cool down — your log helps build clearer care insights for your doctor 💧`,
        variant: "nudge"
      };
    }
  }

  const todayStart = startOfDay(now);
  const weekStart = startOfWeek(now);
  const monthStart = startOfMonth(now);
  const dayOfWeek = now.getDay(); // 0=Sun, 5=Fri, 6=Sat

  const logsToday = episodes.filter(
    (e) => new Date(e.datetime) >= todayStart
  ).length;

  const logsThisWeek = episodes.filter(
    (e) => new Date(e.datetime) >= weekStart
  ).length;

  const logsThisMonth = episodes.filter(
    (e) => new Date(e.datetime) >= monthStart
  ).length;

  // Days since last log
  let daysSinceLastLog = Infinity;
  if (episodes.length > 0) {
    const latest = new Date(
      Math.max(...episodes.map((e) => new Date(e.datetime).getTime()))
    );
    daysSinceLastLog = Math.floor(
      (now.getTime() - latest.getTime()) / (1000 * 60 * 60 * 24)
    );
  }

  // Check if end of month (last 3 days)
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const isEndOfMonth = now.getDate() >= daysInMonth - 2;

  // Priority 1: Daily acknowledgment
  if (logsToday > 0) {
    return { message: pick(DAILY_LOGGED), variant: "success" };
  }

  // Priority 3: Inactivity (2-6 days)
  if (daysSinceLastLog >= 2 && daysSinceLastLog <= 6) {
    const fn = pick(INACTIVITY);
    return { message: fn(daysSinceLastLog), variant: "nudge" };
  }

  // Priority 4: Weekly nudge (Fri/Sat, 0 logs this week)
  if (logsThisWeek === 0 && (dayOfWeek === 5 || dayOfWeek === 6)) {
    return { message: pick(WEEKLY_NUDGE), variant: "nudge" };
  }

  // Priority 5: End-of-month achievements
  if (isEndOfMonth) {
    if (logsThisMonth >= 20) {
      return { message: pick(MONTHLY_20_PLUS), variant: "achievement" };
    }
    if (logsThisMonth >= 10) {
      const fn = pick(MONTHLY_10_PLUS);
      return { message: fn(logsThisMonth), variant: "achievement" };
    }
    if (logsThisMonth > 0) {
      const fn = pick(MONTHLY_FEW);
      return { message: fn(logsThisMonth), variant: "progress" };
    }
  }

  // Weekly progress (if they have some logs)
  if (logsThisWeek > 0) {
    const fn = pick(WEEKLY_PROGRESS);
    return { message: fn(logsThisWeek), variant: "progress" };
  }

  // Default: daily nudge
  return { message: pick(DAILY_NUDGE), variant: "nudge" };
}
