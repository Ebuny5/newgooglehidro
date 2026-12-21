import { notificationManager } from './NotificationManager';
import { webPushService } from './WebPushService';
import { supabase } from '@/integrations/supabase/client';
import { buildPatternCheckInAlert } from '@/utils/predictiveAlerts';

export const PRODUCTION_INTERVAL_MS = 8 * 60 * 60 * 1000; // 8 hours
export const LAST_LOG_TIME_KEY = 'sweatsmart_last_log_time';
export const ONBOARDING_TIME_KEY = 'sweatsmart_onboarding_time';
export const CURRENT_HDSS_KEY = 'sweatsmart_current_hdss';

class LoggingReminderService {
  private static instance: LoggingReminderService;
  private isInitialized = false;
  private checkInterval: ReturnType<typeof setInterval> | null = null;

  private constructor() {
    this.initialize();
  }

  static getInstance(): LoggingReminderService {
    if (!LoggingReminderService.instance) {
      LoggingReminderService.instance = new LoggingReminderService();
    }
    return LoggingReminderService.instance;
  }

  private async initialize(): Promise<void> {
    if (this.isInitialized) return;

    console.log('📅 Logging Reminder Service initializing...');

    if (!localStorage.getItem(ONBOARDING_TIME_KEY)) {
      localStorage.setItem(ONBOARDING_TIME_KEY, Date.now().toString());
    }

    this.startLogChecker();
    this.isInitialized = true;
    console.log('✅ Logging Reminder Service initialized');
  }

  private startLogChecker(): void {
    this.checkForDueLog();

    this.checkInterval = setInterval(() => {
      this.checkForDueLog();
    }, 5 * 60 * 1000);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.checkForDueLog();
      }
    });
  }

  static calculateNextLogTime(baselineMs: number): number {
    let nextTime = baselineMs + PRODUCTION_INTERVAL_MS;
    const now = Date.now();

    if (nextTime < now) {
      const diff = now - baselineMs;
      const cycles = Math.ceil(diff / PRODUCTION_INTERVAL_MS);
      nextTime = baselineMs + (cycles * PRODUCTION_INTERVAL_MS);
    }

    return nextTime;
  }

  getNextScheduledTime(): number {
    const lastLog = parseInt(localStorage.getItem(LAST_LOG_TIME_KEY) || '0', 10);
    const onboarding = parseInt(localStorage.getItem(ONBOARDING_TIME_KEY) || '0', 10);
    const baseline = lastLog || onboarding || Date.now();
    return LoggingReminderService.calculateNextLogTime(baseline);
  }

  async checkForDueLog(): Promise<void> {
    const nextTime = this.getNextScheduledTime();
    const now = Date.now();
    const alert = buildPatternCheckInAlert([], new Date(nextTime));

    await notificationManager.scheduleReminder(
      new Date(nextTime),
      alert.title,
      alert.body,
      alert.url
    );

    if (now >= nextTime && now - nextTime < 15 * 60 * 1000) {
      const liveAlert = buildPatternCheckInAlert([], new Date(now));
      await notificationManager.send({
        channel: 'reminder',
        kind: 'reminder',
        title: liveAlert.title,
        body: liveAlert.body,
        dedupKey: `predictive-checkin-${nextTime}`,
        url: liveAlert.url,
        actions: liveAlert.actions,
      });
    }
  }

  handleLogSaved(): void {
    const now = Date.now();
    localStorage.setItem(LAST_LOG_TIME_KEY, now.toString());
    console.log('📅 Log saved, rescheduling next reminder...');
    this.checkForDueLog();
  }

  forceCheck(): void {
    this.checkForDueLog();
  }

  async scheduleTestReminder(delayMs: number): Promise<void> {
    const at = new Date(Date.now() + delayMs);
    const minutes = Math.round(delayMs / 60000);

    const { scheduleNativeReminder, showNativeNotification, isNativeApp } = await import('./NativeNotificationBridge');
    const isNative = await isNativeApp();

    const sampleAlert = buildPatternCheckInAlert([], at);

    if (isNative) {
      await showNativeNotification({
        title: '🧪 Test Scheduled',
        body: `Your ${minutes}-minute test is set for ${at.toLocaleTimeString()}`,
        channelId: 'reminder',
      });

      await scheduleNativeReminder({
        id: 999999,
        at,
        title: sampleAlert.title,
        body: sampleAlert.body,
        url: sampleAlert.url,
        channelId: 'reminder',
      });

      return;
    }

    const subscription = await webPushService.getSubscription();
    if (subscription) {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-push-notification`;

      fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        keepalive: true,
        body: JSON.stringify({
          action: 'send_to_endpoint',
          endpoint: subscription.endpoint,
          delayMs,
          keys: {
            p256dh: subscription.toJSON().keys?.p256dh,
            auth: subscription.toJSON().keys?.auth,
          },
          notification: {
            title: sampleAlert.title,
            body: sampleAlert.body,
            tag: 'predictive-checkin-test',
            type: 'reminder',
            kind: 'reminder',
            url: sampleAlert.url,
            actions: sampleAlert.actions,
          },
        })
      });
    } else {
      setTimeout(() => {
        notificationManager.send({
          channel: 'system',
          kind: 'reminder',
          title: sampleAlert.title,
          body: sampleAlert.body,
          dedupKey: `test-rem-${Date.now()}`,
          url: sampleAlert.url,
          actions: sampleAlert.actions,
        });
      }, delayMs);
    }
  }

  cleanup(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }
  }
}

export const loggingReminderService = LoggingReminderService.getInstance();
