/* =========================================================
   INTRO LOADING SCREEN CONTROLLER
   0% -> 100% (~2.2s) -> Pause (~250ms) -> Pop -> Pull Down
   ========================================================= */

(function () {
  var data = window.PORTFOLIO_DATA || {};
  var cfg = data.introConfig || {};
  var STORAGE_KEY = data.introStorageKey || "tri_intro_seen_v1";
  var DURATION_MS = typeof cfg.durationMs === "number" ? cfg.durationMs : 2200;
  var PAUSE_MS = typeof cfg.pauseBeforePopMs === "number" ? cfg.pauseBeforePopMs : 250;
  var POP_MS = typeof cfg.popDurationMs === "number" ? cfg.popDurationMs : 320;
  var EXIT_MS = typeof cfg.exitDurationMs === "number" ? cfg.exitDurationMs : 650;

  var root = document.getElementById("intro-loader");
  if (!root) return;

  var counterEl = document.getElementById("intro-counter");
  var bootEl = document.getElementById("intro-boot");
  var bootTextEl = document.getElementById("intro-boot-text");
  var logEl = document.getElementById("intro-log-text");
  var coordsEl = document.getElementById("intro-coords");
  var cabFloorEl = document.getElementById("intro-cab-floor");
  var metaFloorEl = document.getElementById("intro-meta-floor");
  var winchStateEl = document.getElementById("intro-winch-state");
  var winchTextEl = document.getElementById("intro-winch-text");
  var winchHubEl = document.getElementById("intro-winch-hub");
  var beaconEl = document.getElementById("intro-beacon");
  var srEl = document.getElementById("intro-sr-status");
  var skipBtn = document.getElementById("intro-skip-btn");
  var floorEls = Array.prototype.slice.call(root.querySelectorAll("[data-floor-threshold]"));

  var rafId = null;
  var timerIds = [];
  var isRunning = false;
  var savedOverflow = null;

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function getStatusLog(percent, ready) {
    if (ready || percent >= 100) return "READY";
    if (percent < 30) return "INITIALIZING MODULES...";
    if (percent < 60) return "CALIBRATING HUD LAYER...";
    if (percent < 90) return "SYNCING PROJECTS...";
    return "ESTABLISHING UPLINK...";
  }

  function getCurrentFloor(percent) {
    if (percent >= 100) return "TOP";
    if (percent >= 75) return "F-01";
    if (percent >= 50) return "F-02";
    if (percent >= 25) return "F-03";
    return "F-04";
  }

  function markSeen() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch (e) {
      // Bỏ qua nếu trình duyệt chặn sessionStorage
    }
  }

function shouldSkip() {
    if (document.documentElement.hasAttribute("data-intro-skip")) return true;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return true;
    }
    try {
      var nav = window.performance && performance.getEntriesByType
        ? performance.getEntriesByType("navigation")[0]
        : null;
      if (nav && nav.type === "reload") return false;
      return window.sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function clearTimers() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    for (var i = 0; i < timerIds.length; i++) {
      window.clearTimeout(timerIds[i]);
    }
    timerIds = [];
  }

  function schedule(fn, ms) {
    var id = window.setTimeout(fn, ms);
    timerIds.push(id);
  }

  function lockScroll() {
    if (!savedOverflow) {
      savedOverflow = {
        html: document.documentElement.style.overflow,
        body: document.body.style.overflow
      };
    }
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
  }

  function restoreScroll() {
    if (!savedOverflow) return;
    document.documentElement.style.overflow = savedOverflow.html;
    document.body.style.overflow = savedOverflow.body;
    savedOverflow = null;
  }

  function updateFloors(percent, locked) {
    for (var i = 0; i < floorEls.length; i++) {
      var el = floorEls[i];
      var threshold = parseInt(el.getAttribute("data-floor-threshold") || "0", 10);
      var label = el.getAttribute("data-floor-label") || "";
      el.classList.toggle("is-reached", percent >= threshold);
      el.classList.toggle("is-top-locked", label === "TOP" && locked);
    }
  }

  function applyProgressUI(percent, locked) {
    var padded = String(percent).padStart(2, "0");
    var floor = getCurrentFloor(percent);

    if (counterEl) {
      counterEl.textContent = locked ? "ONLINE" : padded + "%";
      counterEl.classList.toggle("is-online", locked);
    }
    if (bootEl) bootEl.classList.toggle("is-online", locked);
    if (bootTextEl) bootTextEl.textContent = locked ? "[SYSTEM ONLINE]" : "[SYSTEM BOOT]";
    if (logEl) {
      logEl.textContent = getStatusLog(percent, locked || percent >= 100);
      logEl.classList.toggle("is-ready", locked || percent >= 100);
    }
    if (coordsEl) coordsEl.textContent = "HOIST_LINK // " + padded + "%";
    if (cabFloorEl) cabFloorEl.textContent = floor;
    if (metaFloorEl) metaFloorEl.textContent = "ELEVATOR // " + floor;
    if (winchStateEl) winchStateEl.classList.toggle("is-locked", locked);
    if (winchTextEl) winchTextEl.textContent = locked ? "LOCKED" : "HOIST";
    if (winchHubEl) winchHubEl.setAttribute("fill", locked ? "#ffd800" : "#f4f4f1");
    if (beaconEl) beaconEl.classList.toggle("is-locked", locked);
    if (srEl) {
      srEl.textContent = locked
        ? "Hệ thống sẵn sàng. Đang mở portfolio."
        : "Đang tải portfolio.";
    }
    updateFloors(percent, locked);
  }

  function finishImmediately() {
    clearTimers();
    isRunning = false;
    markSeen();
    document.documentElement.setAttribute("data-intro-skip", "1");
    root.classList.remove("is-popping", "is-exiting");
    root.classList.add("is-hidden");
    restoreScroll();
  }

  function startIntro(forceReplay) {
    clearTimers();

    if (forceReplay) {
      document.documentElement.removeAttribute("data-intro-skip");
    } else if (shouldSkip()) {
      root.classList.add("is-hidden");
      return;
    }

    isRunning = true;
    root.classList.remove("is-hidden", "is-popping", "is-exiting");
    root.style.setProperty("--intro-exit-ms", EXIT_MS + "ms");
    root.style.setProperty("--p", "0");
    // Buộc reflow để CSS transition reset sạch khi Replay
    void root.offsetWidth;

    lockScroll();
    applyProgressUI(0, false);

    var startTime = performance.now();
    var lastPercent = -1;

    function tick(now) {
      var elapsed = now - startTime;
      var raw = Math.min(elapsed / DURATION_MS, 1);
      var eased = easeInOutQuad(raw);

      root.style.setProperty("--p", eased.toFixed(4));

      var nextPercent = Math.floor(eased * 100);
      if (nextPercent !== lastPercent) {
        lastPercent = nextPercent;
        applyProgressUI(nextPercent, false);
      }

      if (raw < 1) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      rafId = null;
      applyProgressUI(100, false);
      markSeen();

      schedule(function () {
        root.classList.add("is-popping");
        applyProgressUI(100, true);

        schedule(function () {
          root.classList.remove("is-popping");
          root.classList.add("is-exiting");

          schedule(function () {
            isRunning = false;
            document.documentElement.setAttribute("data-intro-skip", "1");
            root.classList.add("is-hidden");
            restoreScroll();
          }, EXIT_MS + 40);
        }, POP_MS);
      }, PAUSE_MS);
    }

    rafId = window.requestAnimationFrame(tick);
  }

  if (skipBtn) {
    skipBtn.addEventListener("click", finishImmediately);
  }

  window.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isRunning) {
      finishImmediately();
    }
  });

  // Expose helper so the footer Replay button can rerun the intro anytime
  window.TriIntro = {
    replay: function () {
      try {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        // ignore
      }
      startIntro(true);
    }
  };

  startIntro(false);
})();
