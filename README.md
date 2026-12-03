# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Backend (employees API)

The employees CRUD API is a dependency-free Node server in `server/server.js`.

```bash
npm run dev      # starts the API (http://localhost:5000) AND the React app together
npm run server   # API only
```

Data is stored in `server/data/employees.json` (seeded on first run) and uploaded photos/certifications in `server/uploads/`.
Set `VITE_API_URL` if the API runs on a different address.

## UI libraries

GSAP (+ ScrollTrigger), Motion (`motion/react`), Lenis smooth scroll and Lottie (`lottie-react`) are used across the app.
After pulling these changes run `npm install` once to fetch the new packages (`motion`, `lenis`, `lottie-react`).
The layout is responsive: below 1024px the sidebar becomes a slide-in menu, and the employees table turns into cards below 860px.

## Animate UI icons

Icons use [Animate UI](https://animate-ui.com/docs/icons). Install them once:

```bash
npm install
npm run icons:add
```

This copies the icon sources into `src/Components/animate-ui/icons/` (one by one, so an icon missing from the registry is simply skipped). It also covers the HR Help Center and Notifications pages. Until then the app shows the original static icons (nothing breaks).

## Login & server-side security

The **server** enforces the login. Every API call except `/auth/*` and the public `/uploads/*` files needs `Authorization: Bearer <token>`; without it the server answers `401` and the app returns to the login page.

- `POST /auth/login` checks the password (default rule `<username>1234`, or the password set through *Forgot password*) and returns a session token valid for 12 hours. 5 wrong attempts lock that user + device for 60 seconds.
- *Forgot password* uses a 5-digit code created by the server (printed in the server terminal as `[auth] ...` and shown in the window in demo mode; set `AUTH_CODE_DISPLAY=off` to show it only in the terminal). The new password is stored hashed (scrypt) in `server/data/auth.json`; after a reset the old default password stops working and other sessions are signed out.
- Logging out ends the session on the server too.
- Still a demo: the default password is guessable and there is no email gateway. For real use, replace the password rule in `passwordOk()` (`server/server.js`) with real accounts and send the reset code by email/SMS.

## Subscriptions & payment verification

Pick a plan on **Subscription** -> *Proceed to checkout* -> *Start My Subscription*. The payment is confirmed with a **6-digit verification code**: enter it in the window that opens and the plan activates.

- No SMS / email gateway or card processor is connected, so the code is printed in the terminal running the server (`[payment] Verification code ...`) and, in demo mode, shown inside the window. Set `PAYMENT_CODE_DISPLAY=off` to show it only in the terminal. To use a real gateway, send the code from `issueCode()` in `server/server.js`.
- A code is valid for 5 minutes, allows 5 wrong attempts, and can be re-sent every 30 seconds; the checkout itself stays open for 10 minutes.
- Subscription data is stored in `server/data/subscription.json`. Plans and prices live in `src/config/plans.js`.
- Enterprise unlocks the **Theme & Colors** panel; the employee limit follows the plan (Starter 15, Business 100, Enterprise unlimited).
- **Logout** deactivates the subscription plan (and its features).
- **Refunds** can be requested within 5 hours of purchase (`REFUND_WINDOW_MS` in `src/config/plans.js`); refunding also deactivates the plan.
- **+ Add on** adds the plan's add-on to the active subscription (or to the order of the plan being selected) and raises the price.
- **Admin profile** (sidebar, below Subscription) can be edited only while a plan is active.
