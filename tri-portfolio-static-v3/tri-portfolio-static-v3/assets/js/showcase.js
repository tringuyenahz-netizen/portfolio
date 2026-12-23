/* =========================================================
   03 — PROJECT & PRODUCT SHOWCASE CONTROLLER
   Slot buttons, LAST/NEXT, keyboard arrows, mouse parallax
   ========================================================= */

(function () {
  var data = window.PORTFOLIO_DATA || {};
  var projects = Array.isArray(data.projects) ? data.projects : [];
  if (projects.length === 0) return;

  var section = document.getElementById("projects");
  var stage = document.getElementById("showcase-stage");
  var wrap = document.getElementById("showcase-visual-wrap");
  var visualCard = document.getElementById("showcase-visual");
  var infoCol = document.getElementById("showcase-info");
  var watermark = document.getElementById("showcase-watermark");
  var counter = document.getElementById("showcase-counter");
  var slotsEl = document.getElementById("showcase-slots");
  var prevBtn = document.getElementById("showcase-prev");
  var nextBtn = document.getElementById("showcase-next");

  var previewLabel = document.getElementById("prj-preview-label");
  var coverImg = document.getElementById("prj-cover");
  var codeEl = document.getElementById("prj-code");
  var tagEl = document.getElementById("prj-tag");
  var metricEl = document.getElementById("prj-metric");
  var yearEl = document.getElementById("prj-year");
  var badgeEl = document.getElementById("prj-badge");
  var titleEl = document.getElementById("prj-title");
  var catEl = document.getElementById("prj-category");
  var roleEl = document.getElementById("prj-role");
  var stackEl = document.getElementById("prj-stack");
  var quoteEl = document.getElementById("prj-quote");
  var descEl = document.getElementById("prj-desc");
  var ctaEl = document.getElementById("prj-cta");

  var currentIndex = 0;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function safeUrl(value) {
    if (!value) return null;
    var trimmed = String(value).trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : null;
  }

  function replaySwapAnimation(el) {
    if (!el) return;
    el.classList.remove("hud-swap");
    void el.offsetWidth;
    el.classList.add("hud-swap");
  }

  function buildSlots() {
    if (!slotsEl) return;
    slotsEl.innerHTML = "";
    projects.forEach(function (project, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.className = "hud-slot";
      btn.setAttribute("data-index", String(idx));

      var numSpan = document.createElement("span");
      numSpan.textContent = pad2(idx + 1);
      var codeSpan = document.createElement("span");
      codeSpan.textContent = project.code || "";

      btn.appendChild(numSpan);
      btn.appendChild(codeSpan);
      btn.addEventListener("click", function () {
        render(idx, true);
      });
      slotsEl.appendChild(btn);
    });
  }

  function render(index, animate) {
    var total = projects.length;
    currentIndex = ((index % total) + total) % total;
    var project = projects[currentIndex];
    var num = pad2(currentIndex + 1);

    if (watermark) watermark.textContent = num;
    if (counter) counter.textContent = num + " / " + pad2(total);
    if (previewLabel) previewLabel.textContent = "PREVIEW // PRJ-" + num;
    if (codeEl) codeEl.textContent = project.code || "";
    if (tagEl) {
      tagEl.textContent = project.tag || "";
      tagEl.style.display = project.tag ? "inline-block" : "none";
    }
    if (metricEl) metricEl.textContent = project.metric || "";
    if (yearEl) yearEl.textContent = project.year || "";
    if (badgeEl) badgeEl.textContent = "PRJ // " + num;
    if (titleEl) titleEl.textContent = project.title || "";
    if (catEl) catEl.textContent = project.category || "";
    if (roleEl) roleEl.textContent = project.role || "";
    if (stackEl) stackEl.textContent = project.stack || "";
    if (quoteEl) {
      quoteEl.textContent = project.quote ? "\u201C" + project.quote + "\u201D" : "";
      quoteEl.style.display = project.quote ? "block" : "none";
    }
    if (descEl) descEl.textContent = project.description || "";

    var cover = safeUrl(project.cover);
    if (coverImg) {
      if (cover) {
        coverImg.src = cover;
        coverImg.style.display = "block";
      } else {
        coverImg.removeAttribute("src");
        coverImg.style.display = "none";
      }
    }

    var link = safeUrl(project.link);
    if (ctaEl) {
      if (link) {
        ctaEl.setAttribute("href", link);
        ctaEl.setAttribute("target", "_blank");
        ctaEl.setAttribute("rel", "noopener noreferrer");
        ctaEl.onclick = null;
      } else {
        ctaEl.setAttribute("href", "#contact");
        ctaEl.removeAttribute("target");
        ctaEl.removeAttribute("rel");
        ctaEl.onclick = function (e) {
          e.preventDefault();
          var contactEl = document.getElementById("contact");
          if (contactEl) contactEl.scrollIntoView({ behavior: "smooth", block: "start" });
        };
      }
    }

    if (slotsEl) {
      var buttons = slotsEl.querySelectorAll(".hud-slot");
      buttons.forEach(function (btn, idx) {
        var active = idx === currentIndex;
        btn.setAttribute("aria-selected", active ? "true" : "false");
        btn.setAttribute("data-active", active ? "true" : "false");
      });
    }

    if (animate) {
      replaySwapAnimation(visualCard);
      replaySwapAnimation(infoCol);
    }
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", function () {
      render(currentIndex - 1, true);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", function () {
      render(currentIndex + 1, true);
    });
  }

  // Keyboard navigation when Projects section is active
  window.addEventListener("keydown", function (e) {
    if (!section || section.getAttribute("data-section-active") !== "true") return;
    var tag = e.target && e.target.tagName ? e.target.tagName : "";
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if (e.key === "ArrowRight") render(currentIndex + 1, true);
    if (e.key === "ArrowLeft") render(currentIndex - 1, true);
  });

  // Subtle mouse parallax on desktop
  if (stage && wrap) {
    stage.addEventListener("mousemove", function (e) {
      var rect = stage.getBoundingClientRect();
      var dx = (e.clientX - rect.left) / rect.width - 0.5;
      var dy = (e.clientY - rect.top) / rect.height - 0.5;
      wrap.style.setProperty("--px", (dx * 16).toFixed(1) + "px");
      wrap.style.setProperty("--py", (dy * 12).toFixed(1) + "px");
    });
    stage.addEventListener("mouseleave", function () {
      wrap.style.setProperty("--px", "0px");
      wrap.style.setProperty("--py", "0px");
    });
  }

  buildSlots();
  render(0, false);
})();
