import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";

/**
 * Server-only privileged Supabase client using the new `sb_secret_...` key.
 * NEVER import this module in client components.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in server environment."
    );
  }

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    realtime: {
      transport:
        typeof globalThis.WebSocket !== "undefined"
          ? globalThis.WebSocket
          : (WebSocket as unknown as typeof globalThis.WebSocket),
    },
  });
}
