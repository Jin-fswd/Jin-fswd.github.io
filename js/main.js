(function () {
  const config = window.SITE_CONFIG || {};
  const dict = window.I18N || {};
  const langButtons = document.querySelectorAll(".lang-btn");
  const sourceLink = document.getElementById("msu-source-link");
  const extra = document.getElementById("contact-extra");
  const nav = document.querySelector(".nav");
  const langGroup = document.querySelector(".lang-toggle");

  function currentLang() {
    const stored = localStorage.getItem("lang");
    if (stored === "ko" || stored === "en") return stored;
    return "en";
  }

  function applyLang(lang) {
    const strings = dict[lang] || dict.en;
    document.documentElement.lang = lang;
    document.title = strings.docTitle;

    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute("content", strings.docDescription);

    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      const key = node.getAttribute("data-i18n");
      if (strings[key]) node.textContent = strings[key];
    });

    if (nav) nav.setAttribute("aria-label", strings.navPrimary);
    if (langGroup) langGroup.setAttribute("aria-label", strings.langGroup);

    langButtons.forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        button.getAttribute("data-lang") === lang ? "true" : "false"
      );
    });

    localStorage.setItem("lang", lang);
    renderContactExtras(strings);
  }

  function renderContactExtras(strings) {
    if (!extra) return;
    extra.innerHTML = "";
    const items = [];

    if (config.resumeUrl) {
      items.push({ href: config.resumeUrl, label: strings.contactResume });
    }
    if (config.linkedinUrl) {
      items.push({ href: config.linkedinUrl, label: strings.contactLinkedin });
    }
    if (config.email) {
      items.push({ href: "mailto:" + config.email, label: strings.contactEmail });
    }

    if (!items.length) {
      extra.hidden = true;
      return;
    }

    items.forEach(function (item) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = item.href;
      a.textContent = item.label;
      if (item.href.indexOf("mailto:") !== 0) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      li.appendChild(a);
      extra.appendChild(li);
    });
    extra.hidden = false;
  }

  if (sourceLink) {
    const source = config.MSU_SOURCE_LINK || {};
    if (source.enabled && source.url) {
      sourceLink.hidden = false;
      sourceLink.href = source.url;
    } else {
      sourceLink.hidden = true;
    }
  }

  langButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      applyLang(button.getAttribute("data-lang"));
    });
  });

  applyLang(currentLang());
})();
