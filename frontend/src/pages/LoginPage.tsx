import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Megaphone,
  Newspaper,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import Logo from "../components/Logo";

const TICKER = [
  "Annual General Meeting — agenda published",
  "Office closure over the national holiday",
  "New membership benefits now live",
  "Volunteer sign-ups open for the spring drive",
];

type Mode = "signin" | "signup";

export default function LoginPage() {
  const { login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<Mode>("signin");

  // sign in
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ssoEnabled, setSsoEnabled] = useState<boolean | null>(null);

  // sign up
  const [suEmail, setSuEmail] = useState("");
  const [suPassword, setSuPassword] = useState("");
  const [suConfirm, setSuConfirm] = useState("");
  const [suShowPw, setSuShowPw] = useState(false);
  const [suError, setSuError] = useState<string | null>(null);
  const [suSubmitting, setSuSubmitting] = useState(false);

  useEffect(() => {
    api
      .get<{ enabled: boolean }>("/api/auth/sso-status")
      .then((r) => setSsoEnabled(r.data.enabled))
      .catch(() => setSsoEnabled(false));
  }, []);

  const goto = (m: Mode) => {
    setError(null);
    setSuError(null);
    setMode(m);
  };

  const handleSso = () => {
    if (ssoEnabled) {
      loginWithGoogle();
    } else {
      setError(
        "Single sign-on isn't configured yet. Set SSO_CLIENT_ID and SSO_CLIENT_SECRET on the server, then restart it to activate this option."
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(user.role === "ADMIN" ? "/admin" : "/dashboard", { replace: true });
    } catch {
      setError("Invalid email or password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setSuError(null);
    if (suPassword.length < 6) {
      setSuError("Choose a password of at least 6 characters.");
      return;
    }
    if (suPassword !== suConfirm) {
      setSuError("The two passwords don't match.");
      return;
    }
    setSuSubmitting(true);
    try {
      const user = await register(suEmail, suPassword);
      navigate(user.role === "ADMIN" ? "/admin" : "/dashboard", { replace: true });
    } catch (err: any) {
      setSuError(
        err?.response?.data?.message ??
          "We couldn't create the account. The email may already be in use."
      );
    } finally {
      setSuSubmitting(false);
    }
  };

  const fill = (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="hero">
      <div className="hero-grid">
        <div className="reveal hero-copy">
          <div className="hero-brand">
            <Logo size={40} />
            <span className="brand-name">Nexa News</span>
          </div>

          <span className="eyebrow">Your daily news &amp; announcements</span>
          <h1 className="hero-title">
            Everything you <span className="accent">need to know</span>, in one place.
          </h1>
          <p className="hero-lead">
            Nexa News brings the latest headlines and important announcements together in a single,
            beautifully organized feed — so you never miss what matters.
          </p>

          <ul className="feat-list">
            <li className="feat">
              <Newspaper size={18} /> Read the latest news with full detail views
            </li>
            <li className="feat">
              <Megaphone size={18} /> Illustrated announcements with validity dates
            </li>
            <li className="feat">
              <ShieldCheck size={18} /> Your feed, saved and always up to date
            </li>
          </ul>

          <div className="ticker" aria-hidden="true">
            <div className="ticker-track">
              {[...TICKER, ...TICKER].map((t, i) => (
                <span className="ticker-item" key={i}>
                  {t}
                  <span className="ticker-dot" />
                </span>
              ))}
            </div>
          </div>

          <div className="hero-meta">
            <div>
              <div className="num">Live</div>
              <div className="lbl">Updates</div>
            </div>
            <div>
              <div className="num">Daily</div>
              <div className="lbl">Headlines</div>
            </div>
            <div>
              <div className="num">Zero</div>
              <div className="lbl">Noise</div>
            </div>
          </div>
        </div>

        <div className="card auth-card reveal">
          <div className="auth-switch" role="tablist" aria-label="Sign in or create account">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={`auth-seg ${mode === "signin" ? "active" : ""}`}
              onClick={() => goto("signin")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={`auth-seg ${mode === "signup" ? "active" : ""}`}
              onClick={() => goto("signup")}
            >
              Create account
            </button>
            <span className={`auth-seg-thumb ${mode}`} aria-hidden="true" />
          </div>

          <div className="auth-viewport">
            <div className={`auth-track ${mode}`}>
              {/* ---------- Sign in ---------- */}
              <form className="auth-pane" onSubmit={handleSubmit}>
                <span className="eyebrow">Member Access</span>
                <h1>Sign in</h1>
                <p className="auth-sub muted small">Welcome back — sign in to your account.</p>

                {error && <div className="alert">{error}</div>}

                <label>
                  Email address
                  <span className="input-wrap">
                    <Mail size={16} className="input-icon" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="username"
                      placeholder="you@example.org"
                    />
                  </span>
                </label>
                <label>
                  Password
                  <span className="input-wrap">
                    <Lock size={16} className="input-icon" />
                    <input
                      type={showPw ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="pw-toggle"
                      onClick={() => setShowPw((s) => !s)}
                      aria-label={showPw ? "Hide password" : "Show password"}
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                </label>

                <button type="submit" className="btn primary icon-text" disabled={submitting}>
                  {submitting ? "Signing in…" : "Sign in"} {!submitting && <ArrowRight size={16} />}
                </button>

                <div className="divider">
                  <span>OR</span>
                </div>

                <button type="button" className="btn sso icon-text" onClick={handleSso}>
                  <KeyRound size={16} /> Sign in with SSO
                  {ssoEnabled === false && <span className="sso-dot" title="Not configured yet" />}
                </button>

                <p className="auth-alt small">
                  New here?{" "}
                  <button type="button" className="auth-link" onClick={() => goto("signup")}>
                    Create an account
                  </button>
                </p>

                <div className="cred-block">
                  <span className="cred-title">
                    <Users size={13} /> Demo accounts — click to fill
                  </span>
                  <div className="cred-chips">
                    <button
                      type="button"
                      className="cred"
                      onClick={() => fill("admin@dernek.com", "admin123")}
                    >
                      <span className="cred-role admin">Admin</span> admin@dernek.com
                    </button>
                    <button
                      type="button"
                      className="cred"
                      onClick={() => fill("user@dernek.com", "user123")}
                    >
                      <span className="cred-role user">User</span> user@dernek.com
                    </button>
                  </div>
                </div>
              </form>

              {/* ---------- Sign up ---------- */}
              <form className="auth-pane" onSubmit={handleRegister}>
                <span className="eyebrow">Join the network</span>
                <h1>Create account</h1>
                <p className="auth-sub muted small">
                  Sign up with your email to follow the latest news and announcements.
                </p>

                {suError && <div className="alert">{suError}</div>}

                <label>
                  Email address
                  <span className="input-wrap">
                    <Mail size={16} className="input-icon" />
                    <input
                      type="email"
                      value={suEmail}
                      onChange={(e) => setSuEmail(e.target.value)}
                      required
                      autoComplete="username"
                      placeholder="you@example.org"
                    />
                  </span>
                </label>
                <label>
                  Password
                  <span className="input-wrap">
                    <Lock size={16} className="input-icon" />
                    <input
                      type={suShowPw ? "text" : "password"}
                      value={suPassword}
                      onChange={(e) => setSuPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      placeholder="At least 6 characters"
                    />
                    <button
                      type="button"
                      className="pw-toggle"
                      onClick={() => setSuShowPw((s) => !s)}
                      aria-label={suShowPw ? "Hide password" : "Show password"}
                    >
                      {suShowPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                </label>
                <label>
                  Confirm password
                  <span className="input-wrap">
                    <Lock size={16} className="input-icon" />
                    <input
                      type={suShowPw ? "text" : "password"}
                      value={suConfirm}
                      onChange={(e) => setSuConfirm(e.target.value)}
                      required
                      autoComplete="new-password"
                      placeholder="Repeat your password"
                    />
                  </span>
                </label>

                <button type="submit" className="btn primary icon-text" disabled={suSubmitting}>
                  {suSubmitting ? "Creating…" : "Create account"}{" "}
                  {!suSubmitting && <UserPlus size={16} />}
                </button>

                <p className="auth-alt small">
                  Already a member?{" "}
                  <button type="button" className="auth-link" onClick={() => goto("signin")}>
                    Sign in instead
                  </button>
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
