import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";

const databaseUrl = process.env.DATABASE_URL;
const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
const authBaseUrl = process.env.NEON_AUTH_BASE_URL;

if (!databaseUrl || !jwksUrl || !authBaseUrl) {
  throw new Error("Profile service is missing required server configuration.");
}

const sql = neon(databaseUrl);
const jwks = createRemoteJWKSet(new URL(jwksUrl));
const issuer = new URL(authBaseUrl).origin;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed." });
  }

  const authorization = request.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return response.status(401).json({ error: "Please sign in again." });
  }

  try {
    const { payload } = await jwtVerify(authorization.slice(7), jwks, { issuer });
    const userId = payload.sub;
    const email = payload.email;

    if (
      typeof userId !== "string" ||
      !UUID_PATTERN.test(userId) ||
      payload.role !== "authenticated" ||
      typeof email !== "string" ||
      !email.includes("@")
    ) {
      return response.status(401).json({ error: "Your sign-in session is not valid." });
    }

    const requestedName = typeof request.body?.displayName === "string"
      ? request.body.displayName.trim().slice(0, 60)
      : "";
    const displayName = requestedName || email.split("@")[0].slice(0, 60) || "Zunivo User";
    const baseUsername = email
      .split("@")[0]
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 15) || "user";
    const username = `${baseUsername}_${userId.replace(/-/g, "").slice(0, 6)}`;

    const rows = await sql`
      INSERT INTO public.profiles (auth_subject, username, display_name)
      VALUES (${userId}, ${username}, ${displayName})
      ON CONFLICT (auth_subject)
      DO UPDATE SET updated_at = NOW()
      RETURNING id, username, display_name
    `;

    return response.status(200).json({ ok: true, profile: rows[0] });
  } catch (error) {
    console.error("Profile provisioning failed:", error?.code || error?.name || "unknown");
    return response.status(401).json({ error: "We couldn't verify your session. Please log in again." });
  }
}
