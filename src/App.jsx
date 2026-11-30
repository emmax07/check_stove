import { useState, useEffect } from "react";
import {
  getLocalSettings,
  saveLocalSettings,
} from "./services/localStorageService";
import { requestAppPermissions } from "./services/reminderEngine";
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

  const handleUpdateSettings = (partialData) => {
    setSettings((prev) => {
      const updated = { ...prev, ...partialData };
      saveLocalSettings(updated);
      return updated;
    });
  };

  if (screen === "settings") {
    return (
      <Settings
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onBack={() => setScreen("dashboard")}
      />
    );
  }

  return (
    <Dashboard
      settings={settings}
      onUpdateSettings={handleUpdateSettings}
      onOpenSettings={() => setScreen("settings")}
    />
  );
}
