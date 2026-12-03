import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import useSubscription from "../hooks/useSubscription";

const COLOR_PRESETS = [
  { name: "Coral Red", hex: "#ef4444", hover: "#dc2626" },
  { name: "Ocean Teal", hex: "#0d7490", hover: "#0e5a70" },
  { name: "Royal Blue", hex: "#2563eb", hover: "#1d4ed8" },
  { name: "Emerald", hex: "#059669", hover: "#047857" },
  { name: "Amber Gold", hex: "#d97706", hover: "#b45309" },
  { name: "Violet", hex: "#7c3aed", hover: "#6d28d9" },
];

// Writes every accent-derived CSS variable so all buttons follow the selected theme colour
function applyAccent(accent) {
  const preset = COLOR_PRESETS.find((p) => p.hex === accent);
  const root = document.documentElement.style;
  root.setProperty("--accent", accent);
  root.setProperty("--accent-hover", preset?.hover ?? `color-mix(in srgb, ${accent} 85%, black)`);
  root.setProperty("--accent-soft", `${accent}22`);
}

// Apply the saved theme as soon as the app loads (so the login page and buttons match it too)
try {
  document.documentElement.setAttribute("data-theme", localStorage.getItem("ems-theme") || "light");
  applyAccent(localStorage.getItem("ems-accent") || "#ef4444");
} catch {
  /* storage unavailable: CSS defaults apply */
}

function ThemeCustomizer() {
  const [open, setOpen] = useState(false);
  const { canCustomizeTheme } = useSubscription(); // "Theme & Colors" is an Enterprise-plan feature
  const panelOpen = open && canCustomizeTheme;
  const [theme, setTheme] = useState(() => localStorage.getItem("ems-theme") || "light");
  const [accent, setAccent] = useState(() => localStorage.getItem("ems-accent") || "#ef4444");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ems-theme", theme);
  }, [theme]);

  useEffect(() => {
    applyAccent(accent);
    localStorage.setItem("ems-accent", accent);
  }, [accent]);

  return (
    <div className="theme-control-wrap">
      <button
        type="button"
        className="btn"
        onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        title="Switch Light / Dark Mode"
      >
        <span>{theme === "dark" ? "☀ Light" : "☾ Dark"}</span>
      </button>

      <span
        className="theme-lock-wrap"
        title={canCustomizeTheme ? undefined : "Theme & Colors is a PRO feature – unlock it with the Enterprise plan"}
      >
        <button
          type="button"
          className={`btn btn-accent ${canCustomizeTheme ? "" : "theme-locked"}`}
          onClick={() => setOpen((prev) => !prev)}
          disabled={!canCustomizeTheme}
        >
          <span className="color-indicator" />
          <span>Theme & Colors</span>
          {!canCustomizeTheme && <span className="pro-badge">PRO</span>}
        </button>
      </span>

      <AnimatePresence>
      {panelOpen && (
        <motion.div
          className="theme-popover-panel"
          initial={{ opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <div>
            <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "8px" }}>
              Select Theme Mode
            </div>
            <div className="theme-mode-grid">
              {[
                { id: "light", label: "Light" },
                { id: "warm", label: "Warm" },
                { id: "dark", label: "Dark" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`mode-chip ${theme === m.id ? "active" : ""}`}
                  onClick={() => setTheme(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "8px" }}>
              Select Website Color
            </div>
            <div className="swatch-row">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  className={`swatch-btn ${accent.toLowerCase() === c.hex ? "active" : ""}`}
                  style={{ backgroundColor: c.hex }}
                  onClick={() => setAccent(c.hex)}
                />
              ))}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "8px",
              borderTop: "1px solid var(--border-color)",
              fontSize: "12.5px",
            }}
          >
            <span style={{ fontWeight: 600 }}>Custom Color Picker</span>
            <input
              type="color"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              style={{
                width: "34px",
                height: "26px",
                border: "none",
                background: "transparent",
                cursor: "pointer",
              }}
            />
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}

export default ThemeCustomizer;
