(function () {
  "use strict";
  var key = "cares4seniors-theme";
  var root = document.documentElement;
  var saved = null;
  try {
    var choice = window.localStorage.getItem(key);
    if (choice === "light" || choice === "dark") saved = choice;
  } catch (error) {
    // Browser privacy settings may disable storage; the toggle still works.
  }
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var current = saved || (media && media.matches ? "dark" : "light");
  root.setAttribute("data-theme", current);
  root.style.colorScheme = current;

  function updateControl() {
    var button = document.querySelector("[data-theme-toggle]");
    if (!button) return;
    var dark = root.getAttribute("data-theme") === "dark";
    button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    button.setAttribute("aria-pressed", dark ? "true" : "false");
    button.setAttribute("title", dark ? "Switch to light mode" : "Switch to dark mode");
    var label = button.querySelector("[data-theme-label]");
    var icon = button.querySelector("[data-theme-icon]");
    if (label) label.textContent = dark ? "Light mode" : "Dark mode";
    if (icon) icon.textContent = dark ? "☀" : "☾";
  }
  function apply(mode, persist) {
    current = mode;
    root.setAttribute("data-theme", mode);
    root.style.colorScheme = mode;
    if (persist) {
      saved = mode;
      try { window.localStorage.setItem(key, mode); } catch (error) {}
    }
    updateControl();
  }
  // Dated announcements: anything marked data-show-until="YYYY-MM-DD" disappears after that day
  // (Michigan time), so holiday notices and past date links never linger.
  function hideExpired() {
    var today;
    try {
      today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Detroit", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    } catch (error) {
      today = new Date().toISOString().slice(0, 10);
    }
    var dated = document.querySelectorAll("[data-show-until]");
    for (var i = 0; i < dated.length; i++) {
      if (dated[i].getAttribute("data-show-until") < today) dated[i].hidden = true;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    hideExpired();
    updateControl();
    var button = document.querySelector("[data-theme-toggle]");
    if (button) {
      button.addEventListener("click", function () {
        apply(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
      });
    }
  });
  if (media && typeof media.addEventListener === "function") {
    media.addEventListener("change", function (event) {
      if (!saved) apply(event.matches ? "dark" : "light", false);
    });
  }
})();