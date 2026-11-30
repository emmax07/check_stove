import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import {
  ArrowLeft,
  Languages,
  UserRound,
  MapPin,
  LocateFixed,
  Clock,
  AlarmClock,
  Volume2,
  Moon,
} from "lucide-react";
import styles from "./Settings.module.css";
import { getTranslations } from "../../services/i18n";
import {
  speakReminder,
  geocodeAddressOnDevice,
} from "../../services/reminderEngine";
import Footer from "../Footer/Footer";

const SNOOZE_OPTIONS = [2, 5, 10];

export default function Settings({ settings, onUpdateSettings, onBack }) {
  const [nameInput, setNameInput] = useState(settings.userName || "");
  const [nameSavedBanner, setNameSavedBanner] = useState("");
  const [addressInput, setAddressInput] = useState("");
  const [loadingLoc, setLoadingLoc] = useState(false);
  const [locError, setLocError] = useState("");
  const t = getTranslations(settings.language);

  const handleSaveName = (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    onUpdateSettings({ userName: cleaned });
    setNameSavedBanner(cleaned ? `${t.nameSaved} ${cleaned}` : "");
  };

  const handleSaveTypedAddress = async (e) => {
    e.preventDefault();
    if (!addressInput.trim()) return;
    setLoadingLoc(true);
    setLocError("");

    try {
      const geo = await geocodeAddressOnDevice(addressInput.trim());
      onUpdateSettings({
        homeLocation: {
          lat: geo.lat,
          lng: geo.lng,
          addressLabel: geo.addressLabel,
          savedAt: new Date().toLocaleDateString(),
        },
        leaveHomeAlertEnabled: true,
      });
      setAddressInput("");
    } catch (err) {
      setLocError(err.message);
    } finally {
      setLoadingLoc(false);
    }
  };

  const handleSaveCurrentGPS = async () => {
    setLoadingLoc(true);
    setLocError("");
    try {
      let lat;
      let lng;
      if (Capacitor.isNativePlatform()) {
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } else {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
          }),
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      }

      onUpdateSettings({
        homeLocation: {
          lat,
          lng,
          addressLabel: `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
          savedAt: new Date().toLocaleDateString(),
        },
        leaveHomeAlertEnabled: true,
      });
    } catch (err) {
      console.error("GPS lookup failed:", err);
      setLocError(
        "Could not read GPS. Please allow Location access in your browser/phone.",
      );
    } finally {
      setLoadingLoc(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <button type="button" className={styles.backBtn} onClick={onBack}>
          <ArrowLeft size={20} />
          <span>{t.backToMain}</span>
        </button>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <UserRound size={20} color="var(--brand-blue)" />
            <span>{t.nameSection}</span>
          </h2>
          <p className={styles.hint}>{t.nameHint}</p>

          <form onSubmit={handleSaveName} className={styles.addressForm}>
            <input
              type="text"
              className={styles.input}
              placeholder={t.namePlaceholder}
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setNameSavedBanner("");
              }}
              maxLength={40}
            />
            <button type="submit" className={styles.saveAddrBtn}>
              {t.saveName}
            </button>
          </form>

          {nameSavedBanner && (
            <div className={styles.savedBox}>{nameSavedBanner}</div>
          )}
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Languages size={20} color="var(--brand-blue)" />
            <span>{t.languageSection}</span>
          </h2>
          <div className={styles.choiceRow}>
            {[
              { code: "en", label: "English" },
              { code: "es", label: "Español" },
              { code: "fr", label: "Français" },
            ].map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`${styles.choiceBtn} ${
                  settings.language === lang.code ? styles.selected : ""
                }`}
                onClick={() => {
                  onUpdateSettings({ language: lang.code });
                  speakReminder(settings.voiceGender, lang.code, 3);
                }}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <MapPin size={20} color="var(--brand-blue)" />
            <span>{t.homeAddressSection}</span>
          </h2>
          <p className={styles.hint}>{t.homeAddressHint}</p>

          <form
            onSubmit={handleSaveTypedAddress}
            className={styles.addressForm}
          >
            <input
              type="text"
              className={styles.input}
              placeholder={t.addressPlaceholder}
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
            />
            <button
              type="submit"
              className={styles.saveAddrBtn}
              disabled={loadingLoc}
            >
              {loadingLoc ? t.savingAddress : t.saveTypedAddress}
            </button>
          </form>

          <button
            type="button"
            className={styles.gpsBtn}
            onClick={handleSaveCurrentGPS}
            disabled={loadingLoc}
          >
            <LocateFixed size={19} />
            <span>{t.useCurrentGps}</span>
          </button>

          {locError && <p className={styles.errorText}>{locError}</p>}

          {settings.homeLocation && (
            <div className={styles.savedBox}>
              {t.savedHome} {settings.homeLocation.addressLabel}
            </div>
          )}
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Clock size={20} color="var(--brand-blue)" />
            <span>{t.intervalSection}</span>
          </h2>
          <div className={styles.choiceRow}>
            {[2, 5, 10, 15, 30, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                className={`${styles.choiceBtn} ${
                  settings.intervalMinutes === mins ? styles.selected : ""
                }`}
                onClick={() => onUpdateSettings({ intervalMinutes: mins })}
              >
                {mins} Mins
              </button>
            ))}
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <AlarmClock size={20} color="var(--brand-blue)" />
            <span>{t.snoozeSection || "Snooze Duration"}</span>
          </h2>
          <div className={styles.choiceRow}>
            {SNOOZE_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                className={`${styles.choiceBtn} ${
                  (settings.snoozeMinutes ?? 5) === mins ? styles.selected : ""
                }`}
                onClick={() => onUpdateSettings({ snoozeMinutes: mins })}
              >
                {mins} {mins === 1 ? "Min" : "Mins"}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Volume2 size={20} color="var(--brand-blue)" />
            <span>{t.voiceSection}</span>
          </h2>
          <div className={styles.twoCol}>
            {["female", "male"].map((gender) => (
              <button
                key={gender}
                type="button"
                className={`${styles.choiceBtn} ${
                  settings.voiceGender === gender ? styles.selected : ""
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

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Moon size={20} color="var(--brand-gold)" />
            <span>{t.bedtimeSection}</span>
          </h2>
          <div className={styles.twoCol}>
            <button
              type="button"
              className={`${styles.choiceBtn} ${
                settings.bedtimeEnabled ? styles.selected : ""
              }`}
              onClick={() => onUpdateSettings({ bedtimeEnabled: true })}
            >
              {t.enabled}
            </button>
            <button
              type="button"
              className={`${styles.choiceBtn} ${
                !settings.bedtimeEnabled ? styles.selected : ""
              }`}
              onClick={() => onUpdateSettings({ bedtimeEnabled: false })}
            >
              {t.disabled}
            </button>
          </div>
          {settings.bedtimeEnabled && (
            <input
              type="time"
              className={styles.timeInput}
              value={settings.bedtimeTime}
              onChange={(e) =>
                onUpdateSettings({ bedtimeTime: e.target.value })
              }
            />
          )}
        </div>

        <Footer language={settings.language} />
      </div>
    </div>
  );
}
