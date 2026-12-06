import { useState, type FormEvent } from "react";
import {
  LockKeyhole,
  Mail,
  Package,
  Eye,
  EyeOff,
  Building2,
  UserRound,
} from "lucide-react";
import api from "../api/axios";

interface LoginProps {
  onLoginSuccess: () => void;
}

function Login({ onLoginSuccess }: LoginProps) {
  const [isRegistering, setIsRegistering] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Switch between login and registration forms
  const handleModeChange = () => {
    setIsRegistering(!isRegistering);
    setError("");
    setPassword("");
    setShowPassword(false);
  };

  // Handle login and registration form submission
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const endpoint = isRegistering
        ? "/auth/register"
        : "/auth/login";

      const payload = isRegistering
        ? {
            companyName,
            name,
            email,
            password,
          }
        : {
            email,
            password,
          };

      const response = await api.post(endpoint, payload);

      // Save JWT token so protected API requests can use it
      localStorage.setItem("token", response.data.token);

      // Save logged-in user information
      localStorage.setItem("user", JSON.stringify(response.data.user));

      onLoginSuccess();
    } catch (err: unknown) {
      const message =
        err instanceof Error && "response" in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : undefined;

      setError(
        message ||
          (isRegistering
            ? "Registration failed. Please try again."
            : "Login failed. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl sm:p-10">
        {/* StockFlow branding */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Package size={30} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            StockFlow
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Inventory & Order Management Platform
          </p>
        </div>

        {/* Form heading */}
        <div className="mb-7">
          <h2 className="text-2xl font-semibold text-slate-800">
            {isRegistering ? "Create your account" : "Welcome back"}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {isRegistering
              ? "Set up your company and start managing your inventory."
              : "Sign in to access your StockFlow dashboard."}
          </p>
        </div>

        {/* Login and registration form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Company name - registration only */}
          {isRegistering && (
            <div>
              <label
                htmlFor="companyName"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Company name
              </label>

              <div className="relative">
                <Building2
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="companyName"
                  type="text"
                  value={companyName}
                  onChange={(event) => setCompanyName(event.target.value)}
                  placeholder="Enter your company name"
                  autoComplete="organization"
                  required
                  className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          )}

          {/* Name - registration only */}
          {isRegistering && (
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Your name
              </label>

              <div className="relative">
                <UserRound
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                  className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          )}

          {/* Email field */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email address
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                autoComplete="email"
                required
                className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {/* Password field */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Password
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete={
                  isRegistering ? "new-password" : "current-password"
                }
                minLength={isRegistering ? 8 : undefined}
                required
                className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-12 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {isRegistering && (
              <p className="mt-2 text-xs text-slate-500">
                Password must contain at least 8 characters.
              </p>
            )}
          </div>

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
            >
              {error}
            </div>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? isRegistering
                ? "Creating account..."
                : "Signing in..."
              : isRegistering
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        {/* Switch between login and registration */}
        <div className="mt-7 text-center">
          <p className="text-sm text-slate-500">
            {isRegistering
              ? "Already have an account?"
              : "New to StockFlow?"}

            {" "}

            <button
              type="button"
              onClick={handleModeChange}
              className="font-semibold text-blue-600 transition hover:text-blue-700"
            >
              {isRegistering ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>

        <p className="mt-8 text-center text-xs text-slate-400">
          Secure inventory management for your business.
        </p>
      </div>
    </div>
  );
}

export default Login;
