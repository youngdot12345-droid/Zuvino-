const signupTab=document.getElementById("signupTab");
const loginTab=document.getElementById("loginTab");
const heading=document.getElementById("heading");
const subheading=document.getElementById("subheading");
const nameLabel=document.getElementById("nameLabel");
const usernameLabel=document.getElementById("usernameLabel");
const password=document.getElementById("password");
const submitBtn=document.getElementById("submitBtn");
const notice=document.getElementById("notice");
let mode="signup";
function setMode(next){
  mode=next;
  const signup=mode==="signup";
  signupTab.classList.toggle("active",signup);
  loginTab.classList.toggle("active",!signup);
  heading.textContent=signup?"Create your account":"Welcome back";
  subheading.textContent=signup?"Join Zunivo and discover something new.":"Log in to continue to Zunivo.";
  nameLabel.hidden=!signup;
  usernameLabel.hidden=!signup;
  document.getElementById("name").required=signup;
  document.getElementById("username").required=signup;
  password.autocomplete=signup?"new-password":"current-password";
  submitBtn.innerHTML=signup?'Create account <span>→</span>':'Log in <span>→</span>';
  notice.textContent="Demo screen only — account access is not connected yet.";
}
signupTab.addEventListener("click",()=>setMode("signup"));
loginTab.addEventListener("click",()=>setMode("login"));
document.getElementById("authForm").addEventListener("submit",event=>{
  event.preventDefault();
  if(!event.currentTarget.reportValidity())return;
  notice.textContent="The form looks valid. A secure authentication backend and email verification still need to be connected.";
});