/* =========================================================
   MAIN PAGE CONTROLLER
   Scroll spy, adaptive light/dark theme, Copy Email, Replay
   ========================================================= */

(function () {
  var data = window.PORTFOLIO_DATA || {};
  var ownerEmail = data.ownerEmail || "tringuyentheon@gmail.com";

  var snapRoot = document.getElementById("snap-root");
  var topbar = document.getElementById("topbar");
  var rail = document.getElementById("side-rail");
  var projectsSection = document.getElementById("projects");
  var navButtons = Array.prototype.slice.call(document.querySelectorAll("[data-goto]"));
  var sections = Array.prototype.slice.call(document.querySelectorAll("[data-section]"));
  var copyBtn = document.getElementById("copy-email-btn");
  var copyStatus = document.getElementById("copy-email-status");
  var replayBtn = document.getElementById("replay-intro-btn");

  var copyTimer = null;

  function setActiveSection(id) {
    var isDark = id === "projects";
    if (topbar) topbar.classList.toggle("hud-dark", isDark);
    if (rail) rail.classList.toggle("hud-dark", isDark);
    if (projectsSection) {
      projectsSection.setAttribute("data-section-active", isDark ? "true" : "false");
      if (isDark) projectsSection.classList.add("is-in");
    }

    navButtons.forEach(function (btn) {
      var target = btn.getAttribute("data-goto");
      if (!btn.classList.contains("hud-nav-item") && !btn.closest("#side-rail")) return;
      var active = target === id;
      btn.setAttribute("data-active", active ? "true" : "false");
      if (active) {
        btn.setAttribute("aria-current", "true");
      } else {
        btn.removeAttribute("aria-current");
      }
    });
  }

  navButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var targetId = btn.getAttribute("data-goto");
      var targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  if ("IntersectionObserver" in window && snapRoot && sections.length > 0) {
    var observer = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var entry = entries[i];
          if (!entry.isIntersecting) continue;
          var secId = entry.target.getAttribute("data-section");
          if (secId) setActiveSection(secId);
        }
      },
      {
        root: snapRoot,
        rootMargin: "-50% 0px -50% 0px",
        threshold: 0
      }
    );

    sections.forEach(function (sec) {
      observer.observe(sec);
    });
  }

  function showCopied() {
    if (!copyStatus) return;
    copyStatus.textContent = "COPIED // " + ownerEmail;
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(function () {
      copyStatus.textContent = "";
    }, 2200);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(ownerEmail)
          .then(showCopied)
          .catch(function () {
            if (fallbackCopy(ownerEmail)) {
              showCopied();
            } else {
              window.location.href = "mailto:" + ownerEmail;
            }
          });
        return;
      }

      if (fallbackCopy(ownerEmail)) {
        showCopied();
      } else {
        window.location.href = "mailto:" + ownerEmail;
      }
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", function () {
      if (window.TriIntro && typeof window.TriIntro.replay === "function") {
        window.TriIntro.replay();
      }
    });
  }

  setActiveSection("home");
})();
