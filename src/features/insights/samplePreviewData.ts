/**
 * Sample preview dataset for unauthenticated preview inspection in AI Studio / staging.
 * Only used when the user explicitly activates "Preview with sample data" while signed out.
 */
export function buildSamplePreviewEpisodes(now = new Date()) {
  const dayMs = 86400000;
  const isoAt = (daysAgo: number, hour: number) => {
    const d = new Date(now.getTime() - daysAgo * dayMs);
    d.setHours(hour, 15, 0, 0);
    return d.toISOString();
  };
  const dateKey = (daysAgo: number) => {
    const d = new Date(now.getTime() - daysAgo * dayMs);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const templates = [
    { daysAgo: 1, hour: 14, severity: 3, areas: ["palms", "face"], triggers: ["hot_temp", "crowded_space"] },
    { daysAgo: 2, hour: 19, severity: 2, areas: ["palms", "feet"], triggers: ["temp_shift"] },
    { daysAgo: 3, hour: 12, severity: 0, areas: [], triggers: [], dry: true },
    { daysAgo: 4, hour: 15, severity: 4, areas: ["face", "palms", "chest"], triggers: ["hot_temp", "stress"] },
    { daysAgo: 5, hour: 9, severity: 2, areas: ["palms"], triggers: ["anxiety", "caffeine_coffee"] },
    { daysAgo: 6, hour: 12, severity: 0, areas: [], triggers: [], dry: true },
    { daysAgo: 7, hour: 16, severity: 3, areas: ["face", "palms", "feet"], triggers: ["hot_temp", "high_humidity"] },
    { daysAgo: 9, hour: 20, severity: 3, areas: ["palms", "fingers"], triggers: ["stress", "crowded_space"] },
    { daysAgo: 10, hour: 12, severity: 0, areas: [], triggers: [], dry: true },
    { daysAgo: 11, hour: 13, severity: 3, areas: ["face", "chest"], triggers: ["hot_temp", "temp_shift"] },
    { daysAgo: 13, hour: 18, severity: 2, areas: ["feet", "toes"], triggers: ["synthetic_fabrics"] },
    { daysAgo: 15, hour: 14, severity: 4, areas: ["palms", "face", "feet"], triggers: ["hot_temp", "anxiety"] },
    { daysAgo: 18, hour: 10, severity: 2, areas: ["palms"], triggers: ["stress"] },
    { daysAgo: 20, hour: 12, severity: 0, areas: [], triggers: [], dry: true },
    { daysAgo: 22, hour: 15, severity: 3, areas: ["face", "palms"], triggers: ["hot_temp", "temp_shift"] },
    { daysAgo: 25, hour: 21, severity: 3, areas: ["palms", "feet"], triggers: ["crowded_space", "hot_temp"] },
    { daysAgo: 28, hour: 12, severity: 0, areas: [], triggers: [], dry: true },
    { daysAgo: 32, hour: 14, severity: 3, areas: ["face", "chest"], triggers: ["hot_temp"] },
    { daysAgo: 36, hour: 17, severity: 2, areas: ["palms", "hands"], triggers: ["temp_shift", "stress"] },
    { daysAgo: 41, hour: 13, severity: 4, areas: ["face", "palms", "feet"], triggers: ["hot_temp", "high_humidity"] },
  ];

  return templates.map((t, idx) => {
    const dt = isoAt(t.daysAgo, t.hour);
    return {
      id: `sample-${idx + 1}`,
      date: t.dry ? dateKey(t.daysAgo) : dt,
      datetime: new Date(dt),
      severity: t.dry ? 1 : t.severity,
      severityLevel: t.dry ? 1 : t.severity,
      body_areas: t.areas,
      bodyAreas: t.areas,
      triggers: t.triggers.map((id) => ({ type: "environmental", value: id, label: id })),
      created_at: dt,
      createdAt: new Date(dt),
      is_dry_day: Boolean(t.dry),
    };
  });
}
