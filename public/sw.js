// Professional Service Worker for SweatSmart App - FIXED FOR ANDROID
// NOW INCLUDES: High-priority push notifications + Android support
// Version control for cache busting
const CACHE_VERSION = 'v2.8.0-predictive-flo-alerts';
const CACHE_NAME = `sweatsmart-${CACHE_VERSION}`;

const OFFLINE_FALLBACK_URL = '/offline.html';
const LOG_REMINDER_TITLE = 'How are you feeling today?';
const LOG_REMINDER_BODY = 'A quick check-in helps HidroAlly spot your triggers and warn you before tough days ✨';

function normalizeReminderPayload(payload = {}) {
  const title = String(payload.title || '');
  const body = String(payload.body || '');
  const tag = String(payload.tag || '');
  const type = String(payload.type || payload.kind || '');

  // Never rewrite modern predictive notifications
  if (tag.includes('predictive-') || tag.includes('post-log-') || tag.includes('forecast-')) {
    return payload;
  }

  const isLegacyMissed = /missed/i.test(body) || /missed/i.test(title) || payload.kind === 'missed-checkin';
  if (isLegacyMissed) {
    return {
      ...payload,
      title: LOG_REMINDER_TITLE,
      body: LOG_REMINDER_BODY,
      tag: 'predictive-checkin',
      type: 'reminder',
      kind: 'reminder',
      url: payload.url || '/log-episode',
      actions: payload.actions || [
        { action: 'log', title: 'Quick check-in', url: '/log-episode' },
        { action: 'climate', title: 'See weather', url: '/climate' },
      ],
    };
  }

  const isLegacyLogReminder =
    tag.includes('logging-reminder') ||
    type === 'reminder' && (!title || /eight-hour|time\s+to\s+log/i.test(title));

  if (!isLegacyLogReminder) return payload;

  return {
    ...payload,
    title: LOG_REMINDER_TITLE,
    body: LOG_REMINDER_BODY,
    tag: 'predictive-checkin',
    type: 'reminder',
    kind: 'reminder',
    url: payload.url || '/log-episode',
    actions: payload.actions || [
      { action: 'log', title: 'Quick check-in', url: '/log-episode' },
      { action: 'climate', title: 'See weather', url: '/climate' },
    ],
  };
}

// ============= INSTALL & ACTIVATE =============
self.addEventListener('install', (event) => {
  console.log('📱 SweatSmart Service Worker installed - version:', CACHE_VERSION);
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.addAll([OFFLINE_FALLBACK_URL]);
      } catch (e) {
        console.warn('📱 SW: Failed to cache offline fallback:', e);
      }
    })()
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('📱 SweatSmart Service Worker activated - version:', CACHE_VERSION);
  event.waitUntil(
    Promise.all([
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name.startsWith('sweatsmart-') && name !== CACHE_NAME)
            .map((name) => {
              console.log('📱 Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      }),
      self.clients.claim()
    ])
  );
});

// ============= MESSAGE HANDLER =============
self.addEventListener('message', async (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'GET_VERSION') event.ports[0].postMessage({ version: CACHE_VERSION });

  if (event.data && event.data.type === 'SET_BADGE') {
    if ('setAppBadge' in self.navigator) self.navigator.setAppBadge(event.data.count || 1);
  }
  if (event.data && event.data.type === 'CLEAR_BADGE') {
    if ('clearAppBadge' in self.navigator) self.navigator.clearAppBadge();
  }

  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const payload = normalizeReminderPayload({ title: event.data.title, ...(event.data.options || {}) });
    await self.registration.showNotification(payload.title, {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      ...payload,
      // ANDROID FIX: Always mark as user visible
      silent: payload.kind === 'missed-checkin',
      requireInteraction: payload?.requireInteraction !== false,
    });
  }
});

// ============= NOTIFICATION CLICK HANDLER =============
self.addEventListener('notificationclick', (event) => {
  console.log('📱 Notification clicked:', event.notification.title, event.action || 'body');
  event.notification.close();
  const notifData = event.notification.data || {};
  const actionList = Array.isArray(notifData.actions) ? notifData.actions : [];
  const matchedAction = event.action ? actionList.find((a) => a && a.action === event.action) : null;
  let urlToOpen = matchedAction?.url || notifData.url || '/';

  if (!matchedAction && event.action) {
    if (event.action === 'log') urlToOpen = '/log-episode';
    else if (event.action === 'insights' || event.action === 'tips') urlToOpen = '/insights';
    else if (event.action === 'climate' || event.action === 'forecast') urlToOpen = '/climate';
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'NAVIGATE', url: urlToOpen });
          return;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(urlToOpen);
    })
  );
});

// ============= NOTIFICATION CLOSE HANDLER =============
self.addEventListener('notificationclose', (event) => {
  console.log('📱 Notification dismissed:', event.notification.title);
  // Optional: Track dismissals
});

// ============= PUSH NOTIFICATIONS (CRITICAL FIX FOR ANDROID) =============
self.addEventListener('push', (event) => {
  console.log('📱 [SW] Push event received!');

  // Resolve payload OUTSIDE the try so a later failure still shows real text.
  let data = {};
  try {
    if (event.data) {
      try {
        data = event.data.json();
      } catch (e) {
        data = { title: 'HidroAlly', body: event.data.text() };
      }
    }
  } catch (e) {
    data = {};
  }

  data = normalizeReminderPayload(data);

  // Only fall back to reminder copy if it's explicitly missing text AND it's not a climate alert
  const isClimate = data.tag?.includes('climate') || data.type === 'climate' || data.type === 'moderate' || data.type === 'high' || data.type === 'extreme';
  if (!data.body && !isClimate) {
    data = {
      ...data,
      title: data.title || LOG_REMINDER_TITLE,
      body: LOG_REMINDER_BODY,
      tag: data.tag || 'logging-reminder',
      type: data.type || 'reminder',
      kind: data.kind || 'reminder',
      url: data.url || '/log-episode',
    };
  }

  const title = data.title || (isClimate ? 'HidroAlly Alert' : LOG_REMINDER_TITLE);
  const tag = data.tag || 'sweatsmart-push';
  const url = data.url || '/';

  event.waitUntil(
    (async () => {
      try {
        // ANDROID FIX: Set proper notification options and channels
        const channelId = (data.channel === 'climate' || data.type === 'climate' || String(data.tag || '').includes('climate'))
          ? 'climate-alerts'
          : 'check-in-reminders';

        const dynamicActions = Array.isArray(data.actions) && data.actions.length
          ? data.actions.slice(0, 2)
          : channelId === 'climate-alerts'
            ? [
                { action: 'climate', title: 'See forecast', url: '/climate' },
                { action: 'log', title: 'Log how I feel', url: '/log-episode' },
              ]
            : [
                { action: 'log', title: 'Quick check-in', url: '/log-episode' },
                { action: 'climate', title: 'See weather', url: '/climate' },
              ];

        const notificationOptions = {
          body: data.body || '',
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: tag,
          data: { url, timestamp: Date.now(), actions: dynamicActions },
          // CRITICAL FOR ANDROID:
          silent: false,
          requireInteraction: true,
          vibrate: [200, 100, 200],
          // ANDROID CHANNEL SUPPORT
          channelId: channelId,
          actions: dynamicActions.map((a) => ({
            action: a.action,
            title: a.title,
          })),
        };

        if (channelId === 'climate-alerts') {
          notificationOptions.tag = 'sweatsmart-climate-alert';
          console.log('🌡️ High-priority climate alert');
        }

        await self.registration.showNotification(title, notificationOptions);
        console.log('✅ Notification shown:', title);

        // Notify open clients for audio playback (only if app is open)
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const supportedKinds = ['reminder', 'checkin', 'missed-checkin', 'low', 'moderate', 'high', 'extreme'];
        const candidateKind = data.kind || data.type || 'reminder';
        const kind = supportedKinds.includes(candidateKind) ? candidateKind : 'reminder';
        for (const client of clients) {

          client.postMessage({ type: 'PUSH_RECEIVED', data });
          // A missed check-in is informational; never play the due-now voice for it.
          if (kind !== 'missed-checkin') {
            client.postMessage({
              type: 'PLAY_NOTIFICATION_SOUND',
              kind,
            });
          }
        }

      } catch (error) {
        console.error('📱 [SW] Push error:', error);
        // Fallback still carries the real message text.
        try {
          await self.registration.showNotification(title, {
            body: data.body || LOG_REMINDER_BODY,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: tag,
            data: { url },
            silent: false,
            requireInteraction: true,
            vibrate: [200, 100, 200],
          });
        } catch (e) {
          console.error('📱 [SW] Fallback notification also failed:', e);
        }
      }
    })()
  );
});


// ============= BACKGROUND SYNC (For offline reminders) =============
self.addEventListener('sync', (event) => {
  console.log('📱 [SW] Background sync triggered:', event.tag);
  
  if (event.tag === 'sweatsmart-reminder-sync') {
    event.waitUntil(
      (async () => {
        try {
          // Sync pending reminders when connection restored
          const clients = await self.clients.matchAll();
          for (const client of clients) {

            client.postMessage({
              type: 'SYNC_REMINDERS',
            });
          }
        } catch (error) {
          console.error('📱 [SW] Sync error:', error);
        }
      })()
    );
  }
});

// ============= FETCH HANDLER =============
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return await fetch(event.request);
        } catch (error) {
          const cache = await caches.open(CACHE_NAME);
          const cached = await cache.match(OFFLINE_FALLBACK_URL);
          return cached || new Response('Offline', { status: 503, statusText: 'Offline' });
        }
      })()
    );
  }
});

console.log('📱 SweatSmart Unified Service Worker loaded - version:', CACHE_VERSION);
console.log('✅ Android notification support enabled');
