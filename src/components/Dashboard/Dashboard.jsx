import { useEffect, useState } from "react";
import {
  Sun,
  Moon,
  Settings as SettingsIcon,
  CheckCircle2,
  AlarmClock,
  Volume2,
  MapPin,
  Navigation,
  ChevronRight,
  Home,
  BellRing,
  UserRound,
} from "lucide-react";
import styles from "./Dashboard.module.css";
import { getTranslations } from "../../services/i18n";
import {
  speakReminder,
  stopSpeaking,
  scheduleReminders,
  cancelScheduledIntervalReminders,
  clearDepartureAlertAndReminders,
  snoozeReminder,
  startHomeDepartureMonitor,
  stopHomeDepartureMonitor,
} from "../../services/reminderEngine";
import { getAccentCssVars } from "../../config/colorThemes";
import Footer from "../Footer/Footer";

export default function Dashboard({
  settings,
  onUpdateSettings,
  onOpenSettings,
}) {
  const [bannerMessage, setBannerMessage] = useState("");
  const t = getTranslations(settings.language);

  const {
    isReminderActive,
    intervalMinutes,
    voiceGender,
    language,
    bedtimeEnabled,
    bedtimeTime,
    leaveHomeAlertEnabled,
    homeLocation,
    accentColor,
  } = settings;

  const glassStyle = getAccentCssVars(accentColor);

  // Foreground interval and scheduled reminders for active stove sessions
  useEffect(() => {
    let foregroundInterval = null;

    if (isReminderActive) {
      scheduleReminders({
        isReminderActive,
        intervalMinutes,
        voiceGender,
        language,
        bedtimeEnabled,
        bedtimeTime,
      });

      foregroundInterval = setInterval(
        () => {
          if (!isReminderActive) return;
          speakReminder(voiceGender, language, 3);
          setBannerMessage(t.speechPhrase);
        },
        intervalMinutes * 60 * 1000,
      );
    } else {
      cancelScheduledIntervalReminders();
    }

    return () => {
      if (foregroundInterval) clearInterval(foregroundInterval);
    };
  }, [
    isReminderActive,
    intervalMinutes,
    voiceGender,
    language,
    bedtimeEnabled,
    bedtimeTime,
    t.speechPhrase,
  ]);

  // Departure monitor runs whenever leaveHomeAlertEnabled and homeLocation are set,
  // persisting across backgrounding/unmount until Stove Check is confirmed.
  useEffect(() => {
    if (leaveHomeAlertEnabled && homeLocation) {
      startHomeDepartureMonitor(
        {
          leaveHomeAlertEnabled,
          homeLocation,
          language,
          voiceGender,
        },
        () => {
          setBannerMessage(t.speechPhrase);
        },
      );
    }
  }, [
    leaveHomeAlertEnabled,
    homeLocation,
    language,
    voiceGender,
    t.speechPhrase,
  ]);

  const handleToggleMaster = async () => {
    const next = !settings.isReminderActive;
    onUpdateSettings({ isReminderActive: next });

    if (next) {
      setBannerMessage(
        t.checkingEvery.replace("{mins}", settings.intervalMinutes),
      );
      await speakReminder(
        settings.voiceGender,
        settings.language,
        1,
        t.voiceStoveOn,
      );
    } else {
      await cancelScheduledIntervalReminders();
      stopSpeaking();
      setBannerMessage(t.remindersOff);
      await speakReminder(
        settings.voiceGender,
        settings.language,
        1,
        t.voiceStoveOff,
      );
    }
  };

  const handleConfirmChecked = async () => {
    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    onUpdateSettings({
      isReminderActive: false,
      lastConfirmedAt: now,
    });
    await clearDepartureAlertAndReminders();
    await stopHomeDepartureMonitor();
    stopSpeaking();
    setBannerMessage(t.lastConfirmed.replace("{time}", now));
    await speakReminder(
      settings.voiceGender,
      settings.language,
      1,
      t.voiceStoveChecked,
    );
  };

  const snoozeMins = settings.snoozeMinutes ?? 5;

  const handleSnooze = async () => {
    await snoozeReminder(settings, snoozeMins);
    setBannerMessage(t.snoozeBtn.replace("{mins}", snoozeMins));
  };

  const handleToggleTheme = () => {
    onUpdateSettings({ theme: settings.theme === "dark" ? "light" : "dark" });
  };

  const trimmedName = (settings.userName || "").trim();
  const initials = trimmedName
    ? trimmedName
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : null;

  return (
    <div className={styles.page} style={glassStyle}>
      <div className={styles.ambientOrbOne} aria-hidden="true" />
      <div className={styles.ambientOrbTwo} aria-hidden="true" />

      <main className={styles.shell}>
        <header className={`${styles.glassPanel} ${styles.topBar}`}>
          <div className={styles.profileCluster}>
            <div className={styles.avatar}>
              {initials || <UserRound size={24} />}
            </div>
            <div>
              <div className={styles.userName}>
                {trimmedName || t.defaultName}
              </div>
              {/* <div className={styles.statusSubtle}>
                {settings.isReminderActive ? t.stoveIsOn : t.remindersOff}
              </div> */}
            </div>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.iconGlassBtn}
              onClick={handleToggleTheme}
              aria-label="Toggle Light and Dark Mode"
              title={settings.theme === "dark" ? "Light Mode" : "Dark Mode"}
            >
              {settings.theme === "dark" ? (
                <Sun size={20} />
              ) : (
                <Moon size={20} />
              )}
            </button>
            <button
              type="button"
              className={styles.settingsGlassBtn}
              onClick={onOpenSettings}
              aria-label={t.settings || "Settings"}
            >
              <SettingsIcon size={19} />
              {/* <span>{t.settings || "Settings"}</span> */}
            </button>
          </div>
        </header>

        <div className={styles.brandHeader}>
          <h1 className={styles.appTitle}>{t.appTitle}</h1>
          <p className={styles.subtitle}>
            {settings.isReminderActive
              ? t.checkingEvery.replace("{mins}", settings.intervalMinutes)
              : settings.lastConfirmedAt
                ? t.lastConfirmed.replace("{time}", settings.lastConfirmedAt)
                : t.tapWhenInUse}
          </p>
        </div>

        {bannerMessage && (
          <div className={styles.alertBanner} role="status" aria-live="polite">
            <BellRing size={20} />
            <span>{bannerMessage}</span>
          </div>
        )}

        <button
          type="button"
          className={`${styles.heroBtn} ${
            settings.isReminderActive ? styles.heroOn : styles.heroOff
          }`}
          onClick={handleToggleMaster}
        >
          <span className={styles.heroEyebrow}>{t.stoveStatus}</span>
          <span className={styles.heroMain}>
            {settings.isReminderActive ? t.stoveIsOn : t.remindersOff}
          </span>
          <span className={styles.heroHint}>
            {settings.isReminderActive ? t.tapToTurnOff : t.tapToTurnOn}
          </span>
        </button>

        <button
          type="button"
          className={styles.confirmBtn}
          onClick={handleConfirmChecked}
        >
          <CheckCircle2 size={24} />
          <span>{t.confirmBtn}</span>
        </button>

        <div className={styles.snoozeRow}>
          <button
            type="button"
            className={styles.snoozeBtn}
            onClick={handleSnooze}
          >
            <AlarmClock size={22} />
            <span>{t.snoozeBtn.replace("{mins}", snoozeMins)}</span>
          </button>
          <button
            type="button"
            className={styles.voiceTestBtn}
            onClick={() =>
              speakReminder(settings.voiceGender, settings.language, 3)
            }
          >
            <Volume2 size={21} />
            <span>{t.voiceBtn}</span>
          </button>
        </div>

        <section className={`${styles.glassPanel} ${styles.card}`}>
          <div className={styles.controlGroup}>
            <span className={styles.controlLabel}>{t.remindMeEvery}</span>
            <div className={styles.segmented3}>
              {[2, 5, 10, 15, 30, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`${styles.segBtn} ${
                    settings.intervalMinutes === mins ? styles.segActive : ""
                  }`}
                  onClick={() => onUpdateSettings({ intervalMinutes: mins })}
                >
                  {mins} Mins
                </button>
              ))}
            </div>
          </div>

          <div className={styles.controlGroup}>
            <span className={styles.controlLabel}>{t.reminderVoice}</span>
            <div className={styles.segmented2}>
              {["female", "male"].map((gender) => (
                <button
                  key={gender}
                  type="button"
                  className={`${styles.segBtn} ${
                    settings.voiceGender === gender ? styles.segActive : ""
                  }`}
                  onClick={() => {
                    onUpdateSettings({ voiceGender: gender });
                    speakReminder(gender, settings.language, 3);
                  }}
                >
                  {gender === "female" ? t.female : t.male}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.inlineRow}>
            <span className={styles.controlLabel}>{t.dailyBedtimeCheck}</span>
            <input
              type="time"
              className={styles.timeBadgeInput}
              value={settings.bedtimeTime}
              onChange={(e) =>
                onUpdateSettings({
                  bedtimeTime: e.target.value,
                  bedtimeEnabled: true,
                })
              }
            />
          </div>

          <div className={styles.inlineRow}>
            <div>
              <div className={styles.controlLabel}>
                {t.leavingHomeSafetyAlert}
              </div>
              <span className={styles.controlSub}>
                {settings.homeLocation?.addressLabel || t.locationNotSet}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.leaveHomeAlertEnabled}
              aria-label={t.leavingHomeSafetyAlert}
              className={`${styles.switchBtn} ${
                settings.leaveHomeAlertEnabled ? styles.switchOn : ""
              }`}
              onClick={() =>
                onUpdateSettings({
                  leaveHomeAlertEnabled: !settings.leaveHomeAlertEnabled,
                })
              }
            >
              <span className={styles.switchThumb} />
            </button>
          </div>
        </section>

        <section className={`${styles.glassPanel} ${styles.card}`}>
          <div className={styles.cardTitleRow}>
            <Navigation size={21} className={styles.accentIcon} />
            <span>{t.leavingHomeTitle}</span>
          </div>
          <div className={styles.statusRow}>
            <span>
              {t.statusLabel}{" "}
              {settings.leaveHomeAlertEnabled
                ? t.monitoringProximity
                : t.proximityPaused}
            </span>
            {settings.homeLocation && (
              <span className={styles.detectedPill}>{t.homeDetected}</span>
            )}
          </div>

          <div className={styles.mapBox}>
            <div className={styles.geofenceRing} />
            <div className={styles.homePin}>
              <Home size={15} />
              <span>{settings.homeLocation?.addressLabel || t.notSet}</span>
            </div>
            <div className={styles.mapFooter}>
              <span>{t.perimeterLabel}</span>
              <span>{t.localGpsLabel}</span>
            </div>
          </div>

          <button
            type="button"
            className={styles.metaBtn}
            onClick={onOpenSettings}
          >
            <span className={styles.metaLeft}>
              <MapPin size={19} className={styles.accentIcon} />
              <span>
                {t.editHomeLocation}{" "}
                {settings.homeLocation?.addressLabel || t.notSet}
              </span>
            </span>
            <ChevronRight size={19} />
          </button>

          <button
            type="button"
            className={styles.metaBtn}
            onClick={onOpenSettings}
          >
            <span className={styles.metaLeft}>
              <AlarmClock size={19} color="var(--brand-gold)" />
              <span>{t.alertTiming}</span>
            </span>
            <ChevronRight size={19} />
          </button>
        </section>

        <Footer language={settings.language} />
      </main>
    </div>
  );
}
