// Single source of truth for subscription plans.
// Used by the React app AND by server/server.js (prices are re-calculated on the server).

export const TAX_RATE = 0.18;
export const PLAN_RANK = { starter: 0, business: 1, enterprise: 2 };

export const PLANS = [
  {
    id: "starter",
    name: "Starter",
    tone: "light",
    icon: "diamond",
    blurb: "Small teams getting started – up to 15 employees, core HR records and the dashboard.",
    monthly: 0,
    yearly: 0,
    employeeLimit: 15,
    themeColors: false,
    includesTitle: "Our Starter plan includes:",
    features: [
      ["Employee records (up to 15)", true],
      ["Add, edit & delete employees", true],
      ["Photo & certificate uploads", true],
      ["Dashboard & payroll overview", true],
      ["Email support", false],
      ["Advanced profit / loss analytics", false],
      ["Team roles & access control", false],
      ["Priority onboarding", false],
    ],
    addon: { name: "Basic Plus", note: "Get extra seats by upgrading.", points: ["Up to 30 employees", "Department reports"], monthly: 5, yearly: 4 },
  },
  {
    id: "business",
    name: "Business",
    tone: "dark",
    icon: "star",
    featured: true,
    blurb: "Growing companies – up to 100 employees, analytics and team access control.",
    monthly: 29,
    yearly: 25,
    employeeLimit: 100,
    themeColors: false,
    includesTitle: "Everything in Starter, plus:",
    features: [
      ["Employee records (up to 100)", true],
      ["Add, edit & delete employees", true],
      ["Photo & certificate uploads", true],
      ["Advanced profit / loss analytics", true],
      ["Email support", true],
      ["Team roles & access control", true],
      ["Attendance & leave tracking", false],
      ["Priority onboarding", false],
    ],
    addon: { name: "Business Plus", note: "Get extra seats by upgrading.", points: ["Unlimited departments", "Payroll export", "Custom report builder"], monthly: 25, yearly: 20 },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tone: "warm",
    icon: "gem",
    blurb: "Large organisations – unlimited employees, multiple admins and dedicated support.",
    monthly: 99,
    yearly: 79,
    employeeLimit: null, // unlimited
    themeColors: true, // unlocks the "Theme & Colors" panel
    includesTitle: "Everything in Business, plus:",
    features: [
      ["Unlimited employee records", true],
      ["Advanced profit / loss analytics", true],
      ["Team roles & access control", true],
      ["Attendance & leave tracking", true],
      ["Theme & Colors customisation", true],
      ["Priority onboarding", true],
      ["Multiple admin accounts", true],
      ["Dedicated account manager", true],
    ],
    addon: { name: "Enterprise Plus", note: "Get extra benefits by upgrading.", points: ["Multiple company accounts", "Team collaboration", "Single sign-on"], allIncluded: true },
  },
];

export const PLAN_BY_ID = Object.fromEntries(PLANS.map((p) => [p.id, p]));

const round2 = (n) => Math.round(n * 100) / 100;

export const savePercent = (plan) => (plan.monthly ? Math.round((1 - plan.yearly / plan.monthly) * 100) : 0);

// Refunds are possible for this long after a purchase
export const REFUND_WINDOW_MS = 5 * 60 * 60 * 1000;
export const MS_PER_MONTH = (365.25 / 12) * 24 * 3600 * 1000;

// Does this plan have a purchasable add-on? (Starter's add-on needs a paid plan, Enterprise includes everything)
export const hasAddon = (plan) => PLAN_RANK[plan.id] > 0 && !plan.addon.allIncluded;

// Order totals for a plan + billing period (yearly price is per month, billed once a year), optionally with the plan's add-on
export function computeOrder(planId, billing, withAddon = false) {
  const plan = PLAN_BY_ID[planId];
  const months = billing === "yearly" ? 12 : 1;
  const unit = billing === "yearly" ? plan.yearly : plan.monthly;
  const addonUnit = withAddon && hasAddon(plan) ? plan.addon[billing] : 0;
  const planSubtotal = round2(unit * months);
  const addonSubtotal = round2(addonUnit * months);
  const subtotal = round2(planSubtotal + addonSubtotal);
  const tax = round2(subtotal * TAX_RATE);
  return { unit, months, addonUnit, planSubtotal, addonSubtotal, subtotal, tax, total: round2(subtotal + tax) };
}

export function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() !== day) d.setDate(0); // e.g. 31 Jan + 1 month -> 28/29 Feb
  return d;
}

export const money = (n) => `$${Number(n).toFixed(2)}`;

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
