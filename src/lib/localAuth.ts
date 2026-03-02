// Auth local sans backend — stockage localStorage + SHA-256
// Utilisé quand Supabase n'est pas configuré

const USERS_KEY = "pool_crm_users";
const SESSION_KEY = "pool_crm_session";
const SESSION_DURATION_MS = 365 * 24 * 60 * 60 * 1000; // 1 an

interface LocalUser {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface LocalSession {
  userId: string;
  email: string;
  token: string;
  expiresAt: string;
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password + "pool_crm_salt_v1");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getUsers(): LocalUser[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveUsers(users: LocalUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export async function localRegister(
  email: string,
  password: string
): Promise<{ error?: string }> {
  const users = getUsers();
  const normalized = email.trim().toLowerCase();

  if (users.find((u) => u.email === normalized)) {
    return { error: "Un compte existe déjà avec cet email." };
  }

  const user: LocalUser = {
    id: crypto.randomUUID(),
    email: normalized,
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, user]);
  return localLogin(email, password);
}

export async function localLogin(
  email: string,
  password: string
): Promise<{ error?: string }> {
  const users = getUsers();
  const normalized = email.trim().toLowerCase();
  const user = users.find((u) => u.email === normalized);

  if (!user) return { error: "Email ou mot de passe incorrect." };

  const hash = await hashPassword(password);
  if (hash !== user.passwordHash) return { error: "Email ou mot de passe incorrect." };

  const session: LocalSession = {
    userId: user.id,
    email: user.email,
    token: crypto.randomUUID(),
    expiresAt: new Date(Date.now() + SESSION_DURATION_MS).toISOString(),
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return {};
}

export function localLogout(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function getLocalSession(): LocalSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session: LocalSession = JSON.parse(raw);
    if (new Date(session.expiresAt) < new Date()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function isLocallyAuthenticated(): boolean {
  return getLocalSession() !== null;
}

export function hasLocalAccount(): boolean {
  return getUsers().length > 0;
}
