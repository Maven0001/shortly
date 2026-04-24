document.addEventListener("DOMContentLoaded", () => {
  // ── Element refs ────────────────────────────────────────────────────────────
  const urlInput = document.getElementById("urlInput");
  const shortenBtn = document.getElementById("shortenBtn");
  const errorMsg = document.getElementById("errorMsg");
  const historyList = document.getElementById("historyList");
  const navToggle = document.getElementById("navToggle");
  const mobileNav = document.getElementById("mobileNav");

  // ── Constants ────────────────────────────────────────────────────────────────
  const HISTORY_KEY = "shrink_history";

  // ── Mobile nav toggle ────────────────────────────────────────────────────────
  navToggle?.addEventListener("click", () => {
    mobileNav.classList.toggle("open");
  });

  // ── Validation ───────────────────────────────────────────────────────────────
  function isValidUrl(str) {
    try {
      const url = new URL(str);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }

  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.add("visible");
    urlInput.classList.add("error");
  }

  function clearError() {
    errorMsg.classList.remove("visible");
    urlInput.classList.remove("error");
  }

  // ── API ──────────────────────────────────────────────────────────────────────
  async function shortenUrl(longUrl) {
    const formData = new FormData();
    formData.append("url", longUrl);

    const response = await fetch("https://cleanuri.com/api/v1/shorten", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) throw new Error(`Server error: ${response.status}`);

    const data = await response.json();
    if (data.errorcode)
      throw new Error(data.description || "Could not shorten this URL.");
    if (!data.shorturl)
      throw new Error("Unexpected response from shortening service.");

    return data.shorturl;
  }

  // ── Clipboard ────────────────────────────────────────────────────────────────
  // FIX: exposed on window so inline onclick handlers in history cards can call it
  window.copyToClipboard = async function (url, btn) {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback for older browsers / non-secure contexts
      const ta = Object.assign(document.createElement("textarea"), {
        value: url,
        style: "position:fixed;opacity:0",
      });
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "Copy";
      btn.classList.remove("copied");
    }, 2000);
  };

  // ── History helpers ──────────────────────────────────────────────────────────
  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveToHistory(original, shortened) {
    const history = getHistory();
    if (!history.some((item) => item.original === original)) {
      history.unshift({ original, shortened });
      if (history.length > 5) history.pop();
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
        <div class="result-card">
          <span class="result-original" title="${item.original}">${item.original}</span>
          <div class="result-divider"></div>
          <a class="result-short" href="${item.shortened}" target="_blank" rel="noopener">${item.shortened}</a>
          <button
            class="copy-btn"
            onclick="copyToClipboard('${item.shortened}', this)"
          >Copy</button>
        </div>`,
      )
      .join("");
  }

  // ── Main handler ─────────────────────────────────────────────────────────────
  async function handleShorten() {
    const raw = urlInput.value.trim();
    clearError();

    if (!raw) {
      showError("Please add a link here.");
      urlInput.focus();
      return;
    }

    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

    if (!isValidUrl(withProtocol)) {
      showError("That doesn't look like a valid URL. Try including https://");
      urlInput.focus();
      return;
    }

    try {
      shortenBtn.disabled = true;
      shortenBtn.textContent = "Shortening…";

      const short = await shortenUrl(withProtocol);
      saveToHistory(withProtocol, short);
      urlInput.value = "";
    } catch (err) {
      showError(err.message || "Something went wrong. Please try again.");
    } finally {
      shortenBtn.disabled = false;
      shortenBtn.textContent = "Shorten It!";
    }
  }

  // ── Event listeners ──────────────────────────────────────────────────────────
  shortenBtn.addEventListener("click", handleShorten);

  urlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleShorten();
    }
  });

  urlInput.addEventListener("input", () => {
    if (urlInput.classList.contains("error")) clearError();
  });

  // ── Init ─────────────────────────────────────────────────────────────────────
  renderHistory();
  urlInput.focus();
});
