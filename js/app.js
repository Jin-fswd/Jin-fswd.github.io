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
  var detailPanel = document.querySelector(".detail-panel");
  var closeBtn = document.getElementById("detail-close");
  var frontLabel = document.getElementById("front-label");
  var frontStatus = document.getElementById("front-status");
  var langButtons = document.querySelectorAll(".lang-btn");
  var skipMsu = document.getElementById("skip-msu");
  var wheel = null;
  var openId = null;
  var lastFocus = null;
  var lifted = null;
  var closing = false;
  var motionToken = 0;
  var motionFrame = 0;
  var currentPose = null;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WHEEL_HASH = "home";

  document.documentElement.classList.add("js");

  function lang() {
    var stored = localStorage.getItem("lang");
    return stored === "ko" ? "ko" : "en";
  }

  function lookup(key) {
    var strings = dict[lang()] || {};
    if (strings[key]) return strings[key];
    if (dict.en && dict.en[key]) return dict.en[key];
    return "";
  }

  function t(key, fallback) {
    return lookup(key) || fallback || "";
  }

  function translateTree(root) {
    root.querySelectorAll("[data-i18n]").forEach(function (node) {
      var value = lookup(node.getAttribute("data-i18n"));
      if (value) node.textContent = value;
    });
    root.querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      var value = lookup(node.getAttribute("data-i18n-aria"));
      if (value) node.setAttribute("aria-label", value);
    });
  }

  function applyLang(next) {
    localStorage.setItem("lang", next);
    document.documentElement.lang = next;
    var title = lookup("docTitle");
    if (title) document.title = title;
    translateTree(document);
    var toggle = document.querySelector(".lang-toggle");
    var langLabel = lookup("langLabel");
    if (toggle && langLabel) toggle.setAttribute("aria-label", langLabel);
    var wheelLabel = lookup("wheelLabel");
    if (wheelEl && wheelLabel) wheelEl.setAttribute("aria-label", wheelLabel);
    langButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-lang") === next ? "true" : "false");
    });
    refreshCardNames();
    if (openId) fillDetail(openId);
    updateFrontLabel();
  }

  function projectTitle(id) {
    if (id === "guide") return t("guideTitle", "FSWD setup guide");
    if (id === "about") return t("aboutTitle", "About");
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
      if (card.getAttribute("data-featured") === "true") {
        var cue = document.createElement("span");
        cue.className = "spin-cue";
        cue.setAttribute("aria-hidden", "true");
        cue.setAttribute("data-i18n", "spinCue");
        cue.textContent = t("spinCue", "Spin");
        card.appendChild(cue);
      }
      card.querySelectorAll("img").forEach(function (img) {
        img.setAttribute("draggable", "false");
      });
      translateTree(card);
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
        button.setAttribute("data-copy", String(copy));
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

  function shortLaptopRadius(vh) {
    // 300px fits short laptops around 720px tall and up. Below that, shrink
    // the arc so the front card stays under the heading.
    return Math.round(Math.max(210, Math.min(300, vh - 420)));
  }

  function metrics() {
    var mobile = window.innerWidth < 720;
    var vh = window.innerHeight;
    var short = !mobile && vh < 800;
    if (mobile) {
      var vw = window.innerWidth;
      var cardWidth = Math.round(Math.min(172, Math.max(140, vw * 0.41)));
      var cardHeight = Math.round(Math.min(vh * 0.34, cardWidth * 1.52));
      var featuredWidth = Math.round(cardWidth * 1.2);
      var featuredHeight = Math.round(Math.min(vh * 0.4, cardHeight * 1.16));
      var root = document.documentElement;
      root.style.setProperty("--card-w", cardWidth + "px");
      root.style.setProperty("--card-h", cardHeight + "px");
      root.style.setProperty("--card-featured-w", featuredWidth + "px");
      root.style.setProperty("--card-featured-h", featuredHeight + "px");
      return {
        cardWidth: cardWidth,
        cardHeight: cardHeight,
        yOffset: 0,
        radius: Math.round(Math.min(vh * 0.7, vw * 1.55)),
        stretch: 0.42,
        maxScale: 1.04,
        minScale: 0.78,
        gap: 30
      };
    }
    return {
      cardWidth: short ? 176 : 200,
      cardHeight: short ? 264 : 300,
      yOffset: 10,
      radius: short ? shortLaptopRadius(vh) : 340,
      stretch: short ? 1.7 : 1.85,
      maxScale: short ? 1.16 : 1.22,
      minScale: 0.72,
      gap: 30
    };
  }

  function fitPhoneWheel() {
    if (!wheel || window.innerWidth >= 720) return;
    var hint = document.querySelector(".hint");
    var featured = wheelEl.querySelector('.wheel-card[data-featured="true"]');
    if (!hint || !featured) return;
    wheel.measure();
    var wheelRect = wheelEl.getBoundingClientRect();
    var gap = Math.max(12, Math.round(window.innerHeight * 0.016));
    var desiredTop = hint.getBoundingClientRect().bottom + gap;
    var visualH = featured.offsetHeight * wheel.maxScale * 1.08;
    var desiredTopRel = desiredTop - wheelRect.top;
    var peek = window.innerHeight - 36;
    for (var pass = 0; pass < 8; pass++) {
      wheel.yOffset = Math.round(desiredTopRel - wheelEl.clientHeight + wheel.radius + visualH / 2);
      wheel.measure();
      wheel.render();
      var lowestTop = -Infinity;
      wheel.cards.forEach(function (card) {
        if (card.style.visibility === "hidden") return;
        lowestTop = Math.max(lowestTop, card.getBoundingClientRect().top);
      });
      if (lowestTop === -Infinity || lowestTop <= peek + 10) break;
      wheel.radius = Math.max(180, wheel.radius - 28);
    }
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
      onOpen: openProject,
      onSettle: announceFrontCard
    });
    wheel.bringToFront("msu");
    fitPhoneWheel();
    updateFrontLabel();
  }

  function frontCardName() {
    if (!wheel) return "";
    var slot = wheel.frontCardIndex();
    var card = wheel.cards[slot];
    return projectTitle(card.getAttribute("data-project"));
  }

  function updateFrontLabel() {
    if (!frontLabel) return;
    var name = frontCardName();
    if (name) frontLabel.textContent = name;
  }

  function announceFrontCard() {
    if (!frontStatus) return;
    var name = frontCardName();
    if (!name) return;
    frontStatus.textContent = "";
    window.requestAnimationFrame(function () {
      frontStatus.textContent = name;
    });
  }

  function focusMsuCard() {
    if (openId) return;
    if (wheel) {
      wheel.jumpToProject("msu");
      wheel.markUserSpin();
      var exposed = wheel.exposedCard("msu");
      if (exposed) exposed.focus();
      else if (wheelEl) wheelEl.focus();
      wheel.maybeSettle();
      return;
    }
    var plain = document.getElementById("plain-msu");
    if (!plain) return;
    if (!plain.hasAttribute("tabindex")) plain.setAttribute("tabindex", "-1");
    plain.focus();
  }

  function hashId() {
    return (location.hash || "").replace("#", "");
  }

  function isCardHash(id) {
    return !!(id && document.getElementById("detail-" + id));
  }

  function wheelUrl() {
    return location.pathname + location.search + "#" + WHEEL_HASH;
  }

  function rememberWheelHash() {
    if (hashId() === WHEEL_HASH) {
      if (!history.state || !history.state.wheel) {
        history.replaceState({ wheel: true }, "", wheelUrl());
      }
      return;
    }
    if (!hashId()) {
      history.replaceState({ wheel: true }, "", wheelUrl());
    }
  }

  function fillDetail(id) {
    var template = document.getElementById("detail-" + id);
    var face = document.getElementById("card-" + id);
    if (!template || !face) return;
    detailCopy.innerHTML = "";
    detailCopy.appendChild(template.content.cloneNode(true));
    detailCard.innerHTML = "";
    detailCard.appendChild(face.content.cloneNode(true));
    detailCard.querySelectorAll("img").forEach(function (img) {
      img.setAttribute("draggable", "false");
    });
    translateTree(detailCopy);
    translateTree(detailCard);
    detailPanel.classList.toggle("is-wide", id === "msu");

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
      addContact(aboutLinks, config.githubUrl, t("github", "GitHub"));
      addContact(aboutLinks, config.linkedinUrl, t("linkedin", "LinkedIn"));
      addContact(aboutLinks, config.resumeUrl, t("resume", "Resume"));
      if (config.email) addContact(aboutLinks, "mailto:" + config.email, t("email", "Email"));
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

  function visibleCardFor(id, preferred) {
    if (preferred && preferred.getAttribute("data-project") === id) return preferred;
    var best = null;
    var bestDelta = 999;
    var cards = wheel ? wheel.cards : [];
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.getAttribute("data-project") !== id) continue;
      if (card.style.visibility === "hidden") continue;
      var angle = Number(card.dataset.angle || 270);
      var delta = Math.abs(angle - 270);
      if (delta > 180) delta = 360 - delta;
      if (delta < bestDelta) {
        bestDelta = delta;
        best = card;
      }
    }
    return best || cards.filter(function (card) {
      return card.getAttribute("data-project") === id;
    })[0];
  }

  function homePose(card) {
    var wheelRect = wheelEl.getBoundingClientRect();
    return {
      x: wheelRect.left + Number(card.dataset.tx || 0),
      y: wheelRect.top + Number(card.dataset.ty || 0),
      rot: Number(card.dataset.rot || 0),
      scale: Number(card.dataset.scale || 1),
      w: card.offsetWidth,
      h: card.offsetHeight
    };
  }

  function destPose() {
    var rect = detailCard.getBoundingClientRect();
    var face = detailCard.querySelector(".face");
    if (face) rect = face.getBoundingClientRect();
    return {
      x: rect.left,
      y: rect.top,
      rot: 0,
      scale: 1,
      w: rect.width,
      h: rect.height
    };
  }

  function applyPose(card, pose) {
    currentPose = pose;
    card.style.width = pose.w + "px";
    card.style.height = pose.h + "px";
    card.style.transform =
      "translate(" + pose.x + "px, " + pose.y + "px) rotate(" + pose.rot + "deg) scale(" + pose.scale + ")";
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpPose(from, to, t) {
    var rot = from.rot;
    var delta = to.rot - from.rot;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    return {
      x: lerp(from.x, to.x, t),
      y: lerp(from.y, to.y, t),
      rot: rot + delta * t,
      scale: lerp(from.scale, to.scale, t),
      w: lerp(from.w, to.w, t),
      h: lerp(from.h, to.h, t)
    };
  }

  function stopMotion() {
    motionToken += 1;
    if (motionFrame) window.cancelAnimationFrame(motionFrame);
    motionFrame = 0;
  }

  function animatePose(card, from, to, done) {
    var token = motionToken;
    if (reduced) {
      applyPose(card, to);
      if (done) done();
      return;
    }
    var start = performance.now();
    var duration = 460;
    function frame(now) {
      if (token !== motionToken) return;
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      applyPose(card, lerpPose(from, to, eased));
      if (t < 1) motionFrame = window.requestAnimationFrame(frame);
      else {
        motionFrame = 0;
        if (done) done();
      }
    }
    motionFrame = window.requestAnimationFrame(frame);
  }

  function liftCard(card) {
    lifted = card;
    if (wheel) wheel.holdCard(card);
    card.classList.add("is-lifted");
    card.style.zIndex = "320";
    card.style.visibility = "visible";
    card.setAttribute("aria-hidden", "true");
    card.tabIndex = -1;
    detailCard.style.visibility = "hidden";
  }

  function releaseCard() {
    if (!lifted) return;
    var card = lifted;
    card.classList.remove("is-lifted");
    card.style.width = "";
    card.style.height = "";
    card.style.left = "";
    card.style.top = "";
    lifted = null;
    if (wheel) {
      wheel.holdCard(null);
      wheel.render();
    }
    detailCard.style.visibility = "";
  }

  function settleLifted() {
    if (!lifted) return;
    applyPose(lifted, destPose());
  }

  function openProject(id, sourceEl) {
    if (!document.getElementById("detail-" + id)) return;
    if (closing) return;
    if (openId === id && (lifted || detail.hidden === false)) return;
    if (openId && openId !== id) {
      stopMotion();
      finishClose(true);
    }

    var card = visibleCardFor(id, sourceEl);
    lastFocus = card || sourceEl || document.activeElement;
    openId = id;
    if (wheel) {
      wheel.setPaused(true);
      if (!sourceEl) wheel.bringToFront(id);
      card = visibleCardFor(id, sourceEl || card);
      lastFocus = card || lastFocus;
    }

    fillDetail(id);
    detail.hidden = false;
    document.body.classList.add("detail-open");
    document.body.style.overflow = "hidden";
    if (location.hash !== "#" + id) {
      history.pushState({ card: id }, "", "#" + id);
    }

    stopMotion();
    if (!card || reduced) {
      detailCard.style.visibility = "";
      document.body.classList.add("detail-settled");
      closeBtn.focus();
      return;
    }

    var from = homePose(card);
    liftCard(card);
    applyPose(card, from);
    window.requestAnimationFrame(function () {
      if (openId !== id) return;
      animatePose(card, from, destPose(), function () {
        settleLifted();
        document.body.classList.add("detail-settled");
        closeBtn.focus();
      });
    });
  }

  function finishClose(fromPop) {
    closing = false;
    currentPose = null;
    detail.hidden = true;
    document.body.classList.remove("detail-open");
    document.body.classList.remove("detail-settled");
    document.body.style.overflow = "";
    openId = null;
    releaseCard();
    if (wheel) {
      wheel.setPaused(false);
      wheel.measure();
      wheel.render();
      wheel.snapToNearest(!reduced);
    }
    if (!fromPop && hashId() !== WHEEL_HASH) {
      if (history.state && history.state.card) history.back();
      else history.replaceState({ wheel: true }, "", wheelUrl());
    }
    var focusTarget = lastFocus;
    if (focusTarget && focusTarget.getAttribute) {
      var id = focusTarget.getAttribute("data-project");
      if (id && wheel && wheel.exposedCard) {
        focusTarget = wheel.exposedCard(id) || focusTarget;
      }
    }
    if (focusTarget && focusTarget.focus) focusTarget.focus();
    else if (wheelEl) wheelEl.focus();
  }

  function closeProject(fromPop) {
    if (!openId || closing) return;
    closing = true;
    stopMotion();
    if (!lifted || reduced) {
      closing = false;
      finishClose(fromPop);
      return;
    }
    var card = lifted;
    var from = currentPose || destPose();
    if (wheel) {
      wheel.holdCard(null);
      wheel.render();
      wheel.holdCard(card);
    }
    var to = homePose(card);
    animatePose(card, from, to, function () {
      closing = false;
      finishClose(fromPop);
    });
  }

  function syncHash() {
    var id = hashId();
    if (isCardHash(id)) openProject(id);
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

  if (skipMsu) {
    skipMsu.addEventListener("click", function (event) {
      event.preventDefault();
      focusMsuCard();
    });
  }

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
    fitPhoneWheel();
    if (openId) {
      var held = lifted;
      if (held) wheel.holdCard(null);
      wheel.measure();
      wheel.render();
      if (held) {
        wheel.holdCard(held);
        settleLifted();
      }
      return;
    }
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
  rememberWheelHash();
  syncHash();

  window.setInterval(updateFrontLabel, 200);
})();
