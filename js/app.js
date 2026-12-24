(function () {
  var PROJECTS = [
    { id: "msu", featured: true, title: "MSU Institute" },
    { id: "flare", title: "Flare" },
    { id: "joom", title: "Joom" },
    { id: "bookmarq", title: "bookmarq" },
    { id: "guide", title: "FSWD guide" },
    { id: "about", title: "About" }
  ];

  var config = window.SITE_CONFIG || {};
  var dict = window.I18N || {};
  var wheelEl = document.getElementById("wheel");
  var detail = document.getElementById("detail");
  var detailCopy = document.getElementById("detail-copy");
  var detailCard = document.getElementById("detail-card");
  var closeBtn = document.getElementById("detail-close");
  var frontLabel = document.getElementById("front-label");
  var langButtons = document.querySelectorAll(".lang-btn");
  var wheel = null;
  var openId = null;
  var lastFocus = null;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.documentElement.classList.add("js");

  function lang() {
    var stored = localStorage.getItem("lang");
    return stored === "ko" ? "ko" : "en";
  }

  function t(key) {
    var strings = dict[lang()] || dict.en;
    return strings[key] || dict.en[key] || key;
  }

  function applyLang(next) {
    var strings = dict[next] || dict.en;
    document.documentElement.lang = next;
    document.title = strings.docTitle;
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      var key = node.getAttribute("data-i18n");
      if (strings[key]) node.textContent = strings[key];
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      var key = node.getAttribute("data-i18n-aria");
      if (strings[key]) node.setAttribute("aria-label", strings[key]);
    });
    var toggle = document.querySelector(".lang-toggle");
    if (toggle) toggle.setAttribute("aria-label", strings.langLabel);
    if (wheelEl) wheelEl.setAttribute("aria-label", strings.wheelLabel);
    langButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-lang") === next ? "true" : "false");
    });
    localStorage.setItem("lang", next);
    refreshCardNames();
    if (openId) fillDetail(openId);
    updateFrontLabel();
  }

  function projectTitle(id) {
    if (id === "guide") return t("guideTitle");
    if (id === "about") return t("aboutTitle");
    var found = PROJECTS.filter(function (item) { return item.id === id; })[0];
    return found ? found.title : id;
  }

  function refreshCardNames() {
    document.querySelectorAll(".wheel-card").forEach(function (card) {
      var id = card.getAttribute("data-project");
      card.setAttribute("aria-label", projectTitle(id));
      var template = document.getElementById("card-" + id);
      if (!template) return;
      card.innerHTML = "";
      card.appendChild(template.content.cloneNode(true));
      card.querySelectorAll("[data-i18n]").forEach(function (node) {
        var key = node.getAttribute("data-i18n");
        node.textContent = t(key);
      });
    });
  }

  function buildCards() {
    var copies = 2;
    for (var copy = 0; copy < copies; copy++) {
      PROJECTS.forEach(function (project, index) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "wheel-card";
        button.setAttribute("data-project", project.id);
        button.setAttribute("data-card-index", String(index));
        if (project.featured) button.setAttribute("data-featured", "true");
        if (copy > 0) {
          button.setAttribute("aria-hidden", "true");
          button.tabIndex = -1;
        }
        button.addEventListener("click", function (event) {
          if (wheel && wheel.suppressClick) {
            event.preventDefault();
            return;
          }
          openProject(project.id, button);
        });
        wheelEl.appendChild(button);
      });
    }
    refreshCardNames();
  }

  function metrics() {
    var mobile = window.innerWidth < 720;
    return {
      cardWidth: mobile ? 148 : 200,
      cardHeight: mobile ? 222 : 300,
      yOffset: mobile ? 8 : 18,
      radius: mobile ? 250 : 360,
      stretch: mobile ? 1.28 : 1.85,
      maxScale: mobile ? 1.08 : 1.28,
      minScale: mobile ? 0.7 : 0.72,
      gap: 30
    };
  }

  function startWheel() {
    var cards = Array.prototype.slice.call(wheelEl.querySelectorAll(".wheel-card"));
    var size = metrics();
    wheel = new window.CardWheel({
      container: wheelEl,
      cards: cards,
      cardWidth: size.cardWidth,
      cardHeight: size.cardHeight,
      yOffset: size.yOffset,
      gap: size.gap,
      radius: size.radius,
      stretch: size.stretch,
      maxScale: size.maxScale,
      minScale: size.minScale,
      reducedMotion: reduced,
      onOpen: openProject
    });
    wheel.bringToFront("msu");
    updateFrontLabel();
  }

  function updateFrontLabel() {
    if (!wheel || !frontLabel) return;
    var slot = wheel.frontCardIndex();
    var card = wheel.cards[slot];
    frontLabel.textContent = projectTitle(card.getAttribute("data-project"));
  }

  function fillDetail(id) {
    var template = document.getElementById("detail-" + id);
    var face = document.getElementById("card-" + id);
    if (!template || !face) return;
    detailCopy.innerHTML = "";
    detailCopy.appendChild(template.content.cloneNode(true));
    detailCard.innerHTML = "";
    detailCard.appendChild(face.content.cloneNode(true));
    detailCopy.querySelectorAll("[data-i18n]").forEach(function (node) {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    detailCard.querySelectorAll("[data-i18n]").forEach(function (node) {
      node.textContent = t(node.getAttribute("data-i18n"));
    });

    var source = document.getElementById("msu-source-link");
    if (source) {
      var link = config.MSU_SOURCE_LINK || {};
      if (link.enabled && link.url) {
        source.hidden = false;
        source.href = link.url;
      } else {
        source.hidden = true;
      }
    }

    var aboutLinks = document.getElementById("about-links");
    if (aboutLinks) {
      aboutLinks.innerHTML = "";
      addContact(aboutLinks, config.githubUrl, t("github"));
      addContact(aboutLinks, config.linkedinUrl, t("linkedin"));
      addContact(aboutLinks, config.resumeUrl, t("resume"));
      if (config.email) addContact(aboutLinks, "mailto:" + config.email, t("email"));
    }
  }

  function addContact(parent, href, label) {
    if (!href) return;
    var a = document.createElement("a");
    a.className = "btn" + (parent.children.length ? " btn-ghost" : "");
    a.href = href;
    a.textContent = label;
    if (href.indexOf("mailto:") !== 0) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    parent.appendChild(a);
  }

  function openProject(id, sourceEl) {
    if (!document.getElementById("detail-" + id)) return;
    lastFocus = sourceEl || document.activeElement;
    openId = id;
    if (wheel) {
      wheel.setPaused(true);
      wheel.bringToFront(id);
    }
    fillDetail(id);
    detail.hidden = false;
    document.body.classList.add("detail-open");
    document.body.style.overflow = "hidden";
    if (location.hash !== "#" + id) {
      history.pushState({ card: id }, "", "#" + id);
    }
    closeBtn.focus();
  }

  function closeProject(fromPop) {
    if (!openId) return;
    detail.hidden = true;
    document.body.classList.remove("detail-open");
    document.body.style.overflow = "";
    openId = null;
    if (wheel) {
      wheel.setPaused(false);
      wheel.measure();
      wheel.render();
    }
    if (!fromPop && location.hash) {
      if (history.state && history.state.card) history.back();
      else history.replaceState({}, "", location.pathname + location.search);
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    else if (wheelEl) wheelEl.focus();
  }

  function syncHash() {
    var id = (location.hash || "").replace("#", "");
    if (id && document.getElementById("detail-" + id)) openProject(id);
    else if (openId) closeProject(true);
  }

  closeBtn.addEventListener("click", function () {
    closeProject(false);
  });
  detail.addEventListener("click", function (event) {
    if (event.target.hasAttribute("data-close")) closeProject(false);
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && openId) {
      event.preventDefault();
      closeProject(false);
    }
    if (event.key === "Tab" && openId) {
      var focusable = detail.querySelectorAll("button, a");
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  langButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      applyLang(button.getAttribute("data-lang"));
    });
  });

  window.addEventListener("popstate", syncHash);
  window.addEventListener("resize", function () {
    if (!wheel) return;
    var size = metrics();
    wheel.cardWidth = size.cardWidth;
    wheel.cardHeight = size.cardHeight;
    wheel.yOffset = size.yOffset;
    wheel.radius = size.radius;
    wheel.stretch = size.stretch;
    wheel.maxScale = size.maxScale;
    wheel.minScale = size.minScale;
    wheel.measure();
    wheel.render();
  });

  if (!window.CardWheel) {
    document.documentElement.classList.add("no-wheel");
    document.documentElement.classList.remove("js");
    return;
  }

  buildCards();
  applyLang(lang());
  startWheel();
  syncHash();

  window.setInterval(updateFrontLabel, 200);
})();
