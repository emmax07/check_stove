export const COLOR_THEMES = [
  {
    id: "cerulean",
    label: "Cerulean",
    primary: "#0284c7",
    secondary: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.36)",
  },
  {
    id: "emerald",
    label: "Emerald",
    primary: "#059669",
    secondary: "#34d399",
    glow: "rgba(52, 211, 153, 0.36)",
  },
  {
    id: "crimson",
    label: "Crimson",
    primary: "#dc2626",
    secondary: "#f87171",
    glow: "rgba(248, 113, 113, 0.36)",
  },
  {
    id: "violet",
    label: "Violet",
    primary: "#7c3aed",
    secondary: "#a78bfa",
    glow: "rgba(167, 139, 250, 0.36)",
  },
  {
    id: "tangerine",
    label: "Tangerine",
    primary: "#ea580c",
    secondary: "#fb923c",
    glow: "rgba(251, 146, 60, 0.36)",
  },
  {
    id: "magenta",
    label: "Magenta",
    primary: "#c026d3",
    secondary: "#e879f9",
    glow: "rgba(232, 121, 249, 0.36)",
  },
  {
    id: "lime",
    label: "Lime",
    primary: "#65a30d",
    secondary: "#a3e635",
    glow: "rgba(163, 230, 53, 0.36)",
  },
  {
    id: "indigo",
    label: "Indigo",
    primary: "#4338ca",
    secondary: "#818cf8",
    glow: "rgba(129, 140, 248, 0.36)",
  },
  {
    id: "gold",
    label: "Gold",
    primary: "#ca8a04",
    secondary: "#facc15",
    glow: "rgba(250, 204, 21, 0.36)",
  },
  {
    id: "flamingo",
    label: "Flamingo",
    primary: "#db2777",
    secondary: "#f472b6",
    glow: "rgba(244, 114, 182, 0.36)",
  },
  {
    id: "grey",
    label: "Slate Grey",
    primary: "#475569",
    secondary: "#94a3b8",
    glow: "rgba(148, 163, 184, 0.36)",
  },
  {
    id: "teal",
    label: "Teal",
    primary: "#0d9488",
    secondary: "#2dd4bf",
    glow: "rgba(45, 212, 191, 0.36)",
  },
];

export function getActiveColorTheme(accentColor) {
  return (
    COLOR_THEMES.find((item) => item.id === accentColor) || COLOR_THEMES[0]
  );
}

export function getAccentCssVars(accentColor) {
  const theme = getActiveColorTheme(accentColor);
  return {
    "--accent-primary": theme.primary,
    "--accent-secondary": theme.secondary,
    "--accent-glow": theme.glow,
  };
}
