import { WorkspaceLoading } from "../workspace/WorkspaceLoading";
import { LoadingBlock, Skeleton } from "../shared/Skeleton";
import { ThemeToggle } from "../shared/ThemeToggle";
import {
  UserPlus,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  LoaderCircle,
  Mail,
} from "lucide-react";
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
    restoringWorkspace,
    register,
    setRegister,
    error,
    setError,
    busy,
    show,
    setPasswordVisible,
    submit,
  } = useAccount();
  if (user) return children(user);
  if (loading && restoringWorkspace) return <WorkspaceLoading />;
  return (
    <main className="login">
      <ThemeToggle />
      <WelcomePanel />
      <div className="entry">
        {loading ? (
          <LoadingBlock label="Checking session">
            <Skeleton width="60%" height={42} />
            <Skeleton width="76%" />
            <Skeleton width="28%" />
            <Skeleton height={51} />
            <Skeleton width="22%" />
            <Skeleton height={51} />
            <Skeleton height={52} />
          </LoadingBlock>
        ) : (
          <form key={String(register)} onSubmit={submit} aria-busy={busy}>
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
                  readOnly={busy}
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
                  readOnly={busy}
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
                    readOnly={busy}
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
                readOnly={busy}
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
              {busy
                ? register
                  ? "Creating account…"
                  : "Signing in…"
                : register
                  ? "Create account"
                  : "Sign in"}
              {busy ? (
                <LoaderCircle className="submit-spinner" aria-hidden="true" />
              ) : (
                <ArrowRight aria-hidden="true" />
              )}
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
        )}
      </div>
    </main>
  );
}
