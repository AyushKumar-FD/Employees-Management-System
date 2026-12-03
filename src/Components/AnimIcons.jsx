// Icons for the HR Help Center and Notifications pages.
// They use the Animate UI icon library (https://animate-ui.com/docs/icons) through <AnimatedIcon/> - installed with
// `npm run icons:add`. Until an icon is installed, the matching pure SVG + CSS version below is shown instead, so the
// pages always work. `idle` makes an icon float gently all the time.
import AnimatedIcon from "./AnimatedIcon";

// our icon name -> Animate UI (lucide) icon slug
export const SLUGS = {
  star: "star", archive: "archive", trash: "trash-2", restore: "rotate-ccw", clock: "clock", mail: "mail", user: "user",
  send: "send", close: "x", search: "search", arrow: "arrow-up-right", chevron: "chevron-down", sparkle: "sparkles",
  bell: "bell", calendar: "calendar", wallet: "wallet", userplus: "user-plus", laptop: "laptop", message: "message-circle",
  grid: "layout-grid", list: "list", rocket: "rocket", users: "users", idcard: "id-card", shield: "shield-check",
  card: "credit-card", lifebuoy: "life-buoy", check: "check", help: "circle-question-mark",
};

const PATHS = {
  star: ["M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"],
  archive: ["M3 4h18v4H3z", "M5 8v12h14V8", "M10 12h4"],
  trash: ["M3 6h18", "M8 6V4h8v2", "M6 6l1 14h10l1-14"],
  restore: ["M3 12a9 9 0 1 0 3-6.7", "M3 4v5h5"],
  clock: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 7v5l3 2"],
  mail: ["M3 6h18v12H3z", "M3 7l9 6 9-6"],
  user: ["M20 21a8 8 0 1 0-16 0", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"],
  send: ["M22 2L11 13", "M22 2l-7 20-4-9-9-4z"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M20 20l-3.5-3.5"],
  arrow: ["M7 17L17 7", "M8 7h9v9"],
  chevron: ["M6 9l6 6 6-6"],
  sparkle: ["M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z", "M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"],
  bell: ["M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9", "M13.7 21a2 2 0 0 1-3.4 0"],
  calendar: ["M3 5h18v16H3z", "M3 10h18", "M8 3v4", "M16 3v4"],
  wallet: ["M3 6a2 2 0 0 1 2-2h13v4", "M3 6v12a2 2 0 0 0 2 2h16V8H5a2 2 0 0 1-2-2", "M16 14h2"],
  userplus: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M19 8v6", "M22 11h-6"],
  laptop: ["M4 5h16v11H4z", "M2 20h20"],
  message: ["M21 12a8 8 0 0 1-11.6 7.1L3 20l1-4.6A8 8 0 1 1 21 12z"],
  grid: ["M3 3h7v7H3z", "M14 3h7v7h-7z", "M3 14h7v7H3z", "M14 14h7v7h-7z"],
  list: ["M4 6h16", "M4 12h16", "M4 18h16"],
  rocket: ["M5 16c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9A2.2 2.2 0 0 0 5 16z", "M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z", "M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0", "M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"],
  users: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M22 21v-2a4 4 0 0 0-3-3.9", "M16 3.1a4 4 0 0 1 0 7.8"],
  idcard: ["M3 5h18v14H3z", "M8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M5.5 16a3 3 0 0 1 5 0", "M14 9h4", "M14 13h4"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "M9 12l2 2 4-4"],
  card: ["M2 5h20v14H2z", "M2 10h20", "M6 15h4"],
  lifebuoy: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M5.6 5.6l3.2 3.2", "M15.2 15.2l3.2 3.2", "M18.4 5.6l-3.2 3.2", "M8.8 15.2l-3.2 3.2"],
  check: ["M5 12l5 5 10-10"],
  help: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3", "M12 17h.01"],
};

function Fallback({ name, size = 16, className = "", idle = false, strokeWidth = 1.9 }) {
  const d = PATHS[name] || PATHS.help;
  return (
    <svg
      className={`ai ai--${name} ${idle ? "ai-idle" : ""} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {d.map((p) => (
        <path key={p} d={p} />
      ))}
    </svg>
  );
}

export default function AIcon({ name, size = 16, className = "", idle = false, strokeWidth = 1.9 }) {
  return (
    <AnimatedIcon
      name={SLUGS[name] || SLUGS.help}
      size={size}
      className={`${idle ? "ai-idle" : ""} ${className}`}
      fallback={<Fallback name={name} size={size} className={className} idle={idle} strokeWidth={strokeWidth} />}
    />
  );
}
