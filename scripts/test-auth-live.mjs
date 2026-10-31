import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const envPath = path.resolve(".env.local");
const dotenv = fs.readFileSync(envPath, "utf8");
const env = Object.fromEntries(
  dotenv
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const [k, ...v] = l.trim().split("=");
      return [k, v.join("=")];
    })
);

console.log("Supabase Project URL:", env.NEXT_PUBLIC_SUPABASE_URL);

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function runTests() {
  console.log("\n--- TEST 1: Wrong Credentials ---");
  const signinRes = await supabase.auth.signInWithPassword({
    email: "fake_user_check_123@domain.com",
    password: "IncorrectPassword!999",
  });
  console.log("Status code:", signinRes.error?.status);
  console.log("Error message from Supabase:", signinRes.error?.message);

  if (
    signinRes.error?.message?.toLowerCase().includes("invalid login credentials")
  ) {
    console.log("✓ TEST 1 PASSED: Supabase Auth returns 'Invalid login credentials'");
  } else {
    console.log("✗ TEST 1 UNEXPECTED:", signinRes.error);
  }

  console.log("\n--- TEST 2: Password Reset Endpoint ---");
  const resetRes = await supabase.auth.resetPasswordForEmail(
    "test_reset_flow@example.com",
    {
      redirectTo: "http://localhost:3000/auth/callback?next=/reset-password",
    }
  );
  console.log("Reset error:", resetRes.error ? resetRes.error.message : "None (accepted)");
  if (!resetRes.error || resetRes.error.status === 429) {
    console.log("✓ TEST 2 PASSED: resetPasswordForEmail endpoint reachable & operational");
  }

  console.log("\n--- ALL SUPABASE LIVE AUTH CHECKS COMPLETED ---");
}

runTests().catch(console.error);

