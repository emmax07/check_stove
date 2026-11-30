import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { Geolocation } from "@capacitor/geolocation";
import { registerPlugin } from "@capacitor/core";
import { getTranslations } from "./i18n";

const BackgroundGeolocation = registerPlugin("BackgroundGeolocation");

const DEFAULT_REPEAT_COUNT = 3;
const HOME_RADIUS_METERS = 150;
const TWO_MIN_AWAY_METERS = 2500;
const TWO_MINUTES_MS = 2 * 60 * 1000;

const STORAGE_LEFT_HOME_AT = "stove_left_home_at";
const STORAGE_ALERT_FIRED = "stove_departure_alert_fired";

let departureWatcherId = null;
let webWatchId = null;
let speechGenerationId = 0;

const pauseMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function geocodeAddressOnDevice(addressQuery) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
    addressQuery,
  )}`;
  const response = await fetch(url, {
    headers: { "Accept-Language": "en" },
  });
  if (!response.ok) throw new Error("Geocoding network error");
  const results = await response.json();
  if (!results || results.length === 0) {
    throw new Error(
      "Address not found. Please include city and state/postal code.",
    );
  }
  return {
    lat: parseFloat(results[0].lat),
    lng: parseFloat(results[0].lon),
    addressLabel: results[0].display_name.split(",").slice(0, 2).join(","),
  };
}

function speakSingleUtterance(text, speechLang, voiceGender) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) {
      resolve();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang;
    utterance.rate = 0.92;
    utterance.pitch = voiceGender === "male" ? 0.82 : 1.12;
    utterance.volume = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = speechLang.slice(0, 2).toLowerCase();
    const matchingLangVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith(langPrefix),
    );
    const pool = matchingLangVoices.length > 0 ? matchingLangVoices : voices;

    const preferred = pool.find((v) =>
      voiceGender === "male"
        ? /male|david|james|daniel|jorge|diego|thomas|henri/i.test(v.name)
        : /female|samantha|victoria|zira|monica|paulina|amelie|marie/i.test(
            v.name,
          ),
    );
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export function stopSpeaking() {
  speechGenerationId += 1;
  try {
    if (Capacitor.isNativePlatform()) {
      TextToSpeech.stop().catch(() => {});
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  } catch (err) {
    console.error("Stop speech error:", err);
  }
}

export async function speakReminder(
  voiceGender = "female",
  language = "en",
  repeatCount = DEFAULT_REPEAT_COUNT,
  customText = null,
) {
  const t = getTranslations(language);
  const phraseToSpeak = customText || t.speechPhrase;
  const currentGen = ++speechGenerationId;

  try {
    if (Capacitor.isNativePlatform()) {
      for (let i = 0; i < repeatCount; i++) {
        if (currentGen !== speechGenerationId) return;
        await TextToSpeech.speak({
          text: phraseToSpeak,
          lang: t.speechLang,
          rate: 0.92,
          pitch: voiceGender === "male" ? 0.82 : 1.12,
          volume: 1.0,
        });
        if (i < repeatCount - 1) {
          await pauseMs(650);
          if (currentGen !== speechGenerationId) return;
        }
      }
    } else if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      for (let i = 0; i < repeatCount; i++) {
        if (currentGen !== speechGenerationId) return;
        await speakSingleUtterance(phraseToSpeak, t.speechLang, voiceGender);
        if (i < repeatCount - 1) {
          await pauseMs(650);
          if (currentGen !== speechGenerationId) return;
        }
      }
    }
  } catch (err) {
    console.error("Speech synthesis error:", err);
  }
}

export async function requestAppPermissions() {
  try {
    if (Capacitor.isNativePlatform()) {
      await LocalNotifications.requestPermissions();
      await Geolocation.requestPermissions();
    } else if (
      "Notification" in window &&
      Notification.permission !== "granted"
    ) {
      await Notification.requestPermission();
    }
  } catch (err) {
    console.warn("Permission prompt skipped or denied:", err);
  }
}

export async function scheduleReminders(settings) {
  const t = getTranslations(settings.language);
  await cancelScheduledIntervalReminders();
  if (!settings.isReminderActive) return;

  const soundFile =
    settings.voiceGender === "male"
      ? "check_stove_male.wav"
      : "check_stove_female.wav";

  if (Capacitor.isNativePlatform()) {
    const notifications = [];
    const now = Date.now();

    for (let i = 1; i <= 12; i++) {
      notifications.push({
        id: 100 + i,
        title: t.appTitle,
        body: t.speechPhrase,
        schedule: {
          at: new Date(now + i * settings.intervalMinutes * 60 * 1000),
          allowWhileIdle: true,
        },
        sound: soundFile,
      });
    }

    if (settings.bedtimeEnabled && settings.bedtimeTime) {
      const [hour, minute] = settings.bedtimeTime.split(":").map(Number);
      notifications.push({
        id: 999,
        title: t.appTitle,
        body: t.speechPhrase,
        schedule: {
          on: { hour, minute },
          repeats: true,
          allowWhileIdle: true,
        },
        sound: soundFile,
      });
    }

    await LocalNotifications.schedule({ notifications });
  }
}

export async function cancelScheduledIntervalReminders() {
  if (!Capacitor.isNativePlatform()) return;
  const ids = [
    ...Array.from({ length: 12 }, (_, idx) => ({ id: 101 + idx })),
    { id: 999 },
  ];
  await LocalNotifications.cancel({ notifications: ids });
}

// Only called when the user explicitly confirms "Stove Check (it is off)"
export async function clearDepartureAlertAndReminders() {
  localStorage.removeItem(STORAGE_LEFT_HOME_AT);
  localStorage.removeItem(STORAGE_ALERT_FIRED);

  if (Capacitor.isNativePlatform()) {
    await LocalNotifications.cancel({
      notifications: [{ id: 500 }, { id: 777 }],
    });
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel(pending);
    }
  }
}

export async function cancelAllReminders() {
  if (Capacitor.isNativePlatform()) {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel(pending);
    }
  }
}

export async function snoozeReminder(settings, snoozeMinutes = 5) {
  if (!settings.isReminderActive) return;
  const t = getTranslations(settings.language);
  await cancelAllReminders();
  const soundFile =
    settings.voiceGender === "male"
      ? "check_stove_male.wav"
      : "check_stove_female.wav";

  if (Capacitor.isNativePlatform()) {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 500,
          title: t.appTitle,
          body: t.speechPhrase,
          schedule: {
            at: new Date(Date.now() + snoozeMinutes * 60 * 1000),
            allowWhileIdle: true,
          },
          sound: soundFile,
        },
      ],
    });
  }
}

async function triggerDepartureNotification(settings) {
  const t = getTranslations(settings.language);
  const soundFile =
    settings.voiceGender === "male"
      ? "check_stove_male.wav"
      : "check_stove_female.wav";

  await speakReminder(
    settings.voiceGender,
    settings.language,
    DEFAULT_REPEAT_COUNT,
  );

  if (Capacitor.isNativePlatform()) {
    // Repeat every minute until user taps Stove Check (it is off)
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 777,
          title: t.appTitle,
          body: t.speechPhrase,
          schedule: {
            every: "minute",
            allowWhileIdle: true,
          },
          sound: soundFile,
        },
      ],
    });
  } else if (
    "Notification" in window &&
    Notification.permission === "granted"
  ) {
    new Notification(t.appTitle, { body: t.speechPhrase });
  }
}

export async function startHomeDepartureMonitor(settings, onTriggerAlert) {
  await stopHomeDepartureMonitor();

  // Stays active whenever leaveHomeAlertEnabled is ON with a homeLocation,
  // and does NOT stop until the user clicks Stove Check (it is off).
  if (!settings.leaveHomeAlertEnabled || !settings.homeLocation) {
    return;
  }

  const evaluatePosition = async (coords) => {
    if (!settings.leaveHomeAlertEnabled || !settings.homeLocation) return;

    const distance = getDistanceMeters(
      settings.homeLocation.lat,
      settings.homeLocation.lng,
      coords.latitude,
      coords.longitude,
    );

    const alreadyFired = localStorage.getItem(STORAGE_ALERT_FIRED) === "true";

    if (distance <= HOME_RADIUS_METERS) {
      localStorage.removeItem(STORAGE_LEFT_HOME_AT);
      // Do NOT clear STORAGE_ALERT_FIRED here if you want the alert to stay active
      // until the user explicitly clicks Stove Check (it is off).
      return;
    }

    let leftHomeAt = Number(localStorage.getItem(STORAGE_LEFT_HOME_AT) || 0);
    if (!leftHomeAt) {
      leftHomeAt = Date.now();
      localStorage.setItem(STORAGE_LEFT_HOME_AT, String(leftHomeAt));
    }

    const elapsedAway = Date.now() - leftHomeAt;

    if (
      !alreadyFired &&
      (distance >= TWO_MIN_AWAY_METERS || elapsedAway >= TWO_MINUTES_MS)
    ) {
      localStorage.setItem(STORAGE_ALERT_FIRED, "true");
      await triggerDepartureNotification(settings);
      if (onTriggerAlert) onTriggerAlert();
    }
  };

  if (Capacitor.isNativePlatform()) {
    departureWatcherId = await BackgroundGeolocation.addWatcher(
      {
        backgroundMessage: `${getTranslations(settings.language).appTitle} - ${
          getTranslations(settings.language).speechPhrase
        }`,
        backgroundTitle: getTranslations(settings.language).appTitle,
        requestPermissions: true,
        stale: false,
        distanceFilter: 25,
      },
      (location, error) => {
        if (error) {
          if (error.code === "NOT_AUTHORIZED") {
            console.warn("Background location permission not granted.");
          }
          return;
        }
        if (location) {
          evaluatePosition({
            latitude: location.latitude,
            longitude: location.longitude,
          });
        }
      },
    );
  } else if ("geolocation" in navigator) {
    webWatchId = navigator.geolocation.watchPosition(
      (pos) => evaluatePosition(pos.coords),
      (err) => console.warn("Geolocation watch warning:", err),
      { enableHighAccuracy: true },
    );
  }
}

export async function stopHomeDepartureMonitor() {
  if (departureWatcherId !== null && Capacitor.isNativePlatform()) {
    try {
      await BackgroundGeolocation.removeWatcher({ id: departureWatcherId });
    } catch (err) {
      console.warn("Could not remove background watcher:", err);
    }
    departureWatcherId = null;
  }
  if (webWatchId !== null && "geolocation" in navigator) {
    navigator.geolocation.clearWatch(webWatchId);
    webWatchId = null;
  }
}
