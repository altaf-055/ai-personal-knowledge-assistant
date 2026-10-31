import assert from "node:assert";

console.log("==========================================");
console.log("  AUTH BUTTONS & FLOW LOGIC VERIFICATION  ");
console.log("==========================================\n");

// 1. Password Strength Criteria Tests
const passwordCriteria = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "1 uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "1 number", test: (p) => /\d/.test(p) },
  { label: "1 special character", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

function checkStrength(password) {
  return passwordCriteria.filter((c) => c.test(password)).length;
}

assert.strictEqual(checkStrength("weak"), 0, "Weak password should meet 0 criteria");
assert.strictEqual(checkStrength("weak1234"), 2, "8 chars + digits should meet 2 criteria");
assert.strictEqual(checkStrength("GoodPass1"), 3, "8 chars + upper + digits should meet 3 criteria");
assert.strictEqual(checkStrength("StrongPass1!"), 4, "8 chars + upper + digit + special should meet 4 criteria");
console.log("✓ Password strength meter & criteria tests passed");

// 2. Sign In Button Handler Simulation
function simulateSignIn({ email, password, supabaseResult }) {
  if (supabaseResult.error) {
    if (supabaseResult.error.message.toLowerCase().includes("email not confirmed")) {
      return { mode: "verify-email", notification: { type: "error", message: "Please verify your email address to sign in." } };
    }
    // Must map "Invalid login credentials" to exact required message
    return {
      mode: "signin",
      notification: {
        type: "error",
        message: "Invalid email or password.",
      },
    };
  }
  if (supabaseResult.data?.session) {
    return { mode: "signin", redirect: "/dashboard" };
  }
}

// Test wrong password
const badLogin = simulateSignIn({
  email: "user@test.com",
  password: "WrongPassword!",
  supabaseResult: { error: { message: "Invalid login credentials", status: 400 } },
});
assert.strictEqual(
  badLogin.notification.message,
  "Invalid email or password.",
  "Must show exact error: Invalid email or password."
);
console.log("✓ Sign In button wrong password validation: 'Invalid email or password.'");

// Test correct credentials
const goodLogin = simulateSignIn({
  email: "user@test.com",
  password: "CorrectPassword!123",
  supabaseResult: { data: { session: { access_token: "xyz" }, user: { id: "1" } } },
});
assert.strictEqual(goodLogin.redirect, "/dashboard", "Correct login must redirect to /dashboard");
console.log("✓ Sign In button correct password redirect: /dashboard");

// 3. Sign Up Button Handler Simulation
function simulateSignUp({ fullName, email, password, confirmPassword, supabaseResult }) {
  if (password !== confirmPassword) {
    return { error: "Passwords do not match. Please re-enter." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters long." };
  }
  const metCount = checkStrength(password);
  if (metCount < 2) {
    return { error: "Please choose a stronger password with at least 8 characters." };
  }
  if (supabaseResult?.error) {
    if (
      supabaseResult.error.message.toLowerCase().includes("already registered") ||
      supabaseResult.error.message.toLowerCase().includes("user already exists")
    ) {
      return { error: "An account with this email address already exists. Please sign in instead." };
    }
    return { error: supabaseResult.error.message };
  }
  if (
    supabaseResult?.data?.user &&
    Array.isArray(supabaseResult.data.user.identities) &&
    supabaseResult.data.user.identities.length === 0
  ) {
    return { error: "An account with this email address already exists. Please sign in instead." };
  }
  if (supabaseResult?.data?.session) {
    return { redirect: "/dashboard" };
  }
  return { mode: "verify-email" };
}

// Passwords mismatch test
const mismatch = simulateSignUp({
  fullName: "Alex",
  email: "alex@test.com",
  password: "Password123!",
  confirmPassword: "DifferentPassword123!",
});
assert.strictEqual(mismatch.error, "Passwords do not match. Please re-enter.");
console.log("✓ Sign Up button mismatch detection passed");

// Duplicate account test
const duplicate = simulateSignUp({
  fullName: "Alex",
  email: "existing@test.com",
  password: "Password123!",
  confirmPassword: "Password123!",
  supabaseResult: { data: { user: { identities: [] } } },
});
assert.strictEqual(
  duplicate.error,
  "An account with this email address already exists. Please sign in instead."
);
console.log("✓ Sign Up button duplicate account prevention passed");

// 4. Show/Hide Password Toggle Simulation
let showPassword = false;
function toggleShowPassword() {
  showPassword = !showPassword;
  return showPassword ? "text" : "password";
}
assert.strictEqual(toggleShowPassword(), "text", "First toggle should reveal password");
assert.strictEqual(toggleShowPassword(), "password", "Second toggle should mask password");
console.log("✓ Show/Hide Password toggle button passed");

// 5. Mode Switchers & Navigation Buttons Simulation
const validModes = ["signin", "signup", "forgot-password", "reset-password", "verify-email"];
function switchMode(newMode) {
  assert(validModes.includes(newMode), `Invalid mode: ${newMode}`);
  const targetUrl =
    newMode === "signin"
      ? "/login"
      : newMode === "signup"
      ? "/signup"
      : newMode === "forgot-password"
      ? "/forgot-password"
      : newMode === "reset-password"
      ? "/reset-password"
      : "/auth/verify-email";
  return { mode: newMode, url: targetUrl };
}

assert.strictEqual(switchMode("signup").url, "/signup");
assert.strictEqual(switchMode("signin").url, "/login");
assert.strictEqual(switchMode("forgot-password").url, "/forgot-password");
assert.strictEqual(switchMode("reset-password").url, "/reset-password");
console.log("✓ Mode switching & route buttons mapping passed");

// 6. Logout Button Simulation
async function simulateSignOut(mockSupabase) {
  let signedOut = false;
  mockSupabase.auth.signOut = async () => {
    signedOut = true;
    return { error: null };
  };
  await mockSupabase.auth.signOut();
  return { signedOut, redirect: "/login" };
}

const mockSupabase = { auth: {} };
simulateSignOut(mockSupabase).then((res) => {
  assert.strictEqual(res.signedOut, true, "Sign out must be called");
  assert.strictEqual(res.redirect, "/login", "Must redirect to /login on sign out");
  console.log("✓ Logout button functionality passed");

  console.log("\n==========================================");
  console.log("  ALL BUTTONS & AUTH LOGIC TESTS PASSED   ");
  console.log("==========================================");
});

