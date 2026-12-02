(() => {
  function readStoredPreferences() {
    let preference = "system";
    let accent = "default";
    let locale = "zh-CN";
    let radius = 0.5;
    try {
      const stored = localStorage.getItem("lycobo-admin:theme:v1");
      if (stored === "light" || stored === "dark" || stored === "system") preference = stored;
      accent = localStorage.getItem("lycobo-admin:accent:v1") || "default";
      const language = localStorage.getItem("lycobo-admin:locale:v1");
      if (language === "en" || language === "zh-TW") locale = language;
    } catch {
      /* Theme remains usable when storage is unavailable. */
    }
    try {
      const display = JSON.parse(localStorage.getItem("lycobo-admin:display:v1") || "{}");
      if (display && [0, 0.25, 0.5, 0.75, 1].includes(display.radius)) radius = display.radius;
    } catch {
      /* Malformed display settings must not discard the saved color theme. */
    }
    return { preference, accent, locale, radius };
  }

  function resolveTheme(preference) {
    if (preference !== "system") return preference;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  const { preference, accent, locale, radius } = readStoredPreferences();
  const theme = resolveTheme(preference);
  const root = document.documentElement;
  root.dataset.adminRadius = String(radius);
  root.style.setProperty("--radius-control", `${radius * 16}px`);
  root.dataset.themePreference = preference;
  root.dataset.locale = locale;
  root.lang = locale;
  const aliases = {
    blue: "default",
    cyan: "sky",
    purple: "lavender",
    green: "mint",
    red: "netflix",
    orange: "rabbit",
  };
  const themes = [
    "default",
    "sky",
    "lavender",
    "mint",
    "netflix",
    "uber",
    "spotify",
    "coinbase",
    "airbnb",
    "discord",
    "rabbit",
  ];
  const selected = Object.hasOwn(aliases, accent) ? aliases[accent] : accent;
  root.dataset.accent = themes.includes(selected) ? selected : "default";
  root.dataset.designTheme = root.dataset.accent;
  root.style.removeProperty("--accent");
  root.dataset.theme = theme;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#060607" : "#f5f5f5");
})();
