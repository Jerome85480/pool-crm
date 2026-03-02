// Pas de BottomNav ni de NotificationSetup sur les pages d'auth
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
