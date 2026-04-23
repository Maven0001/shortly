document.addEventListener("DOMContentLoaded", () => {
  const urlInput = document.getElementById("urlInput");
  const shortenBtn = document.getElementById("shortenBtn");
  const errorMsg = document.getElementById("errorMsg");
  const errorText = document.getElementById("errorText");
  const resultArea = document.getElementById("resultArea");
  const shortUrl = document.getElementById("shortUrl");
  const copyBtn = document.getElementById("copyBtn");
  const historySection = document.getElementById("historySection");
  const historyList = document.getElementById("historyList");
  const clearBtn = document.getElementById("clearBtn");

  let history = JSON.parse(localStorage.getItem("shrink_history") || "[]");
  let currentShortUrl = "";

  // ─── Validation ────────────────────────────────────────────────────────────
  function isValidUrl(str) {
    try {
      const url = new URL(str);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }

  function showError(msg) {
    errorText.textContent = msg;
    errorMsg.classList.add("visible");
    urlInput.classList.add("error");
  }

  function clearError() {
    errorMsg.classList.remove("visible");
    urlInput.classList.remove("error");
  }

  async function shortenUrl(longUrl) {
    const apiUrl = `https://cleanuri.com/api/v1/shorten`;
    const formData = new FormData();
    formData.append("url", longUrl);
    const response = await fetch(apiUrl, { method: "POST", body: formData });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();

    if (data.errorcode) {
      throw new Error(data.description || "Could not shorten this URL.");
    }

    if (!data.shorturl) {
      throw new Error("Unexpected response from shortening service.");
    }

    return data.shorturl;
  }

  function showResult(url) {
    currentShortUrl = url;
    shortUrl.innerHTML = `<a href="${url}" target="_blank" rel="noopener">${url}</a>`;
    resultArea.classList.add("visible");
    copyBtn.textContent = "Copy";
    copyBtn.classList.remove("copied");
  }

  async function copyToClipboard(url, btn) {
    try {
      await navigator.clipboard.writeText(url);
      btn.textContent = "Copied!";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = "Copy";
        btn.classList.remove("copied");
      }, 2000);
    } catch {
      // Fallback for older browsers
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      btn.textContent = "Copied!";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = "Copy";
        btn.classList.remove("copied");
      }, 2000);
    }
  }

  function markCopied(btn) {
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "Copy";
      btn.classList.remove("copied");
    }, 2000);
  }

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveToHistory(original, shortened) {
    const history = getHistory();
    // Avoid duplicates
    const exists = history.some((item) => item.original === original);
    if (!exists) {
      history.unshift({ original, shortened }); // newest first
      if (history.length > 5) history.pop(); // keep last 5
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    }
    renderHistory();
  }

  function renderHistory() {
    if (!historyList) return;
    const history = getHistory();

    if (history.length === 0) {
      historyList.innerHTML = "";
      return;
    }

    historyList.innerHTML = history
      .map(
        (item) => `
      <div class="history-item d-flex justify-content-between align-items-center py-2 border-bottom">
        <span class="text-muted text-truncate" style="max-width: 50%;">${item.original}</span>
        <div class="d-flex align-items-center gap-2">
          <a href="${item.shortened}" target="_blank" rel="noopener"
             class="text-decoration-none" style="color: hsl(180,66%,49%);">
            ${item.shortened}
          </a>
          <button
            class="copy-btn"
            onclick="copyToClipboard('${item.shortened}', this)"
          >Copy</button>
        </div>
      </div>`,
      )
      .join("");
  }

  async function handleShorten() {
    const raw = urlInput.value.trim();
    clearError();

    // 1. Empty check
    if (!raw) {
      showError("Please add a link here.");
      urlInput.focus();
      return;
    }

    // 2. Auto-prefix protocol if missing
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

    // 3. Format validation
    if (!isValidUrl(withProtocol)) {
      showError("That doesn't look like a valid URL. Try including https://");
      urlInput.focus();
      return;
    }

    // 4. Call API
    try {
      shortenBtn.disabled = true;
      shortenBtn.textContent = "Shortening...";

      const short = await shortenUrl(withProtocol);
      showResult(short);
      saveToHistory(withProtocol, short);
      urlInput.value = "";
    } catch (err) {
      showError(err.message || "Something went wrong. Please try again.");
    } finally {
      shortenBtn.disabled = false;
      shortenBtn.textContent = "Shorten It!";
    }
  }

  // Button click
  shortenBtn.addEventListener("click", handleShorten);

  // Enter key — no page reload
  urlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleShorten();
    }
  });

  // Clear error on typing
  urlInput.addEventListener("input", () => {
    if (urlInput.classList.contains("error")) clearError();
  });

  // Copy button
  copyBtn.addEventListener("click", () => {
    if (currentShortUrl) copyToClipboard(currentShortUrl, copyBtn);
  });

  renderHistory();
  urlInput.focus();
});
