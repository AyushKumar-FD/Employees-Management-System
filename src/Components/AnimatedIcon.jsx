import { useEffect, useRef, useState } from "react";

// Animate UI icons (https://animate-ui.com/docs/icons) are copied into ./animate-ui/icons by the shadcn CLI:
//   npm run icons:add
// Until they are installed this component simply renders `fallback` (the original static icon),
// so the app keeps working either way.
const modules = import.meta.glob("./animate-ui/icons/*.{jsx,tsx,js,ts}", { eager: true });

const HOST_SELECTOR = ".nt-card, .hc-card, .sidebar-link, .emp-icon-btn, .ef-close, .navbar-menu-btn, .btn, .ef-btn, button, a";

const toPascal = (slug) =>
  slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

function resolveIcon(name) {
  const key = Object.keys(modules).find((k) => /([^/]+)\.[jt]sx?$/.exec(k)?.[1] === name);
  if (!key) return null;
  const mod = modules[key];
  const pascal = toPascal(name);
  return mod[pascal] || mod[`${pascal}Icon`] || mod.default || null;
}

// name: icon file slug, e.g. "bell", "trash-2", "layout-dashboard"
function AnimatedIcon({ name, size = 17, className = "", fallback = null }) {
  const Icon = resolveIcon(name);
  const ref = useRef(null);
  const [active, setActive] = useState(false);

  // The icon plays whenever the button / link / row that contains it is hovered (not just the icon itself)
  useEffect(() => {
    if (!Icon) return;
    const host = ref.current?.closest(HOST_SELECTOR);
    if (!host) return;
    const on = () => setActive(true);
    const off = () => setActive(false);
    host.addEventListener("mouseenter", on);
    host.addEventListener("mouseleave", off);
    host.addEventListener("focusin", on);
    host.addEventListener("focusout", off);
    return () => {
      host.removeEventListener("mouseenter", on);
      host.removeEventListener("mouseleave", off);
      host.removeEventListener("focusin", on);
      host.removeEventListener("focusout", off);
    };
  }, [Icon]);

  if (!Icon) return fallback;

  return (
    <span ref={ref} className={`au-icon ${className}`}>
      <Icon size={size} animate={active} />
    </span>
  );
}

export default AnimatedIcon;
