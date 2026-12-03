// `npm run dev` -> starts the employees API (port 5000) and the Vite dev server together.
import { spawn } from "node:child_process";

const run = (cmd, args) => spawn(cmd, args, { stdio: "inherit", shell: true });

const server = run("node", ["server/server.js"]);
const vite = run("npx", ["vite"]);

function stop() {
  server.kill();
  vite.kill();
  process.exit();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
vite.on("exit", stop);
server.on("exit", (code) => {
  if (code) console.error("\n[dev] Backend stopped (is port 5000 already in use?).");
});
