(function () {
  "use strict";

  var root = document.documentElement;
  var themeColor = document.getElementById("meta-theme");
  var systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var t = window.TrafArchI18n.t;

  function setSystemTheme(event) {
    var dark = event.matches;
    root.dataset.theme = dark ? "dark" : "light";
    themeColor.content = dark ? "#131A24" : "#F3F7FB";
    document.querySelectorAll(".brand-icon").forEach(function (image) {
      image.src = new URL(dark ? "app-icon-dark.png" : "app-icon.png", image.src).href;
    });
  }

  setSystemTheme(systemTheme);
  systemTheme.addEventListener("change", setSystemTheme);

  var menuButton = document.getElementById("menu-toggle");
  var menu = document.getElementById("mobile-nav");
  if (menuButton && menu) {
    function setMenu(open) {
      menu.hidden = !open;
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", t(open ? "关闭菜单" : "打开菜单"));
      document.getElementById("menu-icon").textContent = open ? "close" : "menu";
    }
    menuButton.addEventListener("click", function () { setMenu(menu.hidden); });
    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !menu.hidden) { setMenu(false); menuButton.focus(); }
    });
    document.addEventListener("click", function (event) {
      if (!menu.hidden && !menu.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
    });
    var desktopMenu = window.matchMedia(document.querySelector(".home-header") ? "(min-width: 861px)" : "(min-width: 761px)");
    desktopMenu.addEventListener("change", function (event) { if (event.matches) setMenu(false); });
    window.addEventListener("trafarch:languagechange", function () { setMenu(!menu.hidden); });
  }

  var viewer = document.querySelector(".viewer");
  if (viewer) {
    var shots = Array.from(viewer.querySelectorAll(".shot"));
    var hotspots = Array.from(viewer.querySelectorAll(".hotspot"));
    var currentView = 0;

    function selectView(index) {
      var direction = index >= currentView ? 1 : -1;
      shots.forEach(function (shot, i) {
        var active = i === index;
        shot.hidden = !active;
        shot.classList.toggle("is-active", active);
        if (active) shot.style.setProperty("--enter-x", direction * 18 + "px");
      });
      hotspots.forEach(function (hotspot, i) {
        var active = i === index;
        hotspot.classList.toggle("is-current", active);
        if (active) hotspot.setAttribute("aria-current", "page");
        else hotspot.removeAttribute("aria-current");
      });
      currentView = index;
    }

    hotspots.forEach(function (hotspot, index) {
      hotspot.addEventListener("click", function () {
        if (index !== currentView) selectView(index);
      });
    });
  }

  var category = "all";
  var search = document.getElementById("support-search");
  var supportRows = Array.from(document.querySelectorAll(".support-row"));
  var filters = Array.from(document.querySelectorAll("[data-filter]"));
  if (search && supportRows.length) {
    function filterCards() {
      var query = search.value.trim().toLocaleLowerCase();
      var count = 0;
      supportRows.forEach(function (row) {
        var matches = (category === "all" || row.dataset.category === category) &&
          (row.dataset.keywords + " " + row.textContent).toLocaleLowerCase().includes(query);
        row.hidden = !matches;
        if (matches) count += 1;
      });
      document.getElementById("support-empty").hidden = count > 0;
      document.getElementById("support-result").textContent = t(category === "all" && !query
        ? "共 6 类卡种与乘车码。卡片仅保留有限条最近记录，及时保存可以留存已读到的信息。"
        : "共 {count} 类匹配。卡片仅保留有限条最近记录，及时保存可以留存已读到的信息。", { count: count });
    }
    search.addEventListener("input", filterCards);
    filters.forEach(function (button) {
      button.addEventListener("click", function () {
        category = button.dataset.filter;
        filters.forEach(function (filter) {
          var active = filter === button;
          filter.classList.toggle("is-active", active);
          filter.setAttribute("aria-pressed", String(active));
        });
        filterCards();
      });
    });
    window.addEventListener("trafarch:languagechange", filterCards);
    filterCards();
  }

  var sections = Array.from(document.querySelectorAll("main section[id]"));
  var navLinks = Array.from(document.querySelectorAll(".desktop-nav a[href^='#']"));
  if (sections.length && navLinks.length && "IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          if (link.hash === "#" + entry.target.id) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-18% 0px -62% 0px" });
    sections.forEach(function (section) { observer.observe(section); });
  }

  var hero = document.querySelector(".hero");
  var revealObserver = null;
  var revealItems = [];

  var tracks = Array.from(document.querySelectorAll(".rail-layout"));
  if (tracks.length) {
    var railMotion = window.matchMedia("(width > 980px) and (prefers-reduced-motion: no-preference)");
    var railFrame = 0;
    var furthestRailY = 0;

    function updateRails() {
      railFrame = 0;
      if (!railMotion.matches) return;
      var scrollTop = window.scrollY;
      furthestRailY = Math.max(furthestRailY, scrollTop + window.innerHeight * .55);
      var cursor = furthestRailY - scrollTop;
      var fills = tracks.map(function (track) {
        var bounds = track.getBoundingClientRect();
        return Math.max(0, Math.min(bounds.height, cursor - bounds.top)) + "px";
      });
      tracks.forEach(function (track, index) {
        if (track.style.getPropertyValue("--rail-cursor") !== fills[index]) track.style.setProperty("--rail-cursor", fills[index]);
      });
    }

    function queueRailUpdate() {
      if (!railFrame && railMotion.matches) railFrame = requestAnimationFrame(updateRails);
    }

    window.addEventListener("scroll", queueRailUpdate, { passive: true });
    window.addEventListener("resize", queueRailUpdate);
    window.addEventListener("pageshow", queueRailUpdate);
    railMotion.addEventListener("change", queueRailUpdate);
    if ("ResizeObserver" in window) {
      var railResize = new ResizeObserver(queueRailUpdate);
      tracks.forEach(function (track) { railResize.observe(track); });
      railResize.observe(document.querySelector("main"));
    }
    updateRails();
  }

  function revealItem(element) {
    element.classList.add("is-revealed");
    if (revealObserver) revealObserver.unobserve(element);
  }

  if ("IntersectionObserver" in window) {
    if (hero) {
      var heroObserver = new IntersectionObserver(function (entries) {
        hero.classList.toggle("is-offscreen", !entries[0].isIntersecting);
      });
      heroObserver.observe(hero);
    }

    if (!reducedMotion.matches) {
      revealItems = Array.from(document.querySelectorAll(
        ".value-strip, .section-heading, .spotlight, .more-features article, .guide-intro, .guide-steps li, " +
        ".support-tools, .support-board, .privacy-copy, .privacy-points > div, .faq-intro, .faq-list details, " +
        ".boarding-pass, .friends, .page-footer"
      ));
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { if (entry.isIntersecting) revealItem(entry.target); });
      }, { threshold: .08, rootMargin: "0px 0px -24px 0px" });
      revealItems.forEach(function (element) {
        element.setAttribute("data-reveal", "");
        var siblings = Array.from(element.parentElement.children).filter(function (sibling) {
          return sibling.tagName === element.tagName;
        });
        element.style.setProperty("--reveal-delay", Math.min(siblings.indexOf(element), 3) * 90 + "ms");
        revealObserver.observe(element);
      });
      root.classList.add("motion-ready");
    }
  }

  document.addEventListener("focusin", function (event) {
    var parent = event.target.closest("[data-reveal]");
    if (parent) revealItem(parent);
  });
  window.addEventListener("beforeprint", function () {
    revealItems.forEach(function (element) { revealItem(element); });
  });

  function updateVisibility() {
    root.classList.toggle("page-idle", document.hidden);
  }
  document.addEventListener("visibilitychange", updateVisibility);
  updateVisibility();

  reducedMotion.addEventListener("change", function (event) {
    if (!event.matches) return;
    if (revealObserver) revealObserver.disconnect();
    revealItems.forEach(function (element) { element.classList.add("is-revealed"); });
    root.classList.remove("motion-ready");
  });

  var policyContents = document.querySelector(".policy-toc");
  if (policyContents) {
    var wideLayout = window.matchMedia("(min-width: 1001px)");
    function setContentsLayout() { policyContents.open = wideLayout.matches; }
    setContentsLayout();
    wideLayout.addEventListener("change", setContentsLayout);
    policyContents.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { if (!wideLayout.matches) policyContents.open = false; });
    });
    var contentsLinks = Array.from(policyContents.querySelectorAll("a[href^='#']"));
    var contentsTicking = false;
    function updateContents() {
      var current = contentsLinks[0];
      contentsLinks.forEach(function (link) {
        var heading = document.querySelector(link.hash);
        if (heading && heading.getBoundingClientRect().top <= 155) current = link;
      });
      contentsLinks.forEach(function (link) {
        if (link === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      contentsTicking = false;
    }
    window.addEventListener("scroll", function () {
      if (contentsTicking) return;
      contentsTicking = true;
      requestAnimationFrame(updateContents);
    }, { passive: true });
    window.addEventListener("resize", updateContents);
    updateContents();
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var homeHeader = document.querySelector(".home-header");
  if (homeHeader) {
    var layers = Array.from(hero.querySelectorAll("[data-parallax]"));
    var featureCards = Array.from(document.querySelectorAll("[data-card-parallax]"));
    var compactMotion = window.matchMedia("(max-width: 860px)");
    var headerInner = homeHeader.querySelector(".header-inner");
    var navSlot = homeHeader.querySelector(".desktop-nav-slot");
    var nav = navSlot.querySelector(".desktop-nav");
    var heroEnd = 0;
    var frame = 0;

    function moveLayer(element, offset) {
      element.classList.toggle("is-parallax-active", offset !== null);
      if (offset === null) element.style.removeProperty("transform");
      else element.style.transform = "translate3d(0," + offset + "px,0)";
    }

    function updateScroll() {
      frame = 0;
      var distance = Math.max(0, window.scrollY);
      var height = window.innerHeight;
      var mobile = compactMotion.matches;
      var enabled = !reducedMotion.matches;
      var heroActive = enabled && distance < heroEnd;
      var cardTravel = mobile ? 10 : 24;
      var offsets = featureCards.map(function (card) {
        var bounds = card.parentElement.getBoundingClientRect();
        if (!enabled || bounds.bottom < -cardTravel || bounds.top > height + cardTravel) return null;
        var progress = (bounds.top + bounds.height / 2 - height / 2) / (height / 2);
        return Math.max(-1, Math.min(1, progress)) * cardTravel;
      });
      homeHeader.classList.toggle("is-floating", distance >= 24);
      layers.forEach(function (layer) {
        var speed = Number(mobile ? layer.dataset.parallaxMobile : layer.dataset.parallax);
        // Normal page flow already moves these layers at 1×.
        moveLayer(layer, heroActive ? distance * (1 - speed) : null);
      });
      featureCards.forEach(function (card, index) { moveLayer(card, offsets[index]); });
    }

    function queueScroll() {
      if (!frame) frame = requestAnimationFrame(updateScroll);
    }

    function measureHome() {
      heroEnd = window.scrollY + hero.getBoundingClientRect().bottom;
      var bounds = headerInner.getBoundingClientRect();
      var lane = navSlot.getBoundingClientRect();
      var centeredLeft = bounds.left + (bounds.width - nav.offsetWidth) / 2;
      var rightAlignedLeft = lane.right - nav.offsetWidth;
      var target = Math.min(rightAlignedLeft, Math.max(lane.left, centeredLeft));
      nav.style.setProperty("--nav-center-offset", (target - rightAlignedLeft) + "px");
      queueScroll();
    }

    var homeLayout = new ResizeObserver(measureHome);
    [hero, headerInner, navSlot, nav].forEach(function (element) { homeLayout.observe(element); });
    window.addEventListener("resize", measureHome);
    window.addEventListener("scroll", queueScroll, { passive: true });
    window.addEventListener("pageshow", measureHome);
    reducedMotion.addEventListener("change", queueScroll);
    measureHome();
  }
})();
