import axios from "axios";

// Backend URL (start it with `npm run server`). Override with VITE_API_URL in a .env file if needed.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: API_URL,
});

// The server only answers signed-in users: every request carries the session token saved at login
export const TOKEN_KEY = "emp_auth_token";
export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
// An expired / invalid session (401) sends the user back to the login page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !String(err.config?.url || "").startsWith("/auth/")) {
      window.dispatchEvent(new Event("emp:unauthorized"));
    }
    return Promise.reject(err);
  }
);

// Turns a stored upload path ("/uploads/abc.jpg") into a full URL; leaves absolute URLs untouched.
export const assetUrl = (path) => {
  if (!path) return "";
  return /^(https?:|data:|blob:)/.test(path) ? path : `${API_URL}${path}`;
};

export default api;
