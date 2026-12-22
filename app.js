import { createAuthClient } from "@neon/auth";

const authClient = createAuthClient(import.meta.env.VITE_NEON_AUTH_URL);
async function getAccessToken() {
  const result = await authClient.token();
  if (result?.error) throw new Error(result.error.message || "Please sign in again.");
  const token = result?.data?.token;
  if (!token) throw new Error("Please sign in to use this feature.");
  return token;
}
async function socialRequest(method = "GET", payload) {
  if (!navigator.onLine) throw new Error("You are offline. Reconnect to use account and community features.");
  const headers = {};
  if (method === "POST") {
    headers["Content-Type"] = "application/json";
    headers.Authorization = `Bearer ${await getAccessToken()}`;
  } else {
    try { headers.Authorization = `Bearer ${await getAccessToken()}`; } catch {}
  }
  let response;
  try {
    response = await fetch("/api/social", {
      method, headers, ...(payload ? { body: JSON.stringify(payload) } : {}),
      signal: AbortSignal.timeout(12000)
    });
  } catch {
    throw new Error(navigator.onLine ? "Zunivo could not reach the server. Please try again." : "You are offline. Local game and saved device content remain available.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Could not connect to Zunivo. Please try again.");
  return result;
}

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

let following = false;
const followBtn = document.getElementById("followBtn");
const featuredCreator = "zunivo_daily";
function renderFollow() {
  followBtn.textContent = following ? "✓ Following" : "＋ Follow";
}
renderFollow();
async function loadFeaturedCreatorFollowState() {
  try {
    const result = await socialRequest("POST", { action: "profile_stats", username: featuredCreator });
    following = Boolean(result.profile.followed_by_me);
    renderFollow();
    const count = document.getElementById("followerCount");
    if (count) count.textContent = Number(result.profile.followers).toLocaleString();
  } catch (error) {
    // The sample creator may not have registered yet; don't invent a local follow.
    followBtn.title = error.message;
  }
}
followBtn.addEventListener("click", async () => {
  followBtn.disabled = true;
  try {
    const result = await socialRequest("POST", {
      action: "toggle_follow",
      username: featuredCreator,
      following: !following
    });
    following = result.following;
    renderFollow();
    const count = document.getElementById("followerCount");
    if (count) count.textContent = Number(result.followers).toLocaleString();
    notify(following ? "Following @" + featuredCreator : "Unfollowed @" + featuredCreator);
  } catch (error) {
    notify(error.message);
  } finally {
    followBtn.disabled = false;
  }
});
loadFeaturedCreatorFollowState();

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

function renderDatabasePost(post) {
  const article = document.createElement("article");
  article.className = "video-card zunivo-db-post";
  article.classList.add("feed-post-card");
  const top = document.createElement("div");
  top.className = "feed-post-header";
  const author = document.createElement("strong");
  author.textContent = post.display_name || ("@" + post.username);
  const date = document.createElement("small");
  date.textContent = new Date(post.created_at).toLocaleString();
  date.style.color = "#aeb4c5";
  top.append(author, date);
  const body = document.createElement("p");
  body.textContent = post.body;
  body.className = "feed-post-caption";
  const actions = document.createElement("div");
  actions.className = "feed-post-actions";
  const like = document.createElement("button");
  like.className = "feed-action like-action";
  let liked = Boolean(post.liked_by_me);
  let count = Number(post.like_count || 0);
  const drawLike = () => { like.textContent = (liked ? "♥ " : "♡ ") + count + " Likes"; };
  drawLike();
  like.addEventListener("click", async () => {
    like.disabled = true;
    try {
      const result = await socialRequest("POST", { action: "toggle_like", postId: post.id, liked: !liked });
      liked = result.liked;
      count = result.like_count;
      drawLike();
    } catch (error) { notify(error.message); }
    finally { like.disabled = false; }
  });
  const views = document.createElement("span");
  views.className = "feed-action view-action";
  views.textContent = "◉ " + Number(post.view_count || 0).toLocaleString() + " views";
  views.style.cssText = "font-size:11px;color:#aeb4c5;";
  const comments = document.createElement("button");
  comments.className = "feed-action comment-action";
  comments.textContent = "Comments (" + Number(post.comment_count || 0) + ")";
  comments.addEventListener("click", async () => {
    try {
      const result = await socialRequest("POST", { action: "list_comments", postId: post.id });
      const wrap = document.createElement("div");
      wrap.style.cssText = "display:grid;gap:10px;";
      const list = document.createElement("div");
      list.style.cssText = "display:grid;gap:9px;";
      const render = () => {
        list.replaceChildren();
        if (!result.comments.length) {
          const empty = document.createElement("p");
          empty.textContent = "No comments yet.";
          list.append(empty);
        }
        result.comments.forEach(item => {
          const line = document.createElement("p");
          line.textContent = (item.display_name || item.username) + ": " + item.body;
          line.style.cssText = "margin:0;padding:10px;background:#0c101a;border-radius:9px;";
          list.append(line);
        });
      };
      render();
      const form = document.createElement("form");
      form.style.cssText = "display:flex;gap:8px;";
      const input = document.createElement("input");
      input.required = true; input.maxLength = 1000; input.placeholder = "Write a comment";
      input.style.cssText = "flex:1;min-width:0;padding:11px;border-radius:9px;border:1px solid #303649;background:#0c101a;color:white;";
      const send = document.createElement("button");
      send.type = "submit"; send.textContent = "Post";
      form.append(input, send);
      wrap.append(list, form);
      const { panel } = openPanel("Comments", wrap);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        send.disabled = true;
        try {
          const added = await socialRequest("POST", { action: "add_comment", postId: post.id, body: input.value });
          result.comments.push(added.comment);
          render();
          input.value = "";
          comments.textContent = "Comments (" + result.comments.length + ")";
        } catch (error) { notify(error.message); }
        finally { send.disabled = false; }
      });
    } catch (error) { notify(error.message); }
  });
  const share = document.createElement("button");
  share.className = "feed-action share-action";
  share.textContent = "↗ Share";
  share.addEventListener("click", async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Zunivo post", text: post.body, url: location.href });
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(location.href); notify("Post link copied"); }
      else notify("Sharing is not available on this device.");
    } catch (error) { if (error.name !== "AbortError") notify("Sharing is not available right now."); }
  });
  const save = document.createElement("button");
  save.className = "feed-action save-action";
  const savedKey = "zunivo-saved-posts";
  let savedIds = [];
  try { savedIds = JSON.parse(localStorage.getItem(savedKey) || "[]"); } catch {}
  let isSaved = savedIds.includes(String(post.id));
  const drawSaved = () => { save.textContent = isSaved ? "★ Saved" : "☆ Save"; };
  drawSaved();
  save.addEventListener("click", () => {
    savedIds = savedIds.filter(id => id !== String(post.id));
    isSaved = !isSaved;
    if (isSaved) savedIds.push(String(post.id));
    localStorage.setItem(savedKey, JSON.stringify(savedIds));
    drawSaved();
    notify(isSaved ? "Post saved" : "Post removed from saved items");
  });
  actions.append(like, comments, views, share, save);
  article.append(top, body, actions);
  // A view is counted once per signed-in viewer and post in the database.
  socialRequest("POST", { action: "record_post_view", postId: post.id }).catch(() => {});
  return article;
}

async function loadDatabasePosts() {
  try {
    const result = await socialRequest("GET");
    const existing = document.getElementById("zunivo-db-posts");
    existing?.remove();
    const section = document.createElement("section");
    section.id = "zunivo-db-posts";
    section.setAttribute("aria-label", "Community posts");
    result.posts.slice().reverse().forEach(post => section.prepend(renderDatabasePost(post)));
    const heading = document.createElement("p");
    heading.className = "eyebrow";
    heading.textContent = "COMMUNITY POSTS";
    section.prepend(heading);
    document.querySelector(".feed-column")?.append(section);
  } catch (error) {
    notify("Community posts could not load. " + error.message);
  }
}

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
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    publish.disabled = true;
    publish.textContent = "Publishing…";
    try {
      const result = await socialRequest("POST", { action: "create_post", body: value });
      const section = document.getElementById("zunivo-db-posts");
      if (section) section.insertBefore(renderDatabasePost(result.post), section.children[1] || null);
      else loadDatabasePosts();
      overlay.remove();
      notify("Your post is now saved to your Zunivo account.");
    } catch (error) {
      notify(error.message);
      publish.disabled = false;
      publish.textContent = "Publish post";
    }
  });
}

document.getElementById("createBtn")?.addEventListener("click", openCreateComposer);
document.getElementById("mobileCreateBtn")?.addEventListener("click", openCreateComposer);
async function openOwnProfile() {
  const wrap = document.createElement("div");
  wrap.style.cssText = "display:grid;gap:16px;";
  const summary = document.createElement("div");
  summary.textContent = "Loading your profile…";
  summary.style.color = "#c6cada";
  const postsWrap = document.createElement("div");
  postsWrap.style.cssText = "display:grid;gap:12px;";
  wrap.append(summary, postsWrap);
  openPanel("Your profile", wrap);
  try {
    const session = await socialRequest("GET");
    if (!session.user?.username) throw new Error("Please sign in to view your profile.");
    const result = await socialRequest("POST", { action: "profile_stats", username: session.user.username });
    const p = result.profile;
    summary.replaceChildren();
    const name = document.createElement("h3");
    name.textContent = p.display_name || p.username;
    name.style.cssText = "margin:0 0 5px;font-size:20px;";
    const handle = document.createElement("p");
    handle.textContent = "@" + p.username;
    handle.style.cssText = "margin:0 0 14px;color:#aeb4c5;font-size:13px;";
    const stats = document.createElement("div");
    stats.style.cssText = "display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;text-align:center;";
    [[p.followers,"Followers"],[p.following,"Following"],[p.posts,"Posts"],[p.total_likes,"Likes"]].forEach(([value,label]) => {
      const cell = document.createElement("div");
      cell.style.cssText = "padding:12px 4px;background:#0c101a;border:1px solid #303649;border-radius:11px;";
      const number = document.createElement("strong");
      number.textContent = Number(value || 0).toLocaleString();
      number.style.cssText = "display:block;font-size:16px;";
      const caption = document.createElement("small");
      caption.textContent = label;
      caption.style.cssText = "display:block;margin-top:4px;color:#aeb4c5;font-size:10px;";
      cell.append(number,caption); stats.append(cell);
    });
    summary.append(name,handle,stats);
    const heading = document.createElement("h3");
    heading.textContent = "Your posts";
    heading.style.cssText = "margin:4px 0 0;font-size:16px;";
    postsWrap.append(heading);
    if (!result.posts?.length) {
      const empty = document.createElement("p");
      empty.textContent = "You haven't published a post yet.";
      empty.style.cssText = "color:#aeb4c5;font-size:13px;";
      postsWrap.append(empty);
    }
    (result.posts || []).forEach(post => {
      const card = document.createElement("article");
      card.style.cssText = "padding:13px;border:1px solid #303649;border-radius:12px;background:#0c101a;";
      const content = document.createElement("p");
      content.textContent = post.body;
      content.style.cssText = "white-space:pre-wrap;line-height:1.5;margin:0 0 12px;";
      const metrics = document.createElement("small");
      metrics.textContent = "♥ " + Number(post.like_count).toLocaleString() + " likes   ·   ◉ " + Number(post.view_count).toLocaleString() + " viewers   ·   ◌ " + Number(post.comment_count).toLocaleString() + " comments";
      metrics.style.cssText = "color:#c6cada;font-size:11px;";
      const commentBtn = document.createElement("button");
      commentBtn.type = "button";
      commentBtn.textContent = "View comments";
      commentBtn.style.cssText = "display:block;margin-top:10px;padding:8px 11px;border:1px solid #514078;border-radius:8px;background:#211a35;color:#e8dcff;";
      commentBtn.addEventListener("click", async () => {
        try {
          const comments = await socialRequest("POST", { action:"list_comments", postId:post.id });
          const lines = comments.comments.map(item => (item.display_name || item.username) + ": " + item.body);
          openPanel("Post comments", lines.length ? lines.join("\\n") : "No comments yet.");
        } catch(error) { notify(error.message); }
      });
      card.append(content,metrics,commentBtn);
      postsWrap.append(card);
    });
  } catch(error) {
    summary.textContent = error.message;
  }
}
document.getElementById("profileBtn").addEventListener("click", openOwnProfile);
const profileAvatar = document.querySelector(".avatar");
profileAvatar?.addEventListener("click", openOwnProfile);

function initialsFromName(value) {
  const parts = String(value || "").trim().split(/\\s+/).filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

async function updateProfileAvatar() {
  if (!profileAvatar) return;
  try {
    const session = await authClient.getSession();
    const user = session?.data?.user || session?.data?.session?.user;
    if (!user) {
      profileAvatar.textContent = "U";
      profileAvatar.setAttribute("aria-label", "Your profile");
      return;
    }
    let displayName = user.name || user.displayName || "";
    try {
      const profileSession = await socialRequest("GET");
      if (profileSession.user?.username) {
        const profile = await socialRequest("POST", {
          action: "profile_stats",
          username: profileSession.user.username
        });
        displayName = profile.profile?.display_name || displayName || profileSession.user.username;
      }
    } catch {
      // Use the authenticated account name if profile details are unavailable.
    }
    profileAvatar.textContent = initialsFromName(displayName || user.email?.split("@")[0] || "U");
    profileAvatar.setAttribute("aria-label", "Your profile");
    profileAvatar.title = displayName || "Your profile";
  } catch {
    profileAvatar.textContent = "U";
  }
}
updateProfileAvatar();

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
      document.querySelector(".feed-column")?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (page === "Wallet") {
      openPanel("Wallet", "Your Zunivo wallet area will appear here when wallet services are enabled.");
      return;
    }
    if (page === "Create") {
      openCreateComposer();
      return;
    }
    if (page === "Profile") {
      openOwnProfile();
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

// Load posts saved in the shared Zunivo database.
loadDatabasePosts();


// Show a real sign-out action when a valid session exists.
const accountAction = document.getElementById("accountAction");
async function refreshAccountAction() {
  if (!accountAction) return;
  try {
    const session = await authClient.getSession();
    const user = session?.data?.user || session?.data?.session?.user;
    if (!user) return;
    accountAction.textContent = "Log out";
    accountAction.href = "#logout";
    accountAction.onclick = async event => {
      event.preventDefault();
      accountAction.textContent = "Logging out…";
      accountAction.style.pointerEvents = "none";
      try {
        const result = await authClient.signOut();
        if (result?.error) throw new Error(result.error.message || "Sign out failed.");
        window.location.replace("auth.html");
      } catch (error) {
        notify(error?.message || "Could not log out. Please try again.");
        accountAction.textContent = "Log out";
        accountAction.style.pointerEvents = "";
      }
    };
  } catch (error) {
    console.warn("Could not check the current Zunivo session.", error);
  }
}
refreshAccountAction();

// Start native Android advertising only inside the packaged Android app.
// The module uses Google's test banner unit until the production build is explicitly configured.
import("./admob.js").then(({ startAdMob }) => startAdMob()).catch(error => {
  console.warn("Zunivo ads are not available in this environment.", error);
});


(function setupConnectionStatus() {
  const bar = document.createElement("div");
  bar.id = "zunivo-connection-status";
  bar.setAttribute("role", "status");
  bar.setAttribute("aria-live", "polite");
  bar.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:50;max-width:calc(100% - 24px);padding:9px 14px;border-radius:22px;background:#7a2630;color:#fff;font:700 12px system-ui;box-shadow:0 4px 18px #0006;display:none;text-align:center;pointer-events:none";
  bar.textContent = "You are offline — local features remain available";
  document.body.append(bar);
  function update() {
    const offline = !navigator.onLine;
    bar.style.display = offline ? "block" : "none";
    if (!offline) notify("Connection restored");
  }
  window.addEventListener("offline", update);
  window.addEventListener("online", update);
  update();
})();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(error => console.warn("Zunivo offline support could not be enabled.", error)));
}
