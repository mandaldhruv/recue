import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
export const localPreview = () => process.env.NODE_ENV !== "production" && process.env.RECUE_LOCAL_PREVIEW === "1";
export const configured = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY && process.env.RECUE_OWNER_ID);
export async function supabase() {
  const jar = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: { getAll: () => jar.getAll(), setAll: values => { try { values.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* proxy refreshes cookies */ } } }
  });
}
export async function owner() {
  if (localPreview()) return { id: "local", email: "Local preview" };
  if (!configured()) return null;
  const client = await supabase();
  const { data, error } = await client.auth.getClaims();
  if (error || !data?.claims.sub || data.claims.sub !== process.env.RECUE_OWNER_ID) return null;
  return { id: data.claims.sub, email: String(data.claims.email || "") };
}
