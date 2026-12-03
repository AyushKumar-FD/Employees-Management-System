import { createSlice } from "@reduxjs/toolkit";

const savedUser = (() => {
  try {
    const raw = localStorage.getItem("emp_auth_user");
    // a saved user without a session token (older version) has to sign in again
    return raw && localStorage.getItem("emp_auth_token") ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

// Profile details the admin edited are remembered per login email, so they survive logging out and in again
const PROFILES_KEY = "emp_admin_profiles";
const readProfiles = () => {
  try {
    return JSON.parse(localStorage.getItem(PROFILES_KEY) || "{}");
  } catch {
    return {};
  }
};

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: savedUser,
    customPasswords: {}, // maps lowercased email/username -> newly reset password
  },
  reducers: {
    login: (state, action) => {
      const { token, ...userInfo } = action.payload;
      const loginKey = String(userInfo.email || "").toLowerCase();
      state.user = { ...userInfo, ...readProfiles()[loginKey], loginKey };
      try {
        if (token) localStorage.setItem("emp_auth_token", token);
        localStorage.setItem("emp_auth_user", JSON.stringify(state.user));
      } catch {}
    },
    updateProfile: (state, action) => {
      if (!state.user) return;
      const profile = { ...action.payload, profileEdited: true };
      state.user = { ...state.user, ...profile };
      try {
        localStorage.setItem("emp_auth_user", JSON.stringify(state.user));
        const key = state.user.loginKey || String(state.user.email || "").toLowerCase();
        localStorage.setItem(PROFILES_KEY, JSON.stringify({ ...readProfiles(), [key]: profile }));
      } catch {}
    },
    logout: (state) => {
      state.user = null;
      try {
        localStorage.removeItem("emp_auth_user");
        localStorage.removeItem("emp_auth_token");
      } catch {}
    },
    setResetPassword: (state, action) => {
      const { identifier, newPassword } = action.payload;
      if (identifier && newPassword) {
        state.customPasswords[identifier.trim().toLowerCase()] = newPassword;
      }
    },
  },
});

export const { login, logout, setResetPassword, updateProfile } = authSlice.actions;

export default authSlice.reducer;
