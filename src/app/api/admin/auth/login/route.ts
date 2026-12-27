import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { getAuthEnv, signInOnServer } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter valid email and password." },
        { status: 400 }
      );
    }

    const result = await signInOnServer(parsed.data.email, parsed.data.password);
    if ("error" in result) {
      const msg =
        result.error === "BACKEND_NOT_CONFIGURED"
          ? "Amplify backend environment variables are not configured."
          : result.error === "INVALID_EMAIL_OR_PASSWORD"
          ? "Invalid email or password."
          : `Sign-in failed (${result.error}).`;
      return NextResponse.json({ error: msg }, { status: 401 });
    }

    const { name, value, options } = result.cookie;
    const env = getAuthEnv()!;
    const cookieHeader = `${name}=${encodeURIComponent(value)}`;
    const auth = createServerAuth({
      baseUrl: `${env.backendUrl}/auth`,
      publishableKey: env.publishableKey,
      headers: new Headers({ cookie: cookieHeader }),
    });
    const { data } = await auth.getUser();
    if (!data?.user?.id) {
      return NextResponse.json(
        { error: "Unable to verify session." },
        { status: 401 }
      );
    }

    const adminRes = await query(
      `select user_id from public.admins where user_id = $1 limit 1`,
      [data.user.id]
    );
    if (adminRes.rowCount === 0) {
      return NextResponse.json(
        { error: "This account is not authorized as an admin." },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      user: {
        id: data.user.id,
        email: data.user.email ?? parsed.data.email,
        name: data.user.name ?? null,
      },
    });
    response.cookies.set(name, value, options);
    return response;
  } catch (err) {
    console.error("[api/admin/auth/login]", err);
    return NextResponse.json(
      { error: "Login failed due to a server error." },
      { status: 500 }
    );
  }
}
