// Installs the Animate UI icons (https://animate-ui.com/docs/icons) used by the app, one by one,
// so a single icon that is missing from the registry never blocks the rest.
// Run:  npm run icons:add
import { spawnSync } from "node:child_process";

const ICONS = ["layout-dashboard", "users", "plus", "chart-column", "file-text", "house", "folder", "circle-question-mark", "bell", "search", "menu", "eye", "pencil", "trash-2", "x", "list-filter", "download", "star", "archive", "rotate-ccw", "clock", "mail", "user", "send", "arrow-up-right", "chevron-down", "sparkles", "calendar", "wallet", "user-plus", "laptop", "message-circle", "layout-grid", "list", "rocket", "id-card", "shield-check", "credit-card", "life-buoy", "check"];

const failed = [];
for (const name of ICONS) {
  process.stdout.write(`+ ${name} ... `);
  const r = spawnSync("npx", ["shadcn@latest", "add", `@animate-ui/icons-lucide-${name}`, "-y", "-o"], { stdio: "pipe", shell: process.platform === "win32" });
  if (r.status === 0) console.log("ok");
  else {
    console.log("skipped");
    failed.push(name);
  }
}
if (failed.length) console.log(`\nNot installed (the static fallback icon is used instead): ${failed.join(", ")}`);
