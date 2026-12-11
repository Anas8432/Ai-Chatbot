// =====================================================
//  My AI - chat frontend (plain HTML + CSS + JS)
// =====================================================

// ----- Settings (change these to match your backend) -----
// Your Node.js route that talks to Gemini.
// Example: "http://localhost:5000/api/chat"
// If the frontend is served by the same Express server, use "/api/chat".
const API_URL = "/api/chat";

const STORAGE_KEY = "my-ai-chats";
const ACTIVE_KEY = "my-ai-active-chat";
const THEME_KEY = "my-ai-theme";

// ----- Page elements -----
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const chatListEl = document.getElementById("chatList");
const searchInput = document.getElementById("searchInput");
const newChatBtn = document.getElementById("newChatBtn");
const exportBtn = document.getElementById("exportBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const openSidebarBtn = document.getElementById("openSidebar");
const closeSidebarBtn = document.getElementById("closeSidebar");

const chatEl = document.getElementById("chat");
const messagesEl = document.getElementById("messages");
const welcomeEl = document.getElementById("welcome");
const chatTitleEl = document.getElementById("chatTitle");
const statusEl = document.getElementById("status");
const themeBtn = document.getElementById("themeBtn");

const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const toastEl = document.getElementById("toast");

// ----- State -----
let chats = [];
let activeId = null;
let isLoading = false;

// =====================================================
//  Storage
// =====================================================
function loadChats() {
  try {
    chats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    chats = [];
  }
  activeId = localStorage.getItem(ACTIVE_KEY);
}

function saveChats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
    localStorage.setItem(ACTIVE_KEY, activeId || "");
  } catch {
    showToast("Could not save chats (storage is full or blocked)");
  }
}

function getActiveChat() {
  return chats.find((chat) => chat.id === activeId);
}

// =====================================================
//  Chat management
// =====================================================
function createChat() {
  const chat = {
    id: "chat_" + Date.now(),
    title: "New chat",
    messages: [],
    createdAt: Date.now(),
  };
  chats.unshift(chat);
  activeId = chat.id;
  saveChats();
  return chat;
}

function openChat(id) {
  activeId = id;
  saveChats();
  renderAll();
  closeSidebar();
}

function deleteChat(id) {
  chats = chats.filter((chat) => chat.id !== id);
  if (activeId === id) {
    activeId = chats.length ? chats[0].id : null;
  }
  if (!activeId) createChat();
  saveChats();
  renderAll();
}

function deleteAllChats() {
  if (!confirm("Delete all chats? This cannot be undone.")) return;
  chats = [];
  activeId = null;
  createChat();
  renderAll();
  showToast("All chats deleted");
}

// =====================================================
//  Rendering
// =====================================================
function renderAll() {
  renderSidebar();
  renderMessages();
}

function renderSidebar() {
  const query = searchInput.value.trim().toLowerCase();
  const visible = chats.filter((chat) => chat.title.toLowerCase().includes(query));

  chatListEl.innerHTML = "";

  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "empty-list";
    empty.textContent = query ? "No chats found" : "No chats yet";
    chatListEl.appendChild(empty);
    return;
  }

  visible.forEach((chat) => {
    const item = document.createElement("div");
    item.className = "chat-item" + (chat.id === activeId ? " active" : "");
    item.setAttribute("role", "button");
    item.tabIndex = 0;

    const title = document.createElement("span");
    title.className = "chat-item-title";
    title.textContent = chat.title;

    const del = document.createElement("button");
    del.className = "chat-delete";
    del.textContent = "✕";
    del.setAttribute("aria-label", "Delete chat");
    del.addEventListener("click", (event) => {
      event.stopPropagation();
      deleteChat(chat.id);
    });

    item.addEventListener("click", () => openChat(chat.id));
    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter") openChat(chat.id);
    });

    item.append(title, del);
    chatListEl.appendChild(item);
  });
}

function renderMessages() {
  const chat = getActiveChat();
  messagesEl.innerHTML = "";
  chatTitleEl.textContent = chat ? chat.title : "New chat";

  if (!chat || chat.messages.length === 0) {
    welcomeEl.classList.remove("hidden");
    return;
  }

  welcomeEl.classList.add("hidden");
  chat.messages.forEach((message) => appendMessage(message));
  scrollToBottom();
}

function appendMessage(message, options = {}) {
  const isUser = message.role === "user";

  const wrapper = document.createElement("div");
  wrapper.className = "message " + (isUser ? "user" : "bot") + (options.error ? " error" : "");

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (isUser || options.error) {
    bubble.textContent = message.content;
  } else {
    bubble.innerHTML = formatMessage(message.content);
  }

  const meta = document.createElement("div");
  meta.className = "meta";

  if (message.time) {
    const time = document.createElement("span");
    time.textContent = new Date(message.time).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    meta.appendChild(time);
  }

  if (!isUser && !options.error) {
    const copy = document.createElement("button");
    copy.className = "copy-msg";
    copy.textContent = "Copy";
    copy.addEventListener("click", () => copyText(message.content));
    meta.appendChild(copy);
  }

  wrapper.append(bubble, meta);
  messagesEl.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function showTyping() {
  const wrapper = document.createElement("div");
  wrapper.className = "message bot";
  wrapper.innerHTML = '<div class="bubble"><div class="typing"><span></span><span></span><span></span></div></div>';
  messagesEl.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function scrollToBottom() {
  chatEl.scrollTop = chatEl.scrollHeight;
}

// =====================================================
//  Message formatting (code blocks, bold, lists, etc.)
// =====================================================
function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMessage(text) {
  const codeBlocks = [];

  // 1. Escape everything first so no HTML can sneak in
  // 2. Pull out ``` code blocks and replace them with placeholders
  let safe = escapeHtml(text).replace(/```(\w*)\n?([\s\S]*?)```/g, (match, lang, code) => {
    codeBlocks.push({ lang: lang || "code", code: code.replace(/\n$/, "") });
    return "@@BLOCK" + (codeBlocks.length - 1) + "@@";
  });

  // 3. Inline styles
  safe = safe
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");

  // 4. Go line by line and build paragraphs, lists and headings
  let html = "";
  let openList = null; // "ul" or "ol"

  const closeList = () => {
    if (openList) {
      html += "</" + openList + ">";
      openList = null;
    }
  };

  const startList = (type) => {
    if (openList !== type) {
      closeList();
      html += "<" + type + ">";
      openList = type;
    }
  };

  safe.split("\n").forEach((rawLine) => {
    const line = rawLine.trim();

    const blockMatch = line.match(/^@@BLOCK(\d+)@@$/);
    const bulletMatch = line.match(/^[-*]\s+(.*)/);
    const numberMatch = line.match(/^\d+[.)]\s+(.*)/);
    const headingMatch = line.match(/^#{1,4}\s+(.*)/);

    if (blockMatch) {
      closeList();
      const block = codeBlocks[Number(blockMatch[1])];
      html +=
        '<div class="code-block"><div class="code-head"><span>' +
        block.lang +
        '</span><button class="copy-code">Copy</button></div><pre><code>' +
        block.code +
        "</code></pre></div>";
    } else if (bulletMatch) {
      startList("ul");
      html += "<li>" + bulletMatch[1] + "</li>";
    } else if (numberMatch) {
      startList("ol");
      html += "<li>" + numberMatch[1] + "</li>";
    } else if (headingMatch) {
      closeList();
      html += "<h3>" + headingMatch[1] + "</h3>";
    } else if (line === "") {
      closeList();
    } else {
      closeList();
      html += "<p>" + line + "</p>";
    }
  });

  closeList();
  return html;
}

// =====================================================
//  Sending messages
// =====================================================
async function sendMessage(rawText) {
  const text = rawText.trim();
  if (!text || isLoading) return;

  const chat = getActiveChat();
  if (!chat) return;

  // Add the user's message
  chat.messages.push({ role: "user", content: text, time: Date.now() });
  if (chat.messages.length === 1) {
    chat.title = text.length > 40 ? text.slice(0, 40) + "..." : text;
  }
  saveChats();
  renderAll();

  inputEl.value = "";
  autoResize();
  setLoading(true);

  const typingEl = showTyping();

  // Everything before the latest message is the history
  const history = chat.messages.slice(0, -1).map((m) => ({ role: m.role, content: m.content }));

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || "Server error (" + response.status + ")");
    }

    const reply = data.reply ?? data.response ?? data.text ?? data.message ?? data.answer;

    if (!reply) {
      throw new Error("The server sent an empty reply");
    }

    chat.messages.push({ role: "assistant", content: String(reply), time: Date.now() });
    saveChats();
    setStatus(true);

    typingEl.remove();
    if (chat.id === activeId) renderMessages();
  } catch (error) {
    typingEl.remove();
    setStatus(false);
    if (chat.id === activeId) {
      appendMessage(
        {
          role: "assistant",
          content: "Could not get a reply. " + error.message + ". Check that your backend is running and API_URL is correct.",
        },
        { error: true }
      );
    }
  } finally {
    setLoading(false);
    inputEl.focus();
  }
}

function setLoading(state) {
  isLoading = state;
  sendBtn.disabled = state;
  sendBtn.textContent = state ? "..." : "Send";
}

function setStatus(online) {
  statusEl.classList.toggle("offline", !online);
  statusEl.lastChild.textContent = online ? " Online" : " Offline";
}

// =====================================================
//  Small helpers
// =====================================================
function autoResize() {
  inputEl.style.height = "auto";
  inputEl.style.height = Math.min(inputEl.scrollHeight, 160) + "px";
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied");
  } catch {
    showToast("Could not copy");
  }
}

let toastTimer;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
}

function exportChat() {
  const chat = getActiveChat();
  if (!chat || chat.messages.length === 0) {
    showToast("Nothing to export yet");
    return;
  }

  const lines = chat.messages.map((m) => (m.role === "user" ? "You" : "AI") + ":\n" + m.content);
  const blob = new Blob([lines.join("\n\n")], { type: "text/plain" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = chat.title.replace(/[^\w\s-]/g, "").trim() + ".txt";
  link.click();
  URL.revokeObjectURL(link.href);
}

function openSidebar() {
  sidebar.classList.add("open");
  overlay.classList.add("show");
}

function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "🌙" : "☀️";
  localStorage.setItem(THEME_KEY, theme);
}

// =====================================================
//  Events
// =====================================================
sendBtn.addEventListener("click", () => sendMessage(inputEl.value));

inputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendMessage(inputEl.value);
  }
});

inputEl.addEventListener("input", autoResize);

newChatBtn.addEventListener("click", () => {
  // Don't pile up empty chats
  const current = getActiveChat();
  if (!current || current.messages.length > 0) createChat();
  renderAll();
  closeSidebar();
  inputEl.focus();
});

searchInput.addEventListener("input", renderSidebar);
exportBtn.addEventListener("click", exportChat);
clearAllBtn.addEventListener("click", deleteAllChats);
openSidebarBtn.addEventListener("click", openSidebar);
closeSidebarBtn.addEventListener("click", closeSidebar);
overlay.addEventListener("click", closeSidebar);

themeBtn.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

// Suggestion chips on the welcome screen
welcomeEl.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (chip) sendMessage(chip.dataset.prompt);
});

// "Copy" buttons inside code blocks
messagesEl.addEventListener("click", (event) => {
  const button = event.target.closest(".copy-code");
  if (!button) return;
  const code = button.closest(".code-block").querySelector("code").textContent;
  copyText(code);
});

// =====================================================
//  Start
// =====================================================
function init() {
  applyTheme(localStorage.getItem(THEME_KEY) || "dark");
  document.getElementById("year").textContent = "© " + new Date().getFullYear() + " My AI";

  loadChats();
  if (!chats.length || !getActiveChat()) {
    if (chats.length) {
      activeId = chats[0].id;
    } else {
      createChat();
    }
  }
  renderAll();
  inputEl.focus();
}

init();
