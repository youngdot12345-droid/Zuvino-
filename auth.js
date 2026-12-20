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
let mode = "signup";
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
  submitBtn.innerHTML = signup ? 'Create account <span>→</span>' : 'Log in <span>→</span>';
  showMessage("Secure account access is connected to Zunivo.");
}

async function ensureProfile(displayName = "") {
  // Neon Auth may finish OTP verification just before its session token is
  // available to the browser. Wait briefly instead of failing profile creation.
  let accessToken = null;
  let lastTokenError = null;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    try {
      const tokenResult = await authClient.token();
      if (tokenResult?.error) lastTokenError = tokenResult.error;
      accessToken = tokenResult?.data?.token || null;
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

signupTab.addEventListener("click", () => setMode("signup"));
loginTab.addEventListener("click", () => setMode("login"));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  submitBtn.disabled = true;
  const originalText = submitBtn.textContent;
  submitBtn.textContent = verificationPending ? "Verifying…" : "Please wait…";

  try {
    const email = emailInput.value.trim();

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

    showMessage("Sign-in successful. Restoring your Zunivo session…");
    // Confirm Neon Auth has persisted the session before leaving the login page.
    let signedInUser = result?.data?.user || null;
    for (let attempt = 0; attempt < 10 && !signedInUser; attempt += 1) {
      const sessionResult = await authClient.getSession();
      if (sessionResult?.error) throw new Error(sessionResult.error.message || "Your session could not be restored.");
      signedInUser = sessionResult?.data?.user || null;
      if (!signedInUser) await new Promise(resolve => setTimeout(resolve, 400));
    }
    if (!signedInUser) {
      throw new Error("Your password was accepted, but your sign-in session was not saved. Please try again.");
    }

    showMessage("Loading your Zunivo profile…");
    await ensureProfile(signedInUser.name || "");
    showMessage("Welcome back. Opening Zunivo…");
    window.location.replace("/");
  } catch (error) {
    showMessage(error?.message || "Something went wrong. Please try again.", true);
  } finally {
    submitBtn.disabled = false;
    if (verificationPending) {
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
