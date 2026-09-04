import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "../lib/i18n";
import { useCreator } from "../lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acceso del creador — Camino a la Maestría" },
      {
        name: "description",
        content:
          "Entra con tu cuenta para editar las preguntas del Trivial de ajedrez Camino a la Maestría.",
      },
      { property: "og:title", content: "Acceso del creador — Camino a la Maestría" },
      {
        property: "og:description",
        content: "Inicia sesión para gestionar el banco de preguntas del Trivial de ajedrez.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const inputCls =
  "w-full rounded-lg border border-[#f4ead8]/25 bg-black/40 px-3 py-2 text-sm text-[#f4ead8] outline-none focus:border-[#e0a63c]";

function AuthPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { loading, email: sessionEmail } = useCreator();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!loading && sessionEmail) void navigate({ to: "/preguntas" });
  }, [loading, sessionEmail, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (mode === "up") {
        const { error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin + "/auth" },
        });
        if (err) throw err;
        setNotice(t("auth.checkEmail"));
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        void navigate({ to: "/preguntas" });
      }
    } catch {
      setError(mode === "up" ? t("auth.signUpError") : t("auth.signInError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#071b1d] text-[#f4ead8]">
      <section className="mx-auto max-w-md px-5 py-12">
        <nav className="text-sm font-semibold">
          <Link to="/" className="text-[#e0a63c] hover:underline">
            {t("nav.home")}
          </Link>
        </nav>

        <h1 className="mt-4 text-3xl font-extrabold">{t("auth.title")}</h1>
        <p className="mt-2 text-sm text-[#f4ead8]/75">{t("auth.desc")}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <label className="block text-sm">
            {t("auth.email")}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputCls} mt-1`}
              autoComplete="email"
            />
          </label>
          <label className="block text-sm">
            {t("auth.password")}
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputCls} mt-1`}
              autoComplete={mode === "up" ? "new-password" : "current-password"}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-[#e0a63c] px-4 py-2 font-bold text-[#071b1d] disabled:opacity-60"
          >
            {mode === "up" ? t("auth.signUp") : t("auth.signIn")}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "in" ? "up" : "in");
            setError("");
            setNotice("");
          }}
          className="mt-4 text-sm text-[#e0a63c] hover:underline"
        >
          {mode === "in" ? t("auth.toSignUp") : t("auth.toSignIn")}
        </button>

        {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
        {notice && <p className="mt-4 text-sm text-emerald-300">{notice}</p>}
      </section>
    </main>
  );
}
