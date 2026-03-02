"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase";
import { localRegister } from "@/lib/localAuth";

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      if (isSupabaseConfigured) {
        // Inscription Supabase (cloud)
        const supabase = createClient();
        const { error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (authError) {
          if (authError.message.includes("already registered")) {
            setError("Cet email est déjà utilisé. Connectez-vous.");
          } else {
            setError(authError.message);
          }
          return;
        }
        // Avec Supabase, redirection directe (email confirmation optionnelle)
        router.push("/");
        router.refresh();
      } else {
        // Inscription locale (localStorage)
        const { error: localError } = await localRegister(email, password);
        if (localError) {
          setError(localError);
          return;
        }
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("Erreur lors de la création du compte. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Pool header */}
      <div className="pool-header px-6 pt-16 pb-20 relative text-center">
        <div className="relative z-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm mb-4">
            <PoolWaveIcon className="h-9 w-9 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">PoolCRM</h1>
          <p className="text-brand-200 mt-1 text-sm">Créez votre compte commercial</p>
        </div>
        <div className="pool-wave">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-10">
            <path
              d="M0,60 C200,100 400,20 600,60 C800,100 1000,20 1200,60 L1200,120 L0,120 Z"
              className="fill-gray-50"
            />
          </svg>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 bg-gray-50 px-5 -mt-2">
        <div className="max-w-sm mx-auto">
          <div className="card p-6 shadow-md">
            <h2 className="text-xl font-bold text-gray-900 mb-1">Créer un compte</h2>
            <p className="text-sm text-gray-400 mb-5">Gratuit — aucune carte bancaire requise</p>

            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Email professionnel</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="vous@exemple.com"
                  required
                  autoComplete="email"
                />
              </div>
              <div>
                <label className="label">Mot de passe</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                  placeholder="8 caractères minimum"
                  required
                  autoComplete="new-password"
                  minLength={8}
                />
                {password.length > 0 && (
                  <div className="mt-1.5 flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          password.length >= i * 3
                            ? i <= 2
                              ? "bg-red-400"
                              : i === 3
                              ? "bg-sand-400"
                              : "bg-pool-500"
                            : "bg-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="label">Confirmer le mot de passe</label>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={`input-field ${
                    confirm && confirm !== password ? "border-red-300 focus:border-red-400" : ""
                  }`}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                />
                {confirm && confirm !== password && (
                  <p className="mt-1 text-xs text-red-500">Les mots de passe ne correspondent pas</p>
                )}
              </div>
              <button
                type="submit"
                disabled={loading || (!!confirm && confirm !== password)}
                className="btn-primary w-full py-3 text-base"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Création...
                  </span>
                ) : (
                  "Créer mon compte"
                )}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-400">
                Déjà un compte ?{" "}
                <Link href="/login" className="text-brand-600 font-medium hover:underline">
                  Se connecter
                </Link>
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400">
            <svg className="h-3.5 w-3.5 text-pool-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
            </svg>
            Données stockées en sécurité sur votre appareil
          </div>
        </div>
      </div>
    </div>
  );
}

function PoolWaveIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 17.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
    </svg>
  );
}
