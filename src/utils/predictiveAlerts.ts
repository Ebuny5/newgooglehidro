/**
 * predictiveAlerts.ts
 * Flo-style warm, meaningful, action-ready notification builders powered by
 * the user's real logged episodes and live weather conditions.
 * Replaces guilt-tripping "You missed your 8-hour check-in" messages everywhere.
 */
export interface NotificationActionItem {
  action: string;
  title: string;
  url?: string;
}

export interface PredictiveNotification {
  title: string;
  body: string;
  url: string;
  actions: NotificationActionItem[];
  kind: 'reminder' | 'checkin' | 'forecast';
  tag: string;
}

interface EpisodeLike {
  datetime?: Date | string;
  date?: string;
  created_at?: string;
  severity?: number;
  body_areas?: string[];
  bodyAreas?: string[];
  is_dry_day?: boolean;
}

const AREA_LABEL: Record<string, string> = {
  palms: 'palms',
  hands: 'hands',
  fingers: 'fingers',
  feet_soles: 'feet',
  feet: 'feet',
  toes: 'toes',
  underarms: 'underarms',
  face: 'face',
  face_scalp: 'face and scalp',
  scalp: 'scalp',
  head: 'head',
  neck: 'neck',
  chest: 'chest',
  back: 'back',
  groin: 'groin',
  thighs: 'thighs',
  whole_body: 'whole body',
};

function shortDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getPeakWindowAndArea(episodes: EpisodeLike[]): { window: string | null; topArea: string | null } {
  const flares = episodes.filter((e) => !e.is_dry_day);
  if (flares.length < 3) return { window: null, topArea: null };

  const buckets: Record<string, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  const areaCounts: Record<string, number> = {};

  for (const ep of flares) {
    const rawDate = ep.datetime || ep.date || ep.created_at;
    if (rawDate) {
      const dt = new Date(rawDate);
      if (!Number.isNaN(dt.getTime())) {
        const h = dt.getHours();
        if (h >= 5 && h < 12) buckets.morning++;
        else if (h >= 12 && h < 17) buckets.afternoon++;
        else if (h >= 17 && h < 21) buckets.evening++;
        else buckets.night++;
      }
    }
    const areas = ep.body_areas || ep.bodyAreas || [];
    for (const a of areas) {
      const key = String(a).toLowerCase();
      areaCounts[key] = (areaCounts[key] || 0) + 1;
    }
  }

  const topWin = Object.entries(buckets).sort((a, b) => b[1] - a[1])[0];
  const topAreaEntry = Object.entries(areaCounts).sort((a, b) => b[1] - a[1])[0];

  return {
    window: topWin && topWin[1] >= 2 ? topWin[0] : null,
    topArea: topAreaEntry ? AREA_LABEL[topAreaEntry[0]] || topAreaEntry[0].replace(/_/g, ' ') : null,
  };
}

/**
 * Pattern-based daily check-in (replaces "You missed your 8-hour check-in").
 */
export function buildPatternCheckInAlert(
  episodes: EpisodeLike[] = [],
  now = new Date()
): PredictiveNotification {
  const dateLabel = shortDate(now);
  const { window: peakWindow, topArea } = getPeakWindowAndArea(episodes);

  if (peakWindow && topArea) {
    return {
      title: `${dateLabel}: How are you today?`,
      body: `You often notice flares on your ${topArea} in the ${peakWindow}. Have you felt anything yet?`,
      url: '/log-episode',
      kind: 'reminder',
      tag: 'predictive-checkin',
      actions: [
        { action: 'log', title: 'Yes, log it', url: '/log-episode' },
        { action: 'insights', title: 'See my patterns', url: '/insights' },
      ],
    };
  }

  if (topArea) {
    return {
      title: `${dateLabel}: Quick flare check-in`,
      body: `Your ${topArea} tend to be most sensitive. How are things feeling right now?`,
      url: '/log-episode',
      kind: 'reminder',
      tag: 'predictive-checkin',
      actions: [
        { action: 'log', title: 'Log how I feel', url: '/log-episode' },
        { action: 'climate', title: 'Check weather', url: '/climate' },
      ],
    };
  }

  return {
    title: `${dateLabel}: How are you feeling?`,
    body: 'A quick check-in helps HidroAlly spot your triggers and warn you before tough days ✨',
    url: '/log-episode',
    kind: 'reminder',
    tag: 'predictive-checkin',
    actions: [
      { action: 'log', title: 'Quick check-in', url: '/log-episode' },
      { action: 'climate', title: 'See weather', url: '/climate' },
    ],
  };
}

/**
 * Warm post-log follow-up (inspired by Flo Health Assistant).
 */
export function buildPostLogFollowUpAlert(args: {
  severity?: number | null;
  areas?: string[];
}): PredictiveNotification {
  const topKey = args.areas?.[0]?.toLowerCase();
  const areaText = topKey ? AREA_LABEL[topKey] || topKey.replace(/_/g, ' ') : null;
  const severityNote = args.severity && args.severity >= 3 ? ` (HDSS ${args.severity})` : '';

  return {
    title: 'HidroAlly Care Note',
    body: areaText
      ? `I noticed you logged a flare${severityNote}. Want quick cooling tips for your ${areaText}?`
      : `I noticed you logged a flare${severityNote}. Want quick cooling tips and trigger insights?`,
    url: '/insights',
    kind: 'checkin',
    tag: 'post-log-care',
    actions: [
      { action: 'tips', title: 'Yes, show tips', url: '/insights' },
      { action: 'climate', title: 'Check weather', url: '/climate' },
    ],
  };
}

/**
 * Tomorrow's weather/sweat forecast prompt.
 */
export function buildForecastAheadAlert(args: {
  dateLabel?: string;
  temperature: number;
  humidity: number;
  uvIndex?: number | null;
}): PredictiveNotification {
  const tomorrow = new Date(Date.now() + 86400000);
  const label = args.dateLabel || shortDate(tomorrow);
  const hot = args.temperature >= 30;
  const humid = args.humidity >= 65;
  const sunny = (args.uvIndex ?? 0) >= 6;

  let line = 'Conditions look relatively mild ahead — still keep cool water handy 💧';
  if (hot && humid) {
    line = `Warm and sticky air ahead (${Math.round(args.temperature)}°C, ${Math.round(args.humidity)}% humidity). Plan cool layers and shade ☀️`;
  } else if (hot) {
    line = `Hot, dry weather ahead (${Math.round(args.temperature)}°C). Heat will be the main trigger — stay shaded and hydrated ☀️`;
  } else if (humid) {
    line = `Damp, humid air ahead (${Math.round(args.humidity)}% humidity). Breathable fabrics will help keep you comfortable 💧`;
  } else if (sunny) {
    line = 'Strong sun ahead may trigger face or palm flares. Check your forecast and plan ahead ☀️';
  }

  return {
    title: `Forecast ahead: ${label}`,
    body: line,
    url: '/climate',
    kind: 'forecast',
    tag: 'forecast-ahead',
    actions: [
      { action: 'climate', title: 'See forecast', url: '/climate' },
      { action: 'log', title: 'Log how I feel', url: '/log-episode' },
    ],
  };
}
