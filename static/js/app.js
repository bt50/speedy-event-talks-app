/**
 * BigQuery Release Notes – Frontend
 * Fetches release notes from the Flask API, renders cards,
 * and handles the "Tweet about it" flow.
 */

(function () {
  "use strict";

  /* ── DOM refs ── */
  const releasesEl   = document.getElementById("releases");
  const emptyStateEl = document.getElementById("empty-state");
  const refreshBtn   = document.getElementById("refresh-btn");
  const statusBar    = document.getElementById("status-bar");
  const statusMsg    = document.getElementById("status-msg");

  const tweetModal   = document.getElementById("tweet-modal");
  const tweetText    = document.getElementById("tweet-text");
  const charCount    = document.getElementById("char-count");
  const tweetSend    = document.getElementById("tweet-send");
  const tweetCancel  = document.getElementById("tweet-cancel");
  const modalClose   = document.getElementById("modal-close");

  /* ── State ── */
  let entries = [];

  /* ────────────────────────────────────────
     Fetch release notes
     ──────────────────────────────────────── */
  async function loadReleases() {
    refreshBtn.classList.add("loading");
    refreshBtn.disabled = true;
    hideStatus();

    try {
      const res  = await fetch("/api/releases");
      const data = await res.json();

      if (data.status !== "ok") throw new Error(data.message || "Unknown error");

      entries = data.entries;
      renderCards(entries);
      showStatus(`Loaded ${entries.length} release notes`, "success");
    } catch (err) {
      showStatus(`Failed to load: ${err.message}`, "error");
    } finally {
      refreshBtn.classList.remove("loading");
      refreshBtn.disabled = false;
    }
  }

  /* ────────────────────────────────────────
     Render cards
     ──────────────────────────────────────── */
  function renderCards(list) {
    if (!list.length) {
      releasesEl.innerHTML = "";
      emptyStateEl.classList.remove("hidden");
      emptyStateEl.querySelector("p").textContent = "No release notes found.";
      emptyStateEl.querySelector(".empty-loader").style.display = "none";
      return;
    }

    emptyStateEl.classList.add("hidden");
    releasesEl.innerHTML = list.map((entry, idx) => {
      const processed = processContent(entry.content);
      return `
        <article class="release-card" style="animation-delay:${idx * 40}ms" id="card-${idx}">
          <div class="card-header">
            <a class="card-date" href="${escapeAttr(entry.link)}" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
                   stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              ${escapeHtml(entry.title)}
            </a>
            <div class="card-actions">
              <button class="btn-tweet" data-index="${idx}" title="Share on X (Twitter)">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                Share
              </button>
            </div>
          </div>
          <div class="card-body">${processed}</div>
        </article>`;
    }).join("");
  }

  /* ────────────────────────────────────────
     Process HTML content – colourise H3 tags
     ──────────────────────────────────────── */
  function processContent(html) {
    // Add colour classes to h3 tags based on their text
    return html.replace(/<h3>(.*?)<\/h3>/gi, (_, text) => {
      const lower = text.trim().toLowerCase();
      let cls = "tag-default";
      if (lower.includes("feature") || lower.includes("announcement")) cls = "tag-feature";
      else if (lower.includes("fix") || lower.includes("fixed"))        cls = "tag-fix";
      else if (lower.includes("issue") || lower.includes("bug"))        cls = "tag-issue";
      else if (lower.includes("breaking") || lower.includes("deprecat")) cls = "tag-breaking";
      else if (lower.includes("change") || lower.includes("update"))    cls = "tag-default";
      return `<h3 class="${cls}">${text.trim()}</h3>`;
    });
  }

  /* ────────────────────────────────────────
     Tweet modal
     ──────────────────────────────────────── */
  function openTweetModal(index) {
    const entry = entries[index];
    if (!entry) return;

    // Build a concise tweet: strip HTML and truncate
    const plain = stripHtml(entry.content).replace(/\s+/g, " ").trim();
    const snippet = plain.length > 160 ? plain.slice(0, 157) + "…" : plain;
    const draft = `📢 BigQuery Update – ${entry.title}\n\n${snippet}\n\n${entry.link}\n\n#BigQuery #GoogleCloud`;

    tweetText.value = draft.slice(0, 280);
    updateCharCount();
    tweetModal.classList.remove("hidden");
    tweetText.focus();
  }

  function closeTweetModal() {
    tweetModal.classList.add("hidden");
  }

  function postTweet() {
    const text = encodeURIComponent(tweetText.value);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank", "noopener,width=600,height=420");
    closeTweetModal();
  }

  function updateCharCount() {
    const len = tweetText.value.length;
    charCount.textContent = len;
    charCount.style.color = len > 260 ? (len > 280 ? "var(--clr-red)" : "var(--clr-orange)") : "";
  }

  /* ────────────────────────────────────────
     Status helpers
     ──────────────────────────────────────── */
  function showStatus(msg, type) {
    statusMsg.textContent = msg;
    statusBar.className = "status-bar " + type;
    // Auto-hide after 5 s
    setTimeout(hideStatus, 5000);
  }

  function hideStatus() {
    statusBar.classList.add("hidden");
  }

  /* ────────────────────────────────────────
     Utils
     ──────────────────────────────────────── */
  function escapeHtml(s) {
    const el = document.createElement("span");
    el.textContent = s;
    return el.innerHTML;
  }

  function escapeAttr(s) {
    return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  }

  function stripHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  }

  /* ────────────────────────────────────────
     Event listeners
     ──────────────────────────────────────── */
  refreshBtn.addEventListener("click", loadReleases);

  releasesEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-tweet");
    if (btn) openTweetModal(Number(btn.dataset.index));
  });

  tweetCancel.addEventListener("click", closeTweetModal);
  modalClose.addEventListener("click", closeTweetModal);
  tweetSend.addEventListener("click", postTweet);
  tweetText.addEventListener("input", updateCharCount);

  // Close modal on Escape or overlay click
  tweetModal.addEventListener("click", (e) => {
    if (e.target === tweetModal) closeTweetModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !tweetModal.classList.contains("hidden")) closeTweetModal();
  });

  /* ── Boot ── */
  loadReleases();
})();
