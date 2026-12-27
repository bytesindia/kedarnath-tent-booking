import { NextResponse } from "next/server";
import { getAuthEnv, getSessionCookieName } from "@/lib/auth";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export async function POST() {
  const cookieName = await getSessionCookieName();
  const env = getAuthEnv();
  if (cookieName && env) {
    const cookieStore = await cookies();
    const token = cookieStore.get(cookieName)?.value;
    if (token) {
      await fetch(`${env.backendUrl}/auth/sign-out`, {
        method: "POST",
        headers: {
          apikey: env.publishableKey,
          cookie: `${cookieName}=${encodeURIComponent(token)}`,
          origin: new URL(env.backendUrl).origin,
        },
      }).catch(() => {});
    }
  }

  const response = NextResponse.json({ ok: true });
  for (const name of [
    cookieName,
    "amplifygen3.session_token",
    "__Host-amplifygen3.session_token",
    "__Secure-amplifygen3.session_token",
  ]) {
    if (!name) continue;
    response.cookies.set(name, "", {
      httpOnly: true,
      secure: name.startsWith("__"),
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
  return response;
}
