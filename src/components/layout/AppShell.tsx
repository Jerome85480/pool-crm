"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import BottomNav from "./BottomNav";
import NotificationSetup from "./NotificationSetup";
import { isSupabaseConfigured } from "@/lib/supabase";
import { isLocallyAuthenticated } from "@/lib/localAuth";

const AUTH_PATHS = ["/login", "/register"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = AUTH_PATHS.some((p) => pathname.startsWith(p));
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // Vérification auth côté client uniquement (localStorage)
    if (isAuthPage) {
      setChecked(true);
      return;
    }

    if (!isSupabaseConfigured) {
      // Vérifier l'auth locale
      if (!isLocallyAuthenticated()) {
        router.replace("/login");
        return;
      }
    }
    // Si Supabase configuré, le middleware serveur gère la redirection
    setChecked(true);
  }, [pathname, isAuthPage, router]);

  if (isAuthPage) {
    return <main className="min-h-screen">{children}</main>;
  }

  // Evite le flash de contenu avant vérification auth
  if (!checked && !isSupabaseConfigured) {
    return null;
  }

  return (
    <>
      <NotificationSetup />
      <main className="min-h-screen pb-20">{children}</main>
      <BottomNav />
    </>
  );
}
