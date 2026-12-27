import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { query } from "./db";

export interface AdminSession {
  userId: string;
  email: string | null;
  name: string | null;
}

export function getAuthEnv() {
  const backendUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!backendUrl || !publishableKey) {
    return null;
  }
  return { backendUrl, publishableKey };
}

export async function signInOnServer(email: string, password: string) {
  const env = getAuthEnv();
  if (!env) {
    return { error: "BACKEND_NOT_CONFIGURED" as const };
  }

  const answer = await fetch(`${env.backendUrl}/auth/sign-in/email`, {
    method: "POST",
    headers: {
      apikey: env.publishableKey,
      "content-type": "application/json",
      origin: new URL(env.backendUrl).origin,
    },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  if (!answer.ok) {
    const body = (await answer.json().catch(() => ({}))) as { code?: string };
    return { error: String(body.code ?? `HTTP_${answer.status}`) };
  }

  for (const line of answer.headers.getSetCookie()) {
    const [pair, ...attributes] = line.split(";");
    const eqIndex = pair.indexOf("=");
    if (eqIndex < 0) continue;
    const name = pair.slice(0, eqIndex).trim();
    const rawValue = pair.slice(eqIndex + 1);
    if (!name.endsWith("amplifygen3.session_token") || !rawValue) continue;
    const maxAgeAttr = attributes.find((a) =>
      a.trim().toLowerCase().startsWith("max-age=")
    );
    const maxAge = maxAgeAttr ? Number(maxAgeAttr.split("=")[1]) : undefined;
    return {
      cookie: {
        name,
        value: decodeURIComponent(rawValue),
        options: {
          httpOnly: true,
          secure: name.startsWith("__"),
          sameSite: "lax" as const,
          path: "/",
          maxAge: maxAge && Number.isFinite(maxAge) ? maxAge : undefined,
        },
      },
    };
  }

  return { error: "NO_SESSION_COOKIE" as const };
}

export async function getSessionCookieName(): Promise<string | null> {
  const cookieStore = await cookies();
  for (const c of cookieStore.getAll()) {
    if (c.name.endsWith("amplifygen3.session_token")) {
      return c.name;
    }
  }
  return null;
}

export async function getCurrentAdmin(): Promise<AdminSession | null> {
  const env = getAuthEnv();
  if (!env) return null;

  const cookieStore = await cookies();
  const auth = createServerAuth({
    baseUrl: `${env.backendUrl}/auth`,
    publishableKey: env.publishableKey,
    cookies: cookieStore,
  });

  const { data, error } = await auth.getUser();
  if (error || !data?.user?.id) {
    return null;
  }

  const user = data.user;
  const adminRes = await query<{ user_id: string }>(
    `select user_id from public.admins where user_id = $1 limit 1`,
    [user.id]
  );

  if (adminRes.rowCount === 0) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    name: user.name ?? null,
  };
}

export async function requireAdmin(): Promise<AdminSession | null> {
  return getCurrentAdmin();
}
