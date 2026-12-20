import { createAuthClient } from "@neon/auth";

const NEON_AUTH_URL = import.meta.env.VITE_NEON_AUTH_URL;
if (!NEON_AUTH_URL) {
  throw new Error("Missing VITE_NEON_AUTH_URL. Copy .env.example to .env.local and configure the Neon Auth URL.");
}
const authClient = createAuthClient(NEON_AUTH_URL);

const signupTab = document.getElementById("signupTab");
const loginTab = document.getElementById("loginTab");
const heading = document.getElementById("heading");
const subheading = document.getElementById("subheading");
const nameLabel = document.getElementById("nameLabel");
const password = document.getElementById("password");
const submitBtn = document.getElementById("submitBtn");
const notice = document.getElementById("notice");
const form = document.getElementById("authForm");
const emailInput = document.getElementById("email");
const togglePasswordBtn = document.getElementById("togglePassword");
const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
let mode = "signup";
let passwordResetPending = false;
let verificationPending = false;
let emailVerified = false;

function showMessage(message, isError = false) {
  notice.textContent = message;
  notice.style.color = isError ? "#ff9b9b" : "#b9a2ff";
}

function setMode(next) {
  mode = next;
  verificationPending = false;
  emailVerified = false;
  document.getElementById("otpLabel")?.remove();
  document.getElementById("resendOtpBtn")?.remove();
  const signup = mode === "signup";
  signupTab.classList.toggle("active", signup);
  loginTab.classList.toggle("active", !signup);
  heading.textContent = signup ? "Create your account" : "Welcome back";
  subheading.textContent = signup
    ? "Join Zunivo and discover something new."
    : "Log in to continue to Zunivo.";
  nameLabel.hidden = !signup;
  document.getElementById("name").required = signup;
  password.closest("label").hidden = false;
  password.required = true;
  password.autocomplete = signup ? "new-password" : "current-password";
  password.minLength = signup ? 8 : 1;
  forgotPasswordBtn.hidden = signup;
  submitBtn.innerHTML = signup ? 'Create account <span>→</span>' : 'Log in <span>→</span>';
  showMessage("Secure account access is connected to Zunivo.");
}

async function ensureProfile(displayName = "", suppliedToken = null) {
  // Neon Auth may finish OTP verification just before its session token is
  // available to the browser. Wait briefly instead of failing profile creation.
  let accessToken = suppliedToken;
  let lastTokenError = null;
  for (let attempt = 0; !accessToken && attempt < 12; attempt += 1) {
    try {
      // Neon Auth SDK versions expose the signed JWT through token() or
      // getJWTToken(); the Better Auth session also contains a session token.
      if (typeof authClient.getJWTToken === "function") {
        const jwtResult = await authClient.getJWTToken();
        accessToken = typeof jwtResult === "string"
          ? jwtResult
          : jwtResult?.data?.token || jwtResult?.token || null;
      }
      if (!accessToken && typeof authClient.token === "function") {
        const tokenResult = await authClient.token();
        if (tokenResult?.error) lastTokenError = tokenResult.error;
        accessToken = typeof tokenResult === "string"
          ? tokenResult
          : tokenResult?.data?.token || tokenResult?.token || null;
      }
      if (!accessToken) {
        const sessionResult = await authClient.getSession();
        const sessionData = sessionResult?.data;
        accessToken = sessionData?.session?.token || sessionData?.token || null;
      }
      if (accessToken) break;
    } catch (error) {
      lastTokenError = error;
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  if (!accessToken) {
    throw new Error(lastTokenError?.message || "Your email is verified, but your sign-in session is still starting. Please try saving your profile again.");
  }

  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({ displayName })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(result.error || "Your account profile could not be saved. Please try again.");
        error.status = response.status;
        throw error;
      }
      return result.profile;
    } catch (error) {
      lastError = error;
      if (error.status && error.status < 500) throw error;
      if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 700 * (attempt + 1)));
    }
  }
  throw lastError || new Error("Your account profile could not be saved. Please try again.");
}

function showVerificationStep() {
  verificationPending = true;
  nameLabel.hidden = true;
  document.getElementById("name").required = false;
  password.closest("label").hidden = true;
  password.required = false;
  const label = document.createElement("label");
  label.id = "otpLabel";
  label.textContent = "Email verification code";
  const input = document.createElement("input");
  input.id = "otp";
  input.name = "otp";
  input.inputMode = "numeric";
  input.autocomplete = "one-time-code";
  input.maxLength = 8;
  input.placeholder = "Enter the code sent to your email";
  input.required = true;
  label.append(input);
  submitBtn.before(label);
  heading.textContent = "Verify your email";
  subheading.textContent = "Enter the one-time code sent to your email address.";
  submitBtn.innerHTML = 'Verify email <span>→</span>';
  showMessage("A verification code has been requested. Check your inbox and spam folder.");
  input.focus();

  const resendButton = document.createElement("button");
  resendButton.type = "button";
  resendButton.id = "resendOtpBtn";
  resendButton.textContent = "Resend verification code";
  resendButton.style.cssText = "display:block;margin:12px auto 0;background:transparent;border:0;color:#b9a2ff;text-decoration:underline;cursor:pointer;font:inherit;";
  submitBtn.after(resendButton);
  resendButton.addEventListener("click", async () => {
    resendButton.disabled = true;
    resendButton.textContent = "Requesting a new code…";
    try {
      const result = await authClient.sendVerificationEmail({
        email: emailInput.value.trim(),
        callbackURL: window.location.origin + "/"
      });
      if (result?.error) throw new Error(result.error.message || "Could not resend the code.");
      showMessage("A new verification code was requested. Check Inbox and Spam.");
    } catch (error) {
      showMessage(error?.message || "Could not resend the code. Please wait and try again.", true);
    } finally {
      resendButton.disabled = false;
      resendButton.textContent = "Resend verification code";
    }
  });
}


signupTab.addEventListener("click", () => { passwordResetPending = false; setMode("signup"); });
loginTab.addEventListener("click", () => { passwordResetPending = false; setMode("login"); });

togglePasswordBtn.addEventListener("click", () => {
  const showing = password.type === "text";
  password.type = showing ? "password" : "text";
  togglePasswordBtn.textContent = showing ? "Show" : "Hide";
  togglePasswordBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  togglePasswordBtn.setAttribute("aria-pressed", String(!showing));
});

function showResetCodeStep() {
  passwordResetPending = true;
  mode = "reset";
  heading.textContent = "Reset your password";
  subheading.textContent = "Enter the code sent to your email and choose a new password.";
  nameLabel.hidden = true;
  document.getElementById("name").required = false;
  password.closest("label").hidden = false;
  password.required = true;
  password.minLength = 8;
  password.autocomplete = "new-password";
  password.placeholder = "Enter a new password (8+ characters)";
  forgotPasswordBtn.hidden = true;
  document.getElementById("otpLabel")?.remove();
  const label = document.createElement("label");
  label.id = "otpLabel";
  label.textContent = "1. Enter the password reset code from your email";
  const input = document.createElement("input");
  input.id = "otp";
  input.name = "resetCode";
  input.type = "text";
  input.inputMode = "numeric";
  input.autocomplete = "one-time-code";
  input.maxLength = 8;
  input.pattern = "[0-9]{6,8}";
  input.placeholder = "Paste your 6–8 digit code here";
  input.required = true;
  label.append(input);
  const passwordLabel = password.closest("label");
  passwordLabel.firstChild.textContent = "2. Choose your new password";
  password.placeholder = "Create a new password (at least 8 characters)";
  submitBtn.before(label);
  submitBtn.innerHTML = 'Save new password <span>→</span>';
  showMessage("Your reset email was sent. Paste its code above, enter a new password below, then tap Save new password.");
}

forgotPasswordBtn.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email || !emailInput.checkValidity()) {
    showMessage("Enter your valid email address first.", true);
    emailInput.focus();
    return;
  }
  forgotPasswordBtn.disabled = true;
  try {
    const result = await authClient.forgetPassword.emailOtp({ email });
    if (result?.error) throw new Error(result.error.message || "Could not send the reset code.");
    showResetCodeStep();
  } catch (error) {
    showMessage(error?.message || "Could not send the reset code. Please try again.", true);
  } finally {
    forgotPasswordBtn.disabled = false;
  }
});


form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  submitBtn.disabled = true;
  const originalText = submitBtn.textContent;
  submitBtn.textContent = verificationPending ? "Verifying…" : "Please wait…";

  try {
    const email = emailInput.value.trim();

    if (passwordResetPending) {
      const otp = document.getElementById("otp")?.value.trim();
      const newPassword = password.value;
      if (!otp) throw new Error("Enter the password reset code.");
      if (newPassword.length < 8) throw new Error("Your new password must be at least 8 characters.");
      // resetPassword validates the OTP and updates the password in one call.
      const reset = await authClient.emailOtp.resetPassword({ email, otp, password: newPassword });
      if (reset?.error) throw new Error(reset.error.message || "Your password could not be reset.");
      passwordResetPending = false;
      document.getElementById("otpLabel")?.remove();
      password.value = "";
      password.placeholder = "Enter your password";
      setMode("login");
      showMessage("Password updated successfully. Log in with your new password.");
      return;
    }

    if (verificationPending) {
      if (!emailVerified) {
        const otp = document.getElementById("otp").value.trim();
        const result = await authClient.emailOtp.verifyEmail({ email, otp });
        if (result.error) throw new Error(result.error.message || "Email verification failed.");
        emailVerified = true;
        const otpInput = document.getElementById("otp");
        if (otpInput) {
          otpInput.required = false;
          otpInput.disabled = true;
          otpInput.closest("label").hidden = true;
        }
      }
      showMessage("Email verified. Saving your Zunivo profile…");
      await ensureProfile(document.getElementById("name").value.trim());
      window.location.href = "index.html";
      return;
    }

    if (mode === "signup") {
      const result = await authClient.signUp.email({
        email,
        password: password.value,
        name: document.getElementById("name").value.trim()
      });
      if (result.error) throw new Error(result.error.message || "Could not create your account.");
      showVerificationStep();
      return;
    }

    const result = await authClient.signIn.email({
      email,
      password: password.value
    });
    if (result?.error) throw new Error(result.error.message || "Could not sign in.");

    showMessage("Sign-in successful. Opening Zunivo…");
    // A successful Better Auth sign-in establishes the browser session.
    // Do not block navigation on the separate JWT/profile API: that service
    // can be retried from the home page without trapping the user on this form.
    const sessionResult = await authClient.getSession();
    if (sessionResult?.error) throw new Error(sessionResult.error.message || "Your sign-in session could not be restored.");
    const sessionData = sessionResult?.data;
    const signedInUser = result?.data?.user || sessionData?.user || sessionData?.session?.user;
    if (!signedInUser) {
      throw new Error("Your password was accepted, but Zunivo could not confirm the sign-in session. Please try again.");
    }
    const sessionToken = sessionData?.session?.token || sessionData?.token || null;
    showMessage("Saving your account profile…");
    await ensureProfile(signedInUser.name || "", sessionToken);
    showMessage("Your account is saved. Opening Zunivo…");
    window.location.replace("/");
  } catch (error) {
    showMessage(error?.message || "Something went wrong. Please try again.", true);
  } finally {
    submitBtn.disabled = false;
    if (passwordResetPending) {
      submitBtn.innerHTML = 'Reset password <span>→</span>';
    } else if (verificationPending) {
      submitBtn.innerHTML = 'Verify email <span>→</span>';
    } else {
      submitBtn.innerHTML = mode === "signup" ? 'Create account <span>→</span>' : 'Log in <span>→</span>';
    }
  }
});

authClient.getSession()
  .then(({ data, error }) => {
    if (error) return;
    if (data?.user) {
      showMessage(`You are signed in as ${data.user.email}.`);
    }
  })
  .catch(() => showMessage("Enter your details to continue."));
