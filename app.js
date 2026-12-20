const toast = document.getElementById("toast");
let toastTimer;
function notify(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function openPanel(title, body) {
  document.getElementById("zunivo-panel")?.remove();
  const overlay = document.createElement("div");
  overlay.id = "zunivo-panel";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", title);
  overlay.style.cssText = "position:fixed;inset:0;z-index:20;background:#050711d9;display:grid;place-items:center;padding:18px;";
  const panel = document.createElement("section");
  panel.style.cssText = "width:min(100%,460px);max-height:85vh;overflow:auto;background:#151a29;color:#f7f8fc;border:1px solid #343149;border-radius:18px;padding:22px;box-shadow:0 20px 70px #0009;";
  const heading = document.createElement("h2");
  heading.textContent = title;
  heading.style.cssText = "margin:0 0 16px;font-size:21px;";
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close";
  close.style.cssText = "float:right;border:1px solid #514078;background:#211a35;color:#e8dcff;border-radius:9px;padding:8px 12px;cursor:pointer;";
  close.addEventListener("click", () => overlay.remove());
  panel.append(close, heading);
  if (typeof body === "string") {
    const message = document.createElement("p");
    message.textContent = body;
    message.style.cssText = "color:#c6cada;line-height:1.6;font-size:13px;";
    panel.append(message);
  } else if (body) panel.append(body);
  overlay.append(panel);
  overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });
  document.body.append(overlay);
  close.focus();
  return { overlay, panel };
}

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    const feedName = button.dataset.feed || "For You";
    document.querySelector(".feed-heading h1").textContent = feedName === "For You" ? "Discover" : feedName;
    notify(feedName + " feed selected");
  });
});

let liked = localStorage.getItem("zunivo-liked") === "true";
const likeBtn = document.getElementById("likeBtn");
function renderLike() {
  likeBtn.classList.toggle("liked", liked);
  likeBtn.querySelector("span").textContent = liked ? "♥" : "♡";
  likeBtn.querySelector("b").textContent = liked ? "2.5k" : "2.4k";
}
renderLike();
likeBtn.addEventListener("click", () => {
  liked = !liked;
  localStorage.setItem("zunivo-liked", String(liked));
  renderLike();
  notify(liked ? "You liked this post" : "Like removed");
});

let following = localStorage.getItem("zunivo-following") === "true";
const followBtn = document.getElementById("followBtn");
function renderFollow() {
  followBtn.textContent = following ? "✓ Following" : "＋ Follow";
}
renderFollow();
followBtn.addEventListener("click", () => {
  following = !following;
  localStorage.setItem("zunivo-following", String(following));
  renderFollow();
  notify(following ? "Following @zunivo_daily" : "Unfollowed @zunivo_daily");
});

const comments = JSON.parse(localStorage.getItem("zunivo-comments") || "[]");
document.getElementById("commentBtn").addEventListener("click", () => {
  const list = document.createElement("div");
  list.style.cssText = "display:grid;gap:10px;margin-bottom:16px;";
  const renderComments = () => {
    list.replaceChildren();
    if (!comments.length) {
      const empty = document.createElement("p");
      empty.textContent = "No comments yet. Start the conversation.";
      empty.style.color = "#aeb4c5";
      list.append(empty);
    }
    comments.forEach(comment => {
      const item = document.createElement("p");
      item.textContent = comment;
      item.style.cssText = "margin:0;padding:10px;background:#0c101a;border-radius:9px;font-size:13px;";
      list.append(item);
    });
  };
  const { panel } = openPanel("Comments", list);
  renderComments();
  const form = document.createElement("form");
  form.style.cssText = "display:flex;gap:8px;";
  const input = document.createElement("input");
  input.placeholder = "Write a comment";
  input.maxLength = 300;
  input.required = true;
  input.style.cssText = "flex:1;min-width:0;padding:11px;border-radius:9px;border:1px solid #303649;background:#0c101a;color:white;";
  const send = document.createElement("button");
  send.textContent = "Post";
  send.type = "submit";
  send.style.cssText = "padding:10px 14px;border:0;border-radius:9px;background:#a78bfa;color:#1b1430;font-weight:800;";
  form.append(input, send);
  panel.append(form);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    comments.push(value);
    localStorage.setItem("zunivo-comments", JSON.stringify(comments));
    renderComments();
    input.value = "";
  });
});

document.getElementById("shareBtn").addEventListener("click", async () => {
  try {
    if (navigator.share) {
      await navigator.share({ title: "Zunivo", text: "Watch. Connect. Discover.", url: location.href });
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(location.href);
      notify("Page link copied");
    } else {
      openPanel("Share Zunivo", location.href);
    }
  } catch (error) {
    if (error.name !== "AbortError") notify("Sharing is not available right now");
  }
});

let saved = localStorage.getItem("zunivo-saved") === "true";
const saveBtn = document.getElementById("saveBtn");
function renderSaved() {
  saveBtn.querySelector("span").textContent = saved ? "★" : "☆";
  saveBtn.querySelector("b").textContent = saved ? "Saved" : "Save";
}
renderSaved();
saveBtn.addEventListener("click", () => {
  saved = !saved;
  localStorage.setItem("zunivo-saved", String(saved));
  renderSaved();
  notify(saved ? "Saved to your collection" : "Removed from saved items");
});

function openCreateComposer() {
  const form = document.createElement("form");
  const label = document.createElement("label");
  label.textContent = "What's on your mind?";
  label.style.cssText = "display:block;color:#c6cada;font-size:12px;";
  const input = document.createElement("textarea");
  input.required = true;
  input.maxLength = 1000;
  input.rows = 5;
  input.placeholder = "Share an update with the community…";
  input.style.cssText = "display:block;width:100%;margin-top:8px;padding:12px;border:1px solid #303649;border-radius:10px;background:#0c101a;color:white;font:inherit;resize:vertical;";
  const publish = document.createElement("button");
  publish.type = "submit";
  publish.textContent = "Publish post";
  publish.style.cssText = "margin-top:12px;padding:11px 16px;border:0;border-radius:9px;background:#a78bfa;color:#1b1430;font-weight:800;";
  label.append(input);
  form.append(label, publish);
  const { overlay, panel } = openPanel("Create a post", form);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    const post = document.createElement("article");
    post.style.cssText = "margin-top:16px;padding:16px;border:1px solid #514078;border-radius:14px;background:#17172a;";
    const author = document.createElement("strong");
    author.textContent = "Your new post";
    const text = document.createElement("p");
    text.textContent = value;
    text.style.cssText = "white-space:pre-wrap;line-height:1.5;color:#d9dbea;";
    post.append(author, text);
    document.querySelector(".feed-column").prepend(post);
    const posts = JSON.parse(localStorage.getItem("zunivo-local-posts") || "[]");
    posts.unshift(value);
    localStorage.setItem("zunivo-local-posts", JSON.stringify(posts.slice(0, 20)));
    overlay.remove();
    notify("Your post was added on this device");
  });
}

document.getElementById("createBtn").addEventListener("click", openCreateComposer);
document.getElementById("profileBtn").addEventListener("click", () => { location.href = "auth.html"; });
document.querySelector(".avatar")?.addEventListener("click", () => { location.href = "auth.html"; });

document.querySelector(".icon-button")?.addEventListener("click", () => {
  const form = document.createElement("form");
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = "Search creators or topics";
  input.style.cssText = "width:100%;padding:12px;border-radius:10px;border:1px solid #303649;background:#0c101a;color:white;";
  const result = document.createElement("p");
  result.style.cssText = "font-size:12px;color:#aeb4c5;";
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.textContent = "Search";
  submit.style.cssText = "margin-top:10px;padding:10px 14px;border:0;border-radius:9px;background:#a78bfa;color:#1b1430;font-weight:800;";
  form.append(input, submit, result);
  const { overlay } = openPanel("Search Zunivo", form);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const query = input.value.trim();
    result.textContent = query ? (("@zunivo_daily".includes(query.toLowerCase()) || "daily moments creative corner good vibes".includes(query.toLowerCase())) ? "Matching featured content: @zunivo_daily" : "No matching creators or topics in this demo feed.") : "Enter a creator or topic to search.";
  });
  input.focus();
});

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    const page = button.dataset.page;
    if (page === "Home") {
      document.querySelector(".feed-heading h1").textContent = "Discover";
      return;
    }
    if (page === "Create") {
      openCreateComposer();
      return;
    }
    if (page === "Profile") {
      location.href = "auth.html";
      return;
    }
    if (page === "Explore") {
      document.querySelector(".icon-button")?.click();
      return;
    }
    if (page === "Inbox") {
      openPanel("Inbox", "Your inbox will show messages when messaging and account services are connected.");
    }
  });
});

// Restore locally-created text posts on this device.
const savedPosts = JSON.parse(localStorage.getItem("zunivo-local-posts") || "[]");
savedPosts.slice().reverse().forEach(value => {
  const post = document.createElement("article");
  post.style.cssText = "margin-top:16px;padding:16px;border:1px solid #514078;border-radius:14px;background:#17172a;";
  const author = document.createElement("strong");
  author.textContent = "Your post";
  const text = document.createElement("p");
  text.textContent = value;
  text.style.cssText = "white-space:pre-wrap;line-height:1.5;color:#d9dbea;";
  post.append(author, text);
  document.querySelector(".feed-column").prepend(post);
});
