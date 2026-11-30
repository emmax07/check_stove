const STORAGE_KEY = "check_stove_mvp_v3";

export const DEFAULT_LOCAL_SETTINGS = {
  theme: "light", // 'light' | 'dark'
  language: "en", // 'en' | 'es' | 'fr'
  userName: "", // User-entered name or nickname (stored on device)
  planBadge: "Home Safety Active",
  isReminderActive: true,
  intervalMinutes: 2, // 5, 10, 15, 30, or 60
  snoozeMinutes: 2,
  bedtimeEnabled: true,
  bedtimeTime: "21:30",
  voiceGender: "female", // 'female' | 'male'
  homeLocation: {
    lat: 41.0793,
    lng: -85.1394,
    addressLabel: "123 Maple St.",
    savedAt: "Today",
  },
  leaveHomeAlertEnabled: true,
  lastConfirmedAt: null,
};

export function getLocalSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LOCAL_SETTINGS;
    return { ...DEFAULT_LOCAL_SETTINGS, ...JSON.parse(raw) };
  } catch (err) {
    console.error("Error reading local settings:", err);
    return DEFAULT_LOCAL_SETTINGS;
  }
}

export function saveLocalSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error("Error saving local settings:", err);
  }
}
