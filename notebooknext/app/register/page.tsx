
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../lib/firebase";

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    // Validate password length
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    // Validate password confirmation
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setLoading(true);

    try {
      // Create Firebase account and sign in
      await createUserWithEmailAndPassword(auth, email, password);

      router.push("/authed");
    } catch (err) {
      const code = (err as { code?: string }).code;

      if (code === "auth/email-already-in-use") {
        setError("An account with this email already exists.");
      } else if (code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else if (code === "auth/weak-password") {
        setError("Password must be at least 6 characters.");
      } else {
        setError("Couldn't create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  const inputClass = (hasError: boolean) =>
    `mt-1 w-full rounded-lg border px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#3443d6]/30 ${
      hasError ? "border-red-600" : "border-gray-300"
    }`;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

        {/* Logo */}
        <div className="flex items-center gap-2">
          <Image
            src="/pocket-notebook-logo.svg"
            alt=""
            width={24}
            height={24}
          />
          <span className="font-semibold text-gray-900">
            Pocket Notebook
          </span>
        </div>

        {/* Heading */}
        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          Create account
        </h1>

        <p className="mt-1 text-sm text-gray-600">
          Start keeping your notes in one place.
        </p>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-gray-800"
            >
              Email
            </label>

            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass(false)}
            />
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-gray-800"
            >
              Password
            </label>

            <div className="mt-1 flex items-center gap-2">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!error}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#3443d6]/30 ${
                  error ? "border-red-600" : "border-gray-300"
                }`}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-sm font-semibold text-[#3443d6] hover:underline"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-semibold text-gray-800"
            >
              Confirm password
            </label>

            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={!!error}
              className={inputClass(!!error)}
            />
          </div>

          {/* Error Message */}
          {error && (
            <p
              role="alert"
              className="text-xs text-red-600"
            >
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#3443d6] py-2.5 text-sm font-semibold text-white hover:bg-[#2b38b8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        {/* Login Link */}
        <p className="mt-4 text-center text-sm text-gray-700">
          Already have an account?{" "}
          <Link
            href="/"
            className="text-[#3443d6] underline"
          >
            Log in
          </Link>
        </p>

      </div>
    </main>
  );
}
