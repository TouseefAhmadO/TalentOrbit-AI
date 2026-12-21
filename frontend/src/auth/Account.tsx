import { ThemeToggle } from "../shared/ThemeToggle";
import {
  UserPlus,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { SessionLoader } from "./SessionLoader";
import type { Member } from "../shared/types";
import { WelcomePanel } from "./WelcomePanel";
import { useAccount } from "./useAccount";

import "./account.css";
export function Account({
  children,
}: {
  children: (user: Member) => React.ReactNode;
}) {
  const {
    user,
    loading,
    register,
    setRegister,
    error,
    setError,
    busy,
    show,
    setPasswordVisible,
    submit,
  } = useAccount();
  if (loading) return <SessionLoader label="Checking session" />;
  if (user) return children(user);
  return (
    <>
      {busy && (
        <SessionLoader label={register ? "Creating account" : "Signing in"} />
      )}
      <main className="login" hidden={busy}>
        <ThemeToggle />
        <WelcomePanel />
        <div className="entry">
          <form key={String(register)} onSubmit={submit}>
            {register && <UserPlus className="entry-symbol" />}
            <h2>{register ? "Create your account" : "Welcome back"}</h2>
            <p>
              {register
                ? "Set up your account to start hiring."
                : "Sign in to your recruiting workspace."}
            </p>
            {register && (
              <label>
                Full name
                <input
                  autoComplete="name"
                  name="name"
                  maxLength={100}
                  placeholder="Your full name"
                  required
                />
              </label>
            )}
            <label>
              Email address
              <span className="field">
                <Mail />
                <input
                  type="email"
                  name="email"
                  maxLength={150}
                  autoComplete="username"
                  placeholder="you@company.com"
                  required
                />
              </span>
            </label>
            {register &&
              !["127.0.0.1", "localhost"].includes(location.hostname) && (
                <label>
                  Registration code
                  <input
                    type="password"
                    name="registration_code"
                    required
                    autoComplete="off"
                    placeholder="Provided by the workspace operator"
                  />
                </label>
              )}
            <label htmlFor="password">Password</label>
            <div className="field password">
              <LockKeyhole />
              <input
                id="password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                placeholder={
                  register ? "At least 8 characters" : "Enter your password"
                }
                minLength={register ? 8 : 1}
                required
              />
              <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setPasswordVisible(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {register ? "Create account" : "Sign in"}
              <ArrowRight />
            </button>
            <div className="switch">
              {register ? "Already registered?" : "New to TalentOrbit?"}
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setRegister(!register);
                  setError("");
                  setPasswordVisible(false);
                }}
              >
                {register ? "Sign in" : "Create account"}
              </button>
            </div>
            <div className="security">
              <ShieldCheck /> Private access for your hiring team
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
