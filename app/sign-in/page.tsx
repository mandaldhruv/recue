import { redirect } from "next/navigation";
import { configured, owner } from "@/lib/auth";
import { Brand } from "@/components/shell";
import { signIn } from "./actions";
export const dynamic = "force-dynamic";
export default async function SignIn({ searchParams }: { searchParams: Promise<{error?: string}> }) {
  if (await owner()) redirect("/");
  const { error } = await searchParams;
  return (
    <main className="signin">
      <Brand/>
      <section className="signin-panel">
        <h1>Welcome back.</h1>
        <p>Sign in to your personal study space.</p>
        {!configured() && <p className="notice">Recue needs its dedicated Supabase project and owner account before sign-in is available.</p>}
        <form action={signIn} autoComplete="off">
          <label>Email<input type="email" name="email" defaultValue="" autoComplete="off" required/></label>
          <label>Password<input type="password" name="password" defaultValue="" autoComplete="off" required/></label>
          {error && <p role="alert" className="error-text">{error === "setup" ? "Sign-in is not configured." : "Unable to sign in. Check your credentials."}</p>}
          <button className="button primary" disabled={!configured()}>Sign in</button>
        </form>
      </section>
    </main>
  );
}
