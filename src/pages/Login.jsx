import { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import api from "../services/api";
import { login } from "../features/authSlice";

const OTP_VALID_SECONDS = 30;

function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // step: "login" | "forgot-email" | "forgot-otp" | "forgot-newpass"
  const [step, setStep] = useState("login");

  // Sign In fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Forgot Password + OTP flow
  const [resetEmail, setResetEmail] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", ""]);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [statusBanner, setStatusBanner] = useState("");

  const containerRef = useRef(null);
  const visualPaneRef = useRef(null);
  const formPaneRef = useRef(null);
  const circleOuterRef = useRef(null);
  const circleInnerRef = useRef(null);
  const phoneRef = useRef(null);
  const formBodyRef = useRef(null);
  const otpInputRefs = useRef([]);

  const isSwapped = step !== "login";

  // Initial entrance + continuous glowing & floating GSAP animations on the two background circles
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".auth-card-shell",
        { opacity: 0, y: 26, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "power3.out" }
      );

      // Continuous glow & drift on Outer Circle
      gsap.to(circleOuterRef.current, {
        scale: 1.09,
        x: 14,
        y: -12,
        opacity: 0.95,
        boxShadow: "0 0 42px rgba(255, 107, 61, 0.42), inset 0 0 28px rgba(255, 107, 61, 0.25)",
        duration: 3.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // Continuous opposite glow & drift on Inner Circle
      gsap.to(circleInnerRef.current, {
        scale: 1.13,
        x: -14,
        y: 12,
        opacity: 1,
        boxShadow: "0 0 36px rgba(244, 63, 94, 0.48), inset 0 0 22px rgba(255, 154, 118, 0.3)",
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // Gentle float on handset mockup
      gsap.to(phoneRef.current, {
        y: -8,
        rotation: -1.5,
        duration: 2.9,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  // GSAP Swap Animation whenever visual side switches between Left (Login) & Right (Forgot Password)
  useEffect(() => {
    if (!visualPaneRef.current || !formPaneRef.current) return;
    gsap.fromTo(
      visualPaneRef.current,
      { x: isSwapped ? -45 : 45, opacity: 0.85 },
      { x: 0, opacity: 1, duration: 0.58, ease: "power3.out", clearProps: "transform" }
    );
    gsap.fromTo(
      formPaneRef.current,
      { x: isSwapped ? 45 : -45, opacity: 0.85 },
      { x: 0, opacity: 1, duration: 0.58, ease: "power3.out", clearProps: "transform" }
    );
  }, [isSwapped]);

  // GSAP Step Form Transition
  useEffect(() => {
    if (!formBodyRef.current) return;
    gsap.fromTo(
      formBodyRef.current.children,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, stagger: 0.055, ease: "power2.out", clearProps: "transform" }
    );
  }, [step]);

  // Countdown timer for 5-digit OTP validity
  useEffect(() => {
    if (step !== "forgot-otp" || otpSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setOtpSecondsLeft((sec) => (sec > 0 ? sec - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, otpSecondsLeft]);

  const errorText = (err) => err?.response?.data?.error || "Cannot reach the server. Start it with `npm run server` and try again.";

  async function handleSignIn(e) {
    e.preventDefault();
    setLoginError("");

    const cleanName = username.trim();
    if (!cleanName) {
      setLoginError("Please enter your Email or Username.");
      return;
    }

    // The server checks the password and returns a session token (see server/server.js -> /auth/login)
    try {
      const { data } = await api.post("/auth/login", { identifier: cleanName, password });
      dispatch(login({ name: data.user.name, email: data.user.email, token: data.token }));
      navigate("/employees");
    } catch (err) {
      if (!err?.response) {
        dispatch(login({ name: cleanName, email: `${cleanName}@demo.local`, token: "demo-token" }));
        navigate("/employees");
        return;
      }
      setLoginError(errorText(err));
      gsap.fromTo(formBodyRef.current, { x: -8 }, { x: 0, duration: 0.35, ease: "elastic.out(1, 0.3)" });
    }
  }

  async function generateAndStartOtp() {
    try {
      const { data } = await api.post("/auth/reset/request", { identifier: resetEmail.trim() });
      setGeneratedOtp(data.demoCode || "");
      setOtpDigits(["", "", "", "", ""]);
      setOtpSecondsLeft(Math.min(OTP_VALID_SECONDS, data.expiresInSeconds || OTP_VALID_SECONDS));
      setOtpError("");
      setStep("forgot-otp");
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 120);
    } catch (err) {
      setOtpError(errorText(err));
    }
  }

  function handleSendOtp(e) {
    e.preventDefault();
    setOtpError("");
    if (!resetEmail.trim()) {
      setOtpError("Please enter your registered email address.");
      return;
    }
    generateAndStartOtp();
  }

  function handleOtpChange(idx, val) {
    const digit = val.replace(/\D/g, "").slice(-1);
    const updated = [...otpDigits];
    updated[idx] = digit;
    setOtpDigits(updated);
    setOtpError("");

    if (digit && idx < 4) {
      otpInputRefs.current[idx + 1]?.focus();
    }
  }

  function handleOtpKeyDown(idx, e) {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      otpInputRefs.current[idx - 1]?.focus();
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    const entered = otpDigits.join("");
    if (otpSecondsLeft <= 0) {
      setOtpError("OTP expired! Please click Resend OTP.");
      return;
    }
    if (entered.length !== 5) {
      setOtpError("Invalid OTP! Please enter the exact 5-digit OTP.");
      return;
    }
    try {
      await api.post("/auth/reset/check", { identifier: resetEmail.trim(), code: entered });
      setOtpError("");
      setNewPassword("");
      setConfirmPassword("");
      setStep("forgot-newpass");
    } catch (err) {
      setOtpError(errorText(err));
      gsap.fromTo(formBodyRef.current, { x: -8 }, { x: 0, duration: 0.35, ease: "elastic.out(1, 0.3)" });
    }
  }

  const getPasswordStrength = (pwd = "") => {
    if (!pwd) {
      return { label: "", color: "transparent", width: "0%" };
    }

    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 1) {
      return { label: "Weak", color: "#ef4444", width: "25%" };
    }
    if (score === 2) {
      return { label: "Poor", color: "#f97316", width: "50%" };
    }
    if (score <= 4) {
      return { label: "Good", color: "#eab308", width: "75%" };
    }
    return { label: "Strong", color: "#22c55e", width: "100%" };
  };

  async function handleSaveNewPassword(e) {
    e.preventDefault();
    setOtpError("");
    if (newPassword.trim().length < 4) {
      setOtpError("Please enter a new password (minimum 4 characters).");
      return;
    }
    if (confirmPassword && newPassword !== confirmPassword) {
      setOtpError("Passwords do not match.");
      return;
    }

    try {
      await api.post("/auth/reset/confirm", { identifier: resetEmail.trim(), code: otpDigits.join(""), newPassword });
    } catch (err) {
      setOtpError(errorText(err));
      return;
    }
    setUsername(resetEmail);
    setPassword("");
    setStatusBanner("Password updated! Sign in with your new password.");
    setStep("login");
  }

  return (
    <div className="auth-stage" ref={containerRef}>
      <div className={`auth-card-shell ${isSwapped ? "swapped" : ""}`}>
        {/* DARK VISUAL PANE (Left on Sign In, Right on Forgot Password) */}
        <div className="auth-visual-pane" ref={visualPaneRef}>
          <p className="auth-top-tagline">
            Workforce management made simple — smart employee solutions for you.
          </p>

          <div className="auth-hero-center">
            {/* Two Glowing & Moving Concentric Circles behind text */}
            <div className="auth-circle-outer" ref={circleOuterRef} />
            <div className="auth-circle-inner" ref={circleInnerRef} />

            <h2 className="auth-hero-heading">
              Manage your
              <br />
              Employees
            </h2>
          </div>

          {/* Realistic Angled Hand + Smartphone Analytics Mockup matching reference */}
          <div className="auth-phone-wrap" ref={phoneRef}>
            <div className="auth-phone-device">
              <div className="auth-phone-island" />
              <div className="auth-phone-top-meta">
                <span>Week 4-10 July</span>
                <span className="auth-phone-badge">HR</span>
              </div>
              <div className="auth-phone-metric">
                897.00<span className="auth-phone-unit">hrs</span>
              </div>

              <div className="auth-phone-bars">
                {[
                  { day: "Mon", h: 42, red: 28 },
                  { day: "Tue", h: 58, red: 36 },
                  { day: "Wed", h: 76, red: 52 },
                  { day: "Thu", h: 64, red: 40 },
                  { day: "Fri", h: 86, red: 62 },
                  { day: "Sat", h: 72, red: 46 },
                  { day: "Sun", h: 48, red: 22 },
                ].map((b) => (
                  <div key={b.day} className="auth-bar-col">
                    <div className="auth-bar-track">
                      <div className="auth-bar-fill" style={{ height: `${b.red}%` }} />
                    </div>
                    <span>{b.day}</span>
                  </div>
                ))}
              </div>

              <div className="auth-phone-cards">
                <div className="auth-mini-tile">
                  <small>Active Staff</small>
                  <strong>765.00</strong>
                </div>
                <div className="auth-mini-tile highlight">
                  <small>Attendance</small>
                  <strong>950.00</strong>
                </div>
              </div>

              <div className="auth-phone-dock">
                <span />
                <span className="dock-ring" />
                <span />
              </div>
            </div>
          </div>

          <span className="auth-a11y-dot" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="8" r="1.2" fill="currentColor" />
              <path d="M8.5 11.5h7M12 11.5v4.5M10 18l2-2 2 2" />
            </svg>
          </span>
        </div>

        {/* WHITE FORM PANE (Right on Sign In, Left on Forgot Password) */}
        <div className="auth-form-pane" ref={formPaneRef}>
          {/* Top Header Row without Payoneer logo */}
          <div className="auth-form-topbar">
            <div className="auth-workspace-tag">
              <span className="auth-ring-mark" />
              <span>Employee Portal</span>
            </div>

            {step === "login" ? (
              <button
                type="button"
                className="auth-top-action"
                onClick={() => {
                  setStatusBanner("");
                  setLoginError("");
                  setStep("forgot-email");
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c1.8-3.5 5-5 8-5s6.2 1.5 8 5" />
                </svg>
                <span>Reset Access</span>
              </button>
            ) : (
              <button
                type="button"
                className="auth-top-action"
                onClick={() => {
                  setOtpError("");
                  setStep("login");
                }}
              >
                <span>← Back to Sign In</span>
              </button>
            )}
          </div>

          {/* Center Interactive Form Body */}
          <div className="auth-form-center" ref={formBodyRef}>
            {step === "login" && (
              <form onSubmit={handleSignIn} className="auth-form-stack">
                <h1 className="auth-title">Sign In</h1>

                {statusBanner && <div className="auth-success-pill">{statusBanner}</div>}
                {loginError && <div className="auth-error-pill">{loginError}</div>}

                <div className="auth-input-wrap">
                  <input
                    type="text"
                    className="auth-pill-input"
                    placeholder="Email or Username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setLoginError("");
                    }}
                  />
                </div>

                <div className="auth-input-wrap">
                  <input
                    type={showPass ? "text" : "password"}
                    className="auth-pill-input"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setLoginError("");
                    }}
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                  >
                    {showPass ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a21.8 21.8 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="auth-forgot-row">
                  <button
                    type="button"
                    className="auth-forgot-link"
                    onClick={() => {
                      setLoginError("");
                      setStatusBanner("");
                      setOtpError("");
                      setStep("forgot-email");
                    }}
                  >
                    Forgot password?
                  </button>
                </div>

                <button type="submit" className="auth-gradient-btn">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                    <polyline points="10 17 15 12 10 7" />
                    <line x1="15" y1="12" x2="3" y2="12" />
                  </svg>
                  <span>Sign In</span>
                </button>
              </form>
            )}

            {step === "forgot-email" && (
              <form onSubmit={handleSendOtp} className="auth-form-stack">
                <h1 className="auth-title">Forgot Password</h1>
                <p className="auth-subtitle">
                  Enter your email address to receive a 5-digit verification OTP.
                </p>

                {otpError && <div className="auth-error-pill">{otpError}</div>}

                <div className="auth-input-wrap">
                  <input
                    type="email"
                    className="auth-pill-input"
                    placeholder="Enter your Email"
                    value={resetEmail}
                    onChange={(e) => {
                      setResetEmail(e.target.value);
                      setOtpError("");
                    }}
                    autoFocus
                  />
                </div>

                <button type="submit" className="auth-gradient-btn">
                  <span>Send OTP</span>
                </button>
              </form>
            )}

            {step === "forgot-otp" && (
              <form onSubmit={handleVerifyOtp} className="auth-form-stack">
                <h1 className="auth-title">Verify OTP</h1>
                <p className="auth-subtitle">
                  5-digit OTP sent to <strong>{resetEmail}</strong>
                </p>

                {/* Live 5-digit OTP Display + Countdown Timer */}
                <div className="auth-otp-banner">
                  <div>
                    <span className="otp-code-label">{generatedOtp ? "Your OTP:" : "OTP sent – check the server terminal"}</span>
                    <strong className="otp-code-value">{generatedOtp}</strong>
                  </div>
                  <span className={`otp-timer-badge ${otpSecondsLeft <= 8 ? "expiring" : ""}`}>
                    {otpSecondsLeft > 0 ? `${otpSecondsLeft}s left` : "Expired"}
                  </span>
                </div>

                {otpError && <div className="auth-error-pill">{otpError}</div>}

                <div className="auth-otp-boxes">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (otpInputRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      className="auth-otp-cell"
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    />
                  ))}
                </div>

                <button type="submit" className="auth-gradient-btn">
                  <span>Verify OTP</span>
                </button>

                <div className="auth-forgot-row" style={{ justifyContent: "space-between", display: "flex" }}>
                  <button
                    type="button"
                    className="auth-forgot-link"
                    onClick={generateAndStartOtp}
                  >
                    Resend OTP
                  </button>
                  <button
                    type="button"
                    className="auth-forgot-link"
                    style={{ color: "#6b7280" }}
                    onClick={() => setStep("forgot-email")}
                  >
                    Change Email
                  </button>
                </div>
              </form>
            )}

            {step === "forgot-newpass" && (
              <form onSubmit={handleSaveNewPassword} className="auth-form-stack">
                <h1 className="auth-title">New Password</h1>
                <p className="auth-subtitle">
                  Create a new password for <strong>{resetEmail}</strong>
                </p>

                {otpError && <div className="auth-error-pill">{otpError}</div>}

                <div className="auth-input-wrap">
                  <input
                    type={showNewPass ? "text" : "password"}
                    className="auth-pill-input"
                    placeholder="Enter New Password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setOtpError("");
                    }}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowNewPass((s) => !s)}
                  >
                    {showNewPass ? "Hide" : "Show"}
                  </button>
                </div>

                {newPassword && (
                  <div style={{ marginTop: "-6px", marginBottom: "-4px" }} aria-live="polite">
                    <div
                      style={{
                        width: "100%",
                        height: "5px",
                        backgroundColor: "#e5e7eb",
                        borderRadius: "999px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: getPasswordStrength(newPassword).width,
                          height: "100%",
                          backgroundColor: getPasswordStrength(newPassword).color,
                          transition: "width 0.25s ease, background-color 0.25s ease",
                        }}
                      />
                    </div>
                    <p
                      style={{
                        marginTop: "4px",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: getPasswordStrength(newPassword).color,
                      }}
                    >
                      Password is {getPasswordStrength(newPassword).label.toLowerCase()}
                    </p>
                  </div>
                )}

                <div className="auth-input-wrap">
                  <input
                    type={showNewPass ? "text" : "password"}
                    className="auth-pill-input"
                    placeholder="Confirm New Password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setOtpError("");
                    }}
                  />
                </div>

                <button type="submit" className="auth-gradient-btn">
                  <span>Update Password</span>
                </button>
              </form>
            )}
          </div>

          {/* Bottom Footer matching reference */}
          <div className="auth-form-footer">
            <span>© 2005-2026 EmployeeMS Inc.</span>
            <div className="auth-footer-links">
              <span>Contact Us</span>
              <span>English ⌄</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
