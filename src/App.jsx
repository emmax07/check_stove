import { useState, useEffect } from "react";
import {
  getLocalSettings,
  saveLocalSettings,
} from "./services/localStorageService";
import { requestAppPermissions } from "./services/reminderEngine";
import { getAccentCssVars } from "./config/colorThemes";
import Dashboard from "./components/Dashboard/Dashboard";
import Settings from "./components/Settings/Settings";

export default function App() {
  const [settings, setSettings] = useState(getLocalSettings);
  const [screen, setScreen] = useState("dashboard");

  useEffect(() => {
    requestAppPermissions();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      settings.theme || "light",
    );
  }, [settings.theme]);

  useEffect(() => {
    const accentVars = getAccentCssVars(settings.accentColor);
    const rootStyle = document.documentElement.style;
    Object.entries(accentVars).forEach(([key, value]) => {
      rootStyle.setProperty(key, value);
    });
  }, [settings.accentColor]);

  const handleUpdateSettings = (partialData) => {
    setSettings((prev) => {
      const updated = { ...prev, ...partialData };
      saveLocalSettings(updated);
      return updated;
    });
  };

  const navClass =
    screen === "settings" ? "navSlideFromRight" : "navSlideFromLeft";

  return (
    <div key={screen} className={navClass}>
      {screen === "settings" ? (
        <Settings
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onBack={() => setScreen("dashboard")}
        />
      ) : (
        <Dashboard
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onOpenSettings={() => setScreen("settings")}
        />
      )}
    </div>
  );
}
