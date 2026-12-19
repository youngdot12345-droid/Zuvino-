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

function showMessage(message, isError = false) {
  notice.textContent = message;
  notice.style.color = isError ? "#ff9b9b" : "#b9a2ff";
}

function setMode(next) {
  mode = next;
  verificationPending = false;
  document.getElementById("otpLabel")?.remove();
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
      const otp = document.getElementById("otp").value.trim();
      const result = await authClient.emailOtp.verifyEmail({ email, otp });
      if (result.error) throw new Error(result.error.message || "Email verification failed.");
      showMessage("Email verified. Your Zunivo account is ready.");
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
    if (result.error) throw new Error(result.error.message || "Could not sign in.");
    showMessage("Signed in successfully. Opening Zunivo…");
    window.location.href = "index.html";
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
