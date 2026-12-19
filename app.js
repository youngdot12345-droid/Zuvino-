const toast = document.getElementById("toast");
let toastTimer;
function notify(message){toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2200)}
document.querySelectorAll(".tab").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(item=>item.classList.remove("active"));button.classList.add("active");notify(button.dataset.feed+" feed selected")}));
const likeBtn=document.getElementById("likeBtn");let liked=false;likeBtn.addEventListener("click",()=>{liked=!liked;likeBtn.classList.toggle("liked",liked);likeBtn.querySelector("span").textContent=liked?"♥":"♡";document.getElementById("likeCount").textContent=liked?"2.5k":"2.4k"});
let following=false;document.getElementById("followBtn").addEventListener("click",event=>{following=!following;event.currentTarget.textContent=following?"✓ Following":"＋ Follow";notify(following?"You are following @zunivo_daily":"Unfollowed @zunivo_daily")});
document.getElementById("commentBtn").addEventListener("click",()=>notify("Comments will be available when accounts are connected."));
document.getElementById("shareBtn").addEventListener("click",async()=>{try{if(navigator.share)await navigator.share({title:"Zunivo",text:"Watch. Connect. Discover.",url:location.href});else{await navigator.clipboard.writeText(location.href);notify("Page link copied")}}catch(error){if(error.name!=="AbortError")notify("Sharing is not available right now")}});
let saved=false;document.getElementById("saveBtn").addEventListener("click",event=>{saved=!saved;event.currentTarget.querySelector("span").textContent=saved?"★":"☆";notify(saved?"Saved to your collection":"Removed from saved items")});
document.getElementById("createBtn").addEventListener("click",()=>notify("Creator tools are coming in a future build."));
document.getElementById("profileBtn").addEventListener("click",()=>notify("Profile setup is coming in a future build."));
document.querySelectorAll(".nav-item").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll(".nav-item").forEach(item=>item.classList.remove("selected"));button.classList.add("selected");if(button.dataset.page!=="Home")notify(button.dataset.page+" section is coming soon.")}));
document.querySelector(".avatar")?.addEventListener("click",()=>{location.href="auth.html"});
document.getElementById("profileBtn")?.addEventListener("click",()=>{location.href="auth.html"});
