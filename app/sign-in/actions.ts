"use server";
import { redirect } from "next/navigation";
import { configured, supabase } from "@/lib/auth";
export async function signIn(form: FormData) {
  if (!configured()) redirect("/sign-in?error=setup");
  const client = await supabase();
  const { data, error } = await client.auth.signInWithPassword({ email: String(form.get("email")), password: String(form.get("password")) });
  if (error || data.user?.id !== process.env.RECUE_OWNER_ID) {
    await client.auth.signOut();
    redirect("/sign-in?error=credentials");
  }
  redirect("/");
}
export async function signOut() {
  if (configured()) await (await supabase()).auth.signOut();
  redirect("/sign-in");
}
