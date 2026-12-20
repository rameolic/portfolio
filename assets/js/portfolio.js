(function () {
  "use strict";

  var PROFILE = (window.PORTFOLIO && window.PORTFOLIO.profile) || {};
  var RESUME_LOCAL = PROFILE.resumeLocal || "./assets/pdf/resume.pdf";
  var RESUME_FALLBACK = PROFILE.resumeFallback || "#";
  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function assetBase() {
    var inCaseStudy = /\/case-studies\//.test(window.location.pathname);
    return inCaseStudy ? "../assets/" : "./assets/";
  }

  function resolveResumePath(path) {
    if (!path || /^https?:/i.test(path)) return path;
    if (path.indexOf("./assets/") === 0) return assetBase() + path.replace("./assets/", "");
    return path;
  }

  function initTheme() {
    var root = document.documentElement;
    function label(btn) {
      var dark = root.getAttribute("data-theme") === "dark";
      btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    }
    function apply(next) {
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("rk-theme", next);
      } catch (e) {}
    }
    $all("[data-theme-toggle]").forEach(function (btn) {
      label(btn);
      btn.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        if (!document.startViewTransition || reduceMotion) {
          apply(next);
          label(btn);
          return;
        }
        var r = btn.getBoundingClientRect();
        var x = r.left + r.width / 2;
        var y = r.top + r.height / 2;
        var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        root.style.setProperty("--vt-x", x + "px");
        root.style.setProperty("--vt-y", y + "px");
        root.style.setProperty("--vt-r", radius + "px");
        root.classList.add("theme-switching");
        var t = document.startViewTransition(function () {
          apply(next);
          label(btn);
        });
        t.finished.finally(function () {
          root.classList.remove("theme-switching");
        });
      });
    });
  }

  function initNav() {
    var nav = $(".site-nav");
    if (nav && !nav.classList.contains("solid")) {
      var ticking = false;
      var update = function () {
        nav.classList.toggle("scrolled", window.scrollY > 8);
        ticking = false;
      };
      window.addEventListener(
        "scroll",
        function () {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
          }
        },
        { passive: true }
      );
      update();
    }

    var toggle = $("[data-menu-toggle]");
    var drawer = $("[data-nav-drawer]");
    if (toggle && drawer) {
      var setOpen = function (open) {
        drawer.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      };
      toggle.addEventListener("click", function () {
        setOpen(!drawer.classList.contains("open"));
      });
      $all("a", drawer).forEach(function (a) {
        a.addEventListener("click", function () {
          setOpen(false);
        });
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && drawer.classList.contains("open")) {
          setOpen(false);
          toggle.focus();
        }
      });
    }

    var links = $all(".nav-links a[href^='#'], [data-nav-drawer] a[href^='#']");
    var sections = links
      .map(function (a) {
        return $(a.getAttribute("href"));
      })
      .filter(Boolean);
    if (!sections.length || !("IntersectionObserver" in window)) return;
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = "#" + entry.target.id;
          links.forEach(function (link) {
            link.classList.toggle("active", link.getAttribute("href") === id);
          });
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0.01 }
    );
    sections.forEach(function (sec) {
      observer.observe(sec);
    });
  }

  function initExpandables() {
    $all("[data-expand]").forEach(function (btn) {
      var target = btn.closest("[data-expandable]");
      if (!target) return;
      btn.setAttribute("aria-expanded", target.classList.contains("open") ? "true" : "false");
      btn.addEventListener("click", function () {
        var open = target.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
  }

  function initResumeLinks() {
    var links = $all("[data-resume-link]");
    if (!links.length) return;
    links.forEach(function (a) {
      a.setAttribute("href", RESUME_FALLBACK);
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
    var local = resolveResumePath(RESUME_LOCAL);
    fetch(local, { method: "HEAD", cache: "no-store" })
      .then(function (res) {
        if (!res.ok) return;
        links.forEach(function (a) {
          a.setAttribute("href", local);
          a.setAttribute("download", "Ramkumar_Koppula_Resume.pdf");
          a.removeAttribute("target");
        });
      })
      .catch(function () {});
  }

  function initReveal() {
    $all("[data-stagger]").forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (child, i) {
        child.classList.add("reveal");
        child.style.setProperty("--i", Math.min(i, 8));
      });
    });
    var nodes = $all(".reveal");
    if (!nodes.length) return;
    var hasScrollTimeline =
      window.CSS &&
      typeof window.CSS.supports === "function" &&
      window.CSS.supports("animation-timeline: view()");
    if (reduceMotion || hasScrollTimeline || !("IntersectionObserver" in window)) {
      nodes.forEach(function (n) {
        n.classList.add("visible");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    nodes.forEach(function (n) {
      io.observe(n);
    });
  }

  function escapeAttr(s) {
    return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  function initGallery() {
    var root = $("[data-gallery-root]");
    if (!root || !window.PORTFOLIO || !window.PORTFOLIO.gallery) return;
    var base = assetBase() + "img/";
    root.innerHTML = window.PORTFOLIO.gallery
      .map(function (item) {
        var alt = escapeAttr(item.alt);
        var cap = escapeAttr(item.caption);
        return (
          '<div role="listitem"><button type="button" class="gallery-item" data-lightbox="' +
          base + item.src + '.png" data-caption="' + cap + '" data-alt="' + alt +
          '" aria-label="Enlarge: ' + cap + '"><figure><picture>' +
          '<source type="image/webp" srcset="' + base + item.src + '-480.webp 480w, ' + base + item.src +
          '.webp ' + (item.width || 1400) + 'w" sizes="(min-width: 720px) 340px, 100vw" />' +
          '<img loading="lazy" decoding="async" width="640" height="400" src="' + base + item.src +
          '.png" alt="' + alt + '" /></picture><figcaption>' + cap + "</figcaption></figure></button></div>"
        );
      })
      .join("");
  }

  function initLightbox() {
    var triggers = $all("[data-lightbox]");
    if (!triggers.length) return;

    var overlay = document.createElement("div");
    overlay.className = "lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Image preview");
    overlay.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="Close image preview">&times;</button>' +
      '<div><img alt="" /><p class="lightbox-caption"></p></div>';
    document.body.appendChild(overlay);

    var img = $("img", overlay);
    var caption = $(".lightbox-caption", overlay);
    var closeBtn = $(".lightbox-close", overlay);
    var lastTrigger = null;

    function close() {
      if (!overlay.classList.contains("open")) return;
      overlay.classList.remove("open");
      if (lastTrigger) lastTrigger.focus();
    }

    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });

    triggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        lastTrigger = btn;
        var webp = btn.getAttribute("data-lightbox").replace(/\.png$/, ".webp");
        img.src = webp;
        img.onerror = function () {
          img.onerror = null;
          img.src = btn.getAttribute("data-lightbox");
        };
        img.alt = btn.getAttribute("data-alt") || "";
        caption.textContent = btn.getAttribute("data-caption") || "";
        overlay.classList.add("open");
        closeBtn.focus();
      });
    });
  }

  function initContactForm() {
    var form = $("[data-contact-form]");
    if (!form || !window.fetch) return;
    var btn = $("[data-contact-submit]", form);
    var status = $("[data-contact-status]", form);
    var endpoint = form
      .getAttribute("action")
      .replace("formsubmit.co/", "formsubmit.co/ajax/");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (btn) btn.disabled = true;
      if (status) {
        status.className = "form-status";
        status.textContent = "Sending...";
      }
      var data = new FormData(form);
      var payload = {};
      data.forEach(function (val, key) {
        payload[key] = val;
      });
      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      })
        .then(function (res) {
          if (!res.ok) throw new Error("Request failed");
          return res.json();
        })
        .then(function () {
          form.reset();
          if (status) {
            status.className = "form-status is-success";
            status.textContent = "Message sent. Thanks for reaching out!";
          }
        })
        .catch(function () {
          if (status) {
            status.className = "form-status is-error";
            status.textContent =
              "Could not send right now. Please try again in a moment.";
          }
        })
        .finally(function () {
          if (btn) btn.disabled = false;
        });
    });
  }

  function initYear() {
    var y = $("[data-year]");
    if (y) y.textContent = new Date().getFullYear();
  }

  function init() {
    initTheme();
    initNav();
    initExpandables();
    initResumeLinks();
    initGallery();
    initReveal();
    initLightbox();
    initContactForm();
    initYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
