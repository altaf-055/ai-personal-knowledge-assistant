import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function AuthButton() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const signOut = async () => {
    "use server";
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login");
  };

  return user ? (
    <div className="flex items-center gap-3">
      <span className="hidden sm:inline text-xs text-[var(--foreground-secondary)] truncate max-w-[160px]">
        {user.user_metadata?.full_name || user.email}
      </span>
      <form action={signOut}>
        <button
          type="submit"
          className="flex items-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 hover:border-red-500/30 transition-all cursor-pointer"
        >
          Sign Out
        </button>
      </form>
    </div>
  ) : (
    <Link
      href="/login"
      className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-glow hover:shadow-glow-lg hover:brightness-110 transition-all"
    >
      Sign In
    </Link>
  );
}
