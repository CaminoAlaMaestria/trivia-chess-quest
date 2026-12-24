// Optional sign-in check for server functions that stay open to visitors but
// give the creator extra rights. Never trusts anything the browser claims
// beyond its session token.
import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";

import type { Database } from "@/integrations/supabase/types";

export async function requestIsCreator(): Promise<boolean> {
  const header = getRequest()?.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return false;
  const token = header.slice(7);
  if (token.split(".").length !== 3) return false;

  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return false;

  const supabase = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || !userId) return false;
  const { data: ok } = await supabase.rpc("has_role", { _user_id: userId, _role: "creator" });
  return ok === true;
}
