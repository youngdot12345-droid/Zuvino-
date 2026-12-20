import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";

const sql = neon(process.env.DATABASE_URL);
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL).origin;

async function getUser(request, required = true) {
  const authorization = request.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    if (required) throw Object.assign(new Error("Please sign in to continue."), { status: 401 });
    return null;
  }
  const { payload } = await jwtVerify(authorization.slice(7), jwks, { issuer });
  if (typeof payload.sub !== "string" || typeof payload.email !== "string" || payload.role !== "authenticated") {
    throw Object.assign(new Error("Your sign-in session is invalid."), { status: 401 });
  }
  const rows = await sql`SELECT id, username, display_name FROM public.profiles WHERE auth_subject = ${payload.sub} LIMIT 1`;
  if (!rows[0]) throw Object.assign(new Error("Your profile is not ready. Please sign in again."), { status: 404 });
  return rows[0];
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Vary", "Authorization");
  try {
    if (request.method === "GET") {
      const user = await getUser(request, false).catch(() => null);
      const posts = await sql`
        SELECT p.id, p.body, p.created_at,
          pr.username, pr.display_name, pr.avatar_url,
          (SELECT count(*)::int FROM public.post_likes l WHERE l.post_id = p.id) AS like_count,
          (SELECT count(*)::int FROM public.post_comments c WHERE c.post_id = p.id) AS comment_count,
          (SELECT count(*)::int FROM public.post_views v WHERE v.post_id = p.id) AS view_count,
          CASE WHEN ${user?.id || null}::uuid IS NULL THEN false
            ELSE EXISTS (SELECT 1 FROM public.post_likes mine WHERE mine.post_id = p.id AND mine.user_id = ${user?.id || null}::uuid)
          END AS liked_by_me
        FROM public.posts p
        JOIN public.profiles pr ON pr.id = p.author_id
        ORDER BY p.created_at DESC
        LIMIT 50
      `;
      return response.status(200).json({ ok: true, posts, user });
    }

    if (request.method !== "POST") {
      response.setHeader("Allow", "GET, POST");
      return response.status(405).json({ error: "Method not allowed." });
    }

    const user = await getUser(request, true);
    const action = request.body?.action;

    if (action === "create_post") {
      const body = typeof request.body.body === "string" ? request.body.body.trim() : "";
      if (!body || body.length > 1000) return response.status(400).json({ error: "Write a post between 1 and 1,000 characters." });
      const rows = await sql`
        INSERT INTO public.posts (author_id, body)
        VALUES (${user.id}, ${body})
        RETURNING id, body, created_at
      `;
      return response.status(201).json({ ok: true, post: { ...rows[0], username: user.username, display_name: user.display_name, like_count: 0, comment_count: 0, liked_by_me: false } });
    }

    if (action === "toggle_like") {
      const postId = request.body?.postId;
      if (typeof postId !== "string") return response.status(400).json({ error: "A post ID is required." });
      const exists = await sql`SELECT 1 FROM public.posts WHERE id = ${postId}::uuid LIMIT 1`;
      if (!exists.length) return response.status(404).json({ error: "Post not found." });
      const liked = request.body?.liked === true;
      if (liked) await sql`INSERT INTO public.post_likes (user_id, post_id) VALUES (${user.id}, ${postId}::uuid) ON CONFLICT DO NOTHING`;
      else await sql`DELETE FROM public.post_likes WHERE user_id = ${user.id} AND post_id = ${postId}::uuid`;
      const counts = await sql`SELECT count(*)::int AS like_count FROM public.post_likes WHERE post_id = ${postId}::uuid`;
      return response.status(200).json({ ok: true, like_count: counts[0].like_count, liked });
    }

    if (action === "add_comment") {
      const postId = request.body?.postId;
      const body = typeof request.body.body === "string" ? request.body.body.trim() : "";
      if (typeof postId !== "string" || !body || body.length > 1000) return response.status(400).json({ error: "Enter a comment of up to 1,000 characters." });
      const rows = await sql`
        INSERT INTO public.post_comments (author_id, post_id, body)
        SELECT ${user.id}, p.id, ${body} FROM public.posts p WHERE p.id = ${postId}::uuid
        RETURNING id, body, created_at
      `;
      if (!rows.length) return response.status(404).json({ error: "Post not found." });
      return response.status(201).json({ ok: true, comment: { ...rows[0], username: user.username, display_name: user.display_name } });
    }

    if (action === "toggle_follow") {
      const username = typeof request.body?.username === "string" ? request.body.username.trim() : "";
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) return response.status(400).json({ error: "Enter a valid creator username." });
      const targets = await sql`SELECT id, username FROM public.profiles WHERE lower(username) = lower(${username}) LIMIT 1`;
      if (!targets.length) return response.status(404).json({ error: "That creator profile is not available yet." });
      const target = targets[0];
      if (target.id === user.id) return response.status(400).json({ error: "You cannot follow your own account." });
      const shouldFollow = request.body?.following === true;
      if (shouldFollow) await sql`INSERT INTO public.follows (follower_id, followed_id) VALUES (${user.id}, ${target.id}) ON CONFLICT DO NOTHING`;
      else await sql`DELETE FROM public.follows WHERE follower_id = ${user.id} AND followed_id = ${target.id}`;
      const stats = await sql`
        SELECT
          (SELECT count(*)::int FROM public.follows WHERE followed_id = ${target.id}) AS followers,
          (SELECT count(*)::int FROM public.follows WHERE follower_id = ${target.id}) AS following
      `;
      return response.status(200).json({ ok: true, following: shouldFollow, ...stats[0] });
    }

    if (action === "profile_stats") {
      const username = typeof request.body?.username === "string" ? request.body.username.trim() : "";
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) return response.status(400).json({ error: "Enter a valid creator username." });
      const rows = await sql`
        SELECT p.id, p.username, p.display_name, p.bio, p.avatar_url,
          (SELECT count(*)::int FROM public.follows f WHERE f.followed_id = p.id) AS followers,
          (SELECT count(*)::int FROM public.follows f WHERE f.follower_id = p.id) AS following,
          (SELECT count(*)::int FROM public.posts po WHERE po.author_id = p.id) AS posts,
          (SELECT count(*)::int FROM public.post_likes pl JOIN public.posts po ON po.id = pl.post_id WHERE po.author_id = p.id) AS total_likes,
          EXISTS (SELECT 1 FROM public.follows mine WHERE mine.followed_id = p.id AND mine.follower_id = ${user.id}) AS followed_by_me
        FROM public.profiles p WHERE lower(p.username) = lower(${username}) LIMIT 1
      `;
      if (!rows.length) return response.status(404).json({ error: "Creator profile not found." });
      const posts = await sql`
        SELECT po.id, po.body, po.created_at,
          (SELECT count(*)::int FROM public.post_likes pl WHERE pl.post_id = po.id) AS like_count,
          (SELECT count(*)::int FROM public.post_comments pc WHERE pc.post_id = po.id) AS comment_count,
          (SELECT count(*)::int FROM public.post_views pv WHERE pv.post_id = po.id) AS view_count,
          EXISTS (SELECT 1 FROM public.post_likes mine WHERE mine.post_id = po.id AND mine.user_id = ${user.id}) AS liked_by_me
        FROM public.posts po WHERE po.author_id = ${rows[0].id}
        ORDER BY po.created_at DESC LIMIT 100
      `;
      return response.status(200).json({ ok: true, profile: rows[0], posts });
    }

    if (action === "record_post_view") {
      const postId = request.body?.postId;
      if (typeof postId !== "string") return response.status(400).json({ error: "A post ID is required." });
      await sql`
        INSERT INTO public.post_views (post_id, viewer_id)
        SELECT p.id, ${user.id} FROM public.posts p
        WHERE p.id = ${postId}::uuid AND p.author_id <> ${user.id}
        ON CONFLICT (post_id, viewer_id) DO UPDATE SET viewed_at = now()
      `;
      const counts = await sql`SELECT count(*)::int AS view_count FROM public.post_views WHERE post_id = ${postId}::uuid`;
      return response.status(200).json({ ok: true, view_count: counts[0].view_count });
    }

    if (action === "list_comments") {
      const postId = request.body?.postId;
      if (typeof postId !== "string") return response.status(400).json({ error: "A post ID is required." });
      const comments = await sql`
        SELECT c.id, c.body, c.created_at, pr.username, pr.display_name
        FROM public.post_comments c JOIN public.profiles pr ON pr.id = c.author_id
        WHERE c.post_id = ${postId}::uuid ORDER BY c.created_at ASC LIMIT 100
      `;
      return response.status(200).json({ ok: true, comments });
    }

    return response.status(400).json({ error: "Unknown action." });
  } catch (error) {
    console.error("Zunivo social API error:", error?.code || error?.name || "unknown");
    const status = Number.isInteger(error?.status) ? error.status : 500;
    return response.status(status).json({ error: status === 500 ? "The service is temporarily unavailable. Please try again." : error.message });
  }
}
