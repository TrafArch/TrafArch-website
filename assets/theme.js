(function () {
  "use strict";

  var root = document.documentElement;
  var systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  var themeKey = "trafarch-theme";
  var legacyKey = "trafarch-apron-theme";

  function readPreference() {
    try {
      var saved = localStorage.getItem(themeKey) || localStorage.getItem(legacyKey);
      if (saved === "light" || saved === "dark") return saved;
    } catch (error) { /* Storage can be unavailable in private browsing. */ }
    return null;
  }

  var preference = readPreference();

  function currentTheme() {
    return preference || (systemTheme.matches ? "dark" : "light");
  }

  root.dataset.theme = currentTheme();

  document.addEventListener("DOMContentLoaded", function () {
    var button = document.getElementById("theme-toggle");
    var icon = button.querySelector(".icon");

    function updateButton() {
      var dark = root.dataset.theme === "dark";
      var label = window.TrafArchI18n.t(dark ? "切换到浅色模式" : "切换到深色模式");
      button.setAttribute("aria-label", label);
      button.title = label;
      icon.textContent = dark ? "light_mode" : "dark_mode";
    }

    function applyTheme() {
      root.dataset.theme = currentTheme();
      var dark = root.dataset.theme === "dark";
      document.getElementById("meta-theme").content = dark ? "#131A24" : "#F3F7FB";
      document.querySelectorAll(".brand-icon").forEach(function (image) {
        image.src = new URL(dark ? "app-icon-dark.png" : "app-icon.png", image.src).href;
      });
      updateButton();
    }

    button.addEventListener("click", function () {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(themeKey, preference); } catch (error) { /* Keep the choice for this page. */ }
      applyTheme();
    });
    systemTheme.addEventListener("change", function () { if (!preference) applyTheme(); });
    window.addEventListener("storage", function (event) {
      if (event.key === themeKey || event.key === legacyKey || event.key === null) {
        preference = readPreference();
        applyTheme();
      }
    });
    window.addEventListener("trafarch:languagechange", updateButton);
    applyTheme();
  });
})();
