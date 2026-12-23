/* ==========================================================================
   Глушков Проги — site.js
   Вся интерактивность сайта. Без внешних зависимостей.
   ========================================================================== */

(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;

  /* --- Утилиты ---------------------------------------------------------- */

  function $(sel, ctx) {
    return (ctx || doc).querySelector(sel);
  }

  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel));
  }

  function on(el, evt, fn, opts) {
    if (el) el.addEventListener(evt, fn, opts);
  }

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
      return value;
    } catch (e) {
      return null;
    }
  }

  /* --- Тема ------------------------------------------------------------- */

  var THEME_KEY = "gp-theme";

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f6f4ef" : "#0a0e13");
    $$("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
      var label = btn.getAttribute("data-label-" + theme);
      if (label) btn.setAttribute("title", label);
    });
  }

  function initTheme() {
    var saved = store(THEME_KEY);
    if (!saved) {
      saved = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark";
    }
    applyTheme(saved);

    $$("[data-theme-toggle]").forEach(function (btn) {
      on(btn, "click", function () {
        var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        applyTheme(next);
        store(THEME_KEY, next);
      });
    });
  }

  /* --- Мобильная навигация --------------------------------------------- */

  function initNav() {
    var toggle = $("[data-nav-toggle]");
    var nav = $("[data-nav]");
    if (!toggle || !nav) return;

    function close() {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }

    on(toggle, "click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    on(doc, "keydown", function (e) {
      if (e.key === "Escape") close();
    });

    on(doc, "click", function (e) {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      close();
    });

    $$("a", nav).forEach(function (a) {
      on(a, "click", close);
    });

    on(window, "resize", function () {
      if (window.innerWidth > 1000) close();
    });
  }

  /* --- Выпадающее меню (клавиатура) ------------------------------------ */

  function initDropdowns() {
    $$(".nav__item--has-menu").forEach(function (item) {
      var trigger = $(".nav__link", item);
      if (!trigger) return;

      on(trigger, "keydown", function (e) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          item.classList.add("is-open");
          var first = $(".nav__menu a", item);
          if (first) first.focus();
        }
      });

      on(item, "keydown", function (e) {
        if (e.key === "Escape") {
          item.classList.remove("is-open");
          trigger.focus();
        }
      });

      on(item, "focusout", function (e) {
        if (!item.contains(e.relatedTarget)) item.classList.remove("is-open");
      });
    });
  }

  /* --- Аккордеон -------------------------------------------------------- */

  function initAccordions() {
    $$("[data-accordion]").forEach(function (group) {
      var single = group.getAttribute("data-accordion") === "single";
      var triggers = $$(".accordion__trigger", group);

      triggers.forEach(function (trigger) {
        var panel = doc.getElementById(trigger.getAttribute("aria-controls"));
        if (!panel) return;

        on(trigger, "click", function () {
          var expanded = trigger.getAttribute("aria-expanded") === "true";

          if (single && !expanded) {
            triggers.forEach(function (other) {
              if (other === trigger) return;
              other.setAttribute("aria-expanded", "false");
              var otherPanel = doc.getElementById(other.getAttribute("aria-controls"));
              if (otherPanel) otherPanel.hidden = true;
            });
          }

          trigger.setAttribute("aria-expanded", expanded ? "false" : "true");
          panel.hidden = expanded;
        });
      });
    });
  }

  /* --- Вкладки ---------------------------------------------------------- */

  function initTabs() {
    $$("[data-tabs]").forEach(function (group) {
      var tabs = $$('[role="tab"]', group);
      var panels = $$('[role="tabpanel"]', group);
      if (!tabs.length) return;

      function select(index, focus) {
        tabs.forEach(function (tab, i) {
          var active = i === index;
          tab.setAttribute("aria-selected", active ? "true" : "false");
          tab.setAttribute("tabindex", active ? "0" : "-1");
          if (panels[i]) panels[i].hidden = !active;
        });
        if (focus && tabs[index]) tabs[index].focus();
      }

      tabs.forEach(function (tab, i) {
        on(tab, "click", function () {
          select(i, false);
        });

        on(tab, "keydown", function (e) {
          var next = null;
          if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
          else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
          else if (e.key === "Home") next = 0;
          else if (e.key === "End") next = tabs.length - 1;
          if (next === null) return;
          e.preventDefault();
          select(next, true);
        });
      });

      var initial = tabs.findIndex(function (t) {
        return t.getAttribute("aria-selected") === "true";
      });
      select(initial < 0 ? 0 : initial, false);
    });
  }

  /* --- Фильтр материалов ------------------------------------------------ */

  function initFilters() {
    $$("[data-filter-group]").forEach(function (group) {
      var targetSel = group.getAttribute("data-filter-target");
      var target = targetSel ? $(targetSel) : null;
      if (!target) return;

      var items = $$("[data-tags]", target);
      var buttons = $$("[data-filter]", group);
      var empty = $("[data-filter-empty]", target.parentNode) || $("[data-filter-empty]");

      function apply(value) {
        var shown = 0;
        items.forEach(function (item) {
          var tags = (item.getAttribute("data-tags") || "").split(/\s+/);
          var match = value === "*" || tags.indexOf(value) !== -1;
          item.hidden = !match;
          if (match) shown++;
        });
        if (empty) empty.hidden = shown !== 0;
      }

      buttons.forEach(function (btn) {
        on(btn, "click", function () {
          buttons.forEach(function (b) {
            b.setAttribute("aria-pressed", b === btn ? "true" : "false");
          });
          apply(btn.getAttribute("data-filter"));
        });
      });
    });
  }

  /* --- Кнопки копирования ---------------------------------------------- */

  function initCopy() {
    $$("[data-copy]").forEach(function (btn) {
      on(btn, "click", function () {
        var text = btn.getAttribute("data-copy");
        var done = btn.getAttribute("data-copy-done") || "Скопировано";
        var original = btn.textContent;

        function feedback() {
          btn.textContent = done;
          btn.classList.add("is-done");
          window.setTimeout(function () {
            btn.textContent = original;
            btn.classList.remove("is-done");
          }, 1800);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(feedback, function () {
            window.prompt("Скопируйте значение:", text);
          });
        } else {
          window.prompt("Скопируйте значение:", text);
        }
      });
    });
  }

  /* --- Кнопка «наверх» и прогресс чтения ------------------------------- */

  function initScrollUI() {
    var toTop = $("[data-to-top]");
    var progress = $("[data-progress]");
    var ticking = false;

    function update() {
      var y = window.pageYOffset || root.scrollTop;

      if (toTop) toTop.classList.toggle("is-visible", y > 600);

      if (progress) {
        var height = doc.documentElement.scrollHeight - window.innerHeight;
        var pct = height > 0 ? Math.min(100, (y / height) * 100) : 0;
        progress.style.width = pct + "%";
      }

      ticking = false;
    }

    on(window, "scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });

    on(toTop, "click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    update();
  }

  /* --- Появление блоков ------------------------------------------------- */

  function initReveal() {
    var items = $$(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );

    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* --- Оглавление статьи ------------------------------------------------ */

  function initToc() {
    var toc = $("[data-toc]");
    if (!toc) return;

    var links = $$("a[href^='#']", toc);
    if (!links.length) return;

    var targets = links
      .map(function (link) {
        var id = link.getAttribute("href").slice(1);
        var el = doc.getElementById(id);
        return el ? { link: link, el: el } : null;
      })
      .filter(Boolean);

    if (!targets.length || !("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var match = targets.filter(function (t) {
            return t.el === entry.target;
          })[0];
          if (!match) return;
          links.forEach(function (l) {
            l.classList.remove("is-active");
            l.removeAttribute("aria-current");
          });
          match.link.classList.add("is-active");
          match.link.setAttribute("aria-current", "true");
        });
      },
      { rootMargin: "-" + (72 + 24) + "px 0px -70% 0px", threshold: 0 }
    );

    targets.forEach(function (t) {
      observer.observe(t.el);
    });
  }

  /* --- Поиск по сайту --------------------------------------------------- */

  function initSearch() {
    var overlay = $("[data-search-overlay]");
    if (!overlay) return;

    var input = $("[data-search-input]", overlay);
    var results = $("[data-search-results]", overlay);
    var empty = $("[data-search-empty]", overlay);
    var index = window.GP_SEARCH_INDEX || [];
    var lang = root.getAttribute("lang") || "ru";
    var active = -1;
    var current = [];

    var strings = {
      ru: { nothing: "Ничего не найдено. Попробуйте другой запрос.", results: "Найдено: " },
      en: { nothing: "Nothing found. Try a different query.", results: "Results: " }
    };
    var t = strings[lang.indexOf("en") === 0 ? "en" : "ru"];

    function open() {
      overlay.classList.add("is-open");
      overlay.removeAttribute("aria-hidden");
      doc.body.style.overflow = "hidden";
      window.setTimeout(function () {
        input.focus();
        input.select();
      }, 30);
    }

    function close() {
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
      doc.body.style.overflow = "";
      active = -1;
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    function highlight(text, query) {
      var safe = escapeHtml(text);
      if (!query) return safe;
      var escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      try {
        return safe.replace(new RegExp("(" + escaped + ")", "gi"), "<mark>$1</mark>");
      } catch (e) {
        return safe;
      }
    }

    function score(item, terms) {
      var title = item.t.toLowerCase();
      var text = (item.d + " " + (item.k || "")).toLowerCase();
      var total = 0;
      for (var i = 0; i < terms.length; i++) {
        var term = terms[i];
        var inTitle = title.indexOf(term) !== -1;
        var inText = text.indexOf(term) !== -1;
        if (!inTitle && !inText) return 0;
        total += inTitle ? 6 : 0;
        total += inText ? 2 : 0;
        if (title.indexOf(term) === 0) total += 3;
      }
      return total;
    }

    function render(query) {
      var terms = query.toLowerCase().split(/\s+/).filter(function (s) {
        return s.length > 1;
      });

      results.innerHTML = "";
      active = -1;

      if (!terms.length) {
        current = [];
        empty.hidden = true;
        return;
      }

      current = index
        .map(function (item) {
          return { item: item, s: score(item, terms) };
        })
        .filter(function (r) {
          return r.s > 0;
        })
        .sort(function (a, b) {
          return b.s - a.s;
        })
        .slice(0, 12)
        .map(function (r) {
          return r.item;
        });

      if (!current.length) {
        empty.hidden = false;
        empty.textContent = t.nothing;
        return;
      }

      empty.hidden = true;

      current.forEach(function (item, i) {
        var li = doc.createElement("li");
        var a = doc.createElement("a");
        a.href = item.u;
        a.setAttribute("data-index", String(i));
        a.innerHTML =
          '<span class="search-result__title">' +
          highlight(item.t, terms[0]) +
          "</span>" +
          '<span class="search-result__path">' +
          escapeHtml(item.p) +
          "</span>" +
          '<span class="search-result__snippet">' +
          highlight(item.d, terms[0]) +
          "</span>";
        li.appendChild(a);
        results.appendChild(li);
      });
    }

    function move(delta) {
      var links = $$("a", results);
      if (!links.length) return;
      active = (active + delta + links.length) % links.length;
      links.forEach(function (l, i) {
        l.classList.toggle("is-active", i === active);
      });
      links[active].scrollIntoView({ block: "nearest" });
    }

    on(input, "input", function () {
      render(input.value.trim());
    });

    on(input, "keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        move(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        move(-1);
      } else if (e.key === "Enter") {
        var links = $$("a", results);
        if (active >= 0 && links[active]) {
          e.preventDefault();
          window.location.href = links[active].getAttribute("href");
        } else if (links.length === 1) {
          e.preventDefault();
          window.location.href = links[0].getAttribute("href");
        }
      } else if (e.key === "Escape") {
        close();
      }
    });

    $$("[data-search-open]").forEach(function (btn) {
      on(btn, "click", function (e) {
        e.preventDefault();
        open();
      });
    });

    $$("[data-search-close]", overlay).forEach(function (btn) {
      on(btn, "click", close);
    });

    on(overlay, "click", function (e) {
      if (e.target === overlay) close();
    });

    on(doc, "keydown", function (e) {
      var isOpen = overlay.classList.contains("is-open");

      if (e.key === "Escape" && isOpen) {
        close();
        return;
      }

      var tag = (e.target.tagName || "").toLowerCase();
      var typing = tag === "input" || tag === "textarea" || e.target.isContentEditable;

      if (!isOpen && !typing && (e.key === "/" || (e.key === "k" && (e.ctrlKey || e.metaKey)))) {
        e.preventDefault();
        open();
      }
    });
  }

  /* --- Год в подвале ---------------------------------------------------- */

  function initYear() {
    $$("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* --- Запуск ----------------------------------------------------------- */

  function boot() {
    initTheme();
    initNav();
    initDropdowns();
    initAccordions();
    initTabs();
    initFilters();
    initCopy();
    initScrollUI();
    initReveal();
    initToc();
    initSearch();
    initYear();
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
