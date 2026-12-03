# Employee Management & HR Dashboard

A modern, full-stack **Employee Management & HR Dashboard Web Application** built with **React**, **Vite**, **Redux**, and **Node.js**. It provides complete employee lifecycle management, interactive analytics, subscription billing, real-time notifications/inbox, an HR help center, and smooth UI animations.

---

## ✨ Key Features

### 🔐 Authentication & Admin Controls
* **Secure Login Flow:** Dedicated login screen (`Login.jsx`) integrated with Redux authentication state management (`authSlice.js`).
* **Admin Profile Management:** Quick-edit modal (`AdminProfileModal.jsx`) for updating admin details and preferences.
* **Centralized API Layer:** Clean service abstraction (`services/api.js`) for handling backend requests.

### 👥 Employee Lifecycle Management
* **Employee Directory:** Searchable and structured employee roster (`Employees.jsx`, `EmployeeTable.jsx`).
* **Detailed Profiles:** Comprehensive individual employee view (`EmployeeDetails.jsx`) with avatar helpers (`utils/avatar.js`).
* **Add & Edit Workflows:** Dedicated pages (`AddEmployee.jsx`, `EditEmployee.jsx`) powered by a reusable, validated form (`EmployeeForm.jsx`).

### 📊 Analytics & Dashboard
* **Executive Overview:** Real-time metrics and KPIs (`Dashboard.jsx`) with animated number counters (`AnimatedNumber.jsx`).
* **Financial Visualization:** Interactive company profit and loss chart (`CompanyProfitLossChart.jsx`).
* **Smooth Motion & Scroll:** Powered by Lenis smooth scrolling (`useLenis.js`) and GSAP scroll-triggered animations (`useGsapScrollAnimations.js`).

### 🔔 Notifications, Inbox & HR Help Center
* **Notifications Hub:** Centralized alert feed (`Notifications.jsx`).
* **Interactive Inbox:** Slide-over and panel-based messaging (`InboxPanels.jsx`, `useInbox.js`).
* **HR Help Center:** Self-service support portal (`HelpCenter.jsx`) covering FAQs, permissions, team rosters, and billing guides.

### 💳 Subscriptions, Billing & Customization
* **Tiered Plans & Checkout:** Configurable subscription tiers (`config/plans.js`), plan management (`Subscription.jsx`, `useSubscription.js`), checkout flow (`SubscriptionCheckout.jsx`), and refund requests (`RefundPanel.jsx`).
* **Live Theme Customizer:** Dynamic UI theme controls (`ThemeCustomizer.jsx`) and responsive layout utilities (`useMediaQuery.js`).

### 🎨 Micro-Interactions & Animations
* **Animated UI Components:** Custom motion buttons (`MotionButton.jsx`), animated icon wrappers (`AnimatedIcon.jsx`, `AnimIcons.jsx`), and Lottie vector animations (`LottieAnimation.jsx`, `lottie/animations.js`).

---

## 📁 Project Structure

```text
Employee-Management-react-app/
├── public/                     # Static public assets
├── scripts/                    # Custom dev & icon utility scripts
│   ├── add-icons.mjs
│   └── dev.js
├── server/                     # Backend server
│   └── server.js
├── src/
│   ├── app/                    # Redux store setup (store.js)
│   ├── Components/             # Reusable UI, charts, modals, forms & animations
│   ├── config/                 # Subscription plans & app config (plans.js)
│   ├── features/               # Redux slices (authSlice.js)
│   ├── hooks/                  # Custom hooks (Lenis, GSAP, Inbox, MediaQuery)
│   ├── lottie/                 # Lottie animation data & helpers
│   ├── pages/                  # Route pages (Dashboard, Employees, HelpCenter, etc.)
│   ├── services/               # API client (api.js)
│   ├── utils/                  # Helper functions (avatar.js)
│   ├── App.jsx                 # Root application & routing
│   └── main.jsx                # Application entry point
├── index.html
├── package.json
└── vite.config.js
```

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** (v18 or higher recommended)
* **npm** (comes with Node.js)

### 1. Navigate to the Project Directory
Extract the project archive and open a terminal inside the React app folder:
```bash
cd Employee-Management-react-app
```

### 2. Install Dependencies
Install all required frontend and server packages:
```bash
npm install
```

### 3. Start the Backend Server
Open a terminal window and start the Node.js server:
```bash
node server/server.js
```

### 4. Start the Frontend Development Server
In a second terminal window, run the Vite development server:
```bash
npm run dev
```
*(Alternatively, if using the custom runner script, run `node scripts/dev.js`.)*

### 5. Open in Browser
Visit the local URL shown in your terminal (typically `http://localhost:5173`) to explore the application.

---

## 🛠️ Tech Stack
* **Frontend:** React, Vite, Redux Toolkit, Tailwind CSS
* **Animations:** Motion / Framer Motion, GSAP, Lenis, Lottie
* **Backend:** Node.js (`server/server.js`)