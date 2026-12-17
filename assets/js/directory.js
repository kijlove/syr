/*
  网站导航的筛选脚本。只在网站导航页加载。
  Hugo 生成页面时已经把所有卡片写进 HTML。这里不请求服务器，只根据卡片上的 data-* 决定显示或隐藏。

  模板和脚本的约定：
  - button[data-category]  左侧分类，值与卡片的 data-category 相同
  - button[data-tag]       顶部标签，值是 official、commercial、free、paid 或 all
  - [data-card]            一张网站卡片，另有 data-tags 和 data-search
  - #region 的 option      带有 data-hrss、data-arbitration、data-aid
*/
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll("[data-card]"));
  var categoryButtons = Array.prototype.slice.call(document.querySelectorAll("button[data-category]"));
  var tagButtons = Array.prototype.slice.call(document.querySelectorAll("button[data-tag]"));
  var form = document.getElementById("search-form");
  var input = document.getElementById("q");
  var empty = document.getElementById("empty");
  var status = document.getElementById("result-status");
  var region = document.getElementById("region");
  var category = "all";
  var tag = "all";

  if (!cards.length || !input) return;

  // 同一组按钮里只保留一个选中状态，并同步给读屏软件用的 aria-pressed。
  function setPressed(buttons, attr, value) {
    buttons.forEach(function (button) {
      var on = button.getAttribute(attr) === value;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  // 把当前筛选写进地址栏，方便刷新或把链接发给别人。replaceState 不会新增一条浏览历史。
  function writeQuery() {
    var params = new URLSearchParams();
    if (category !== "all") params.set("cat", category);
    if (tag !== "all") params.set("tag", tag);
    var q = input.value.trim();
    if (q) params.set("q", q);
    var next = params.toString();
    var url = next ? window.location.pathname + "?" + next : window.location.pathname;
    window.history.replaceState(null, "", url);
  }

  // 分类、标签、关键词同时生效。三个条件都通过才显示。
  function apply() {
    var q = input.value.trim().toLowerCase();
    var visible = 0;
    cards.forEach(function (card) {
      var tags = (card.getAttribute("data-tags") || "").split(",");
      var haystack = (card.getAttribute("data-search") || "").toLowerCase();
      var show =
        (category === "all" || card.getAttribute("data-category") === category) &&
        (tag === "all" || tags.indexOf(tag) !== -1) &&
        (!q || haystack.indexOf(q) !== -1);
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (empty) empty.hidden = visible !== 0;
    if (status) status.textContent = "显示 " + visible + " 个网站";
  }

  categoryButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      category = button.getAttribute("data-category");
      setPressed(categoryButtons, "data-category", category);
      apply();
      writeQuery();
    });
  });

  tagButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      tag = button.getAttribute("data-tag");
      setPressed(tagButtons, "data-tag", tag);
      apply();
      writeQuery();
    });
  });

  input.addEventListener("input", function () {
    apply();
    writeQuery();
  });

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      apply();
      writeQuery();
    });
  }

  function closeMenus(except) {
    document.querySelectorAll("[data-menu]").forEach(function (menu) {
      if (menu !== except) {
        menu.hidden = true;
        var button = menu.parentElement && menu.parentElement.querySelector("[data-menu-button]");
        if (button) button.setAttribute("aria-expanded", "false");
      }
    });
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-menu-button]");
    if (!button) {
      closeMenus(null);
      return;
    }
    var menu = button.parentElement.querySelector("[data-menu]");
    var open = menu.hidden;
    closeMenus(menu);
    menu.hidden = !open;
    button.setAttribute("aria-expanded", open ? "true" : "false");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenus(null);
  });

  // 没选省市时链接没有 href，也不能点。选中后再写上地址。
  function setLink(id, url, title) {
    var link = document.getElementById(id);
    if (!link) return;
    if (!url) {
      link.removeAttribute("href");
      link.classList.add("is-disabled");
      link.setAttribute("aria-disabled", "true");
      link.removeAttribute("title");
      return;
    }
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.classList.remove("is-disabled");
    link.setAttribute("aria-disabled", "false");
    link.title = title || "";
  }

  function applyRegion() {
    if (!region) return;
    var option = region.options[region.selectedIndex];
    if (!option || !option.value) {
      setLink("link-hrss", "", "");
      setLink("link-arbitration", "", "");
      setLink("link-aid", "", "");
      return;
    }
    setLink("link-hrss", option.getAttribute("data-hrss"), option.getAttribute("data-hrss-name"));
    setLink("link-arbitration", option.getAttribute("data-arbitration"), option.getAttribute("data-arbitration-name"));
    setLink("link-aid", option.getAttribute("data-aid"), option.getAttribute("data-aid-name"));
  }

  if (region) {
    var savedRegion = "";
    try {
      savedRegion = sessionStorage.getItem("syr-region") || "";
    } catch (err) {}
    Array.prototype.forEach.call(region.options, function (option) {
      if (option.value && option.value === savedRegion) region.value = savedRegion;
    });
    region.addEventListener("change", function () {
      try {
        sessionStorage.setItem("syr-region", region.value);
      } catch (err) {}
      applyRegion();
    });
    applyRegion();
  }

  // 打开带 ?cat=laws&tag=free&q=法律 的地址时，恢复上次的筛选。
  var params = new URLSearchParams(window.location.search);
  var initialCategory = params.get("cat");
  var initialTag = params.get("tag");
  var initialQuery = params.get("q") || "";
  categoryButtons.forEach(function (button) {
    if (button.getAttribute("data-category") === initialCategory) category = initialCategory;
  });
  tagButtons.forEach(function (button) {
    if (button.getAttribute("data-tag") === initialTag) tag = initialTag;
  });
  if (category !== "all") setPressed(categoryButtons, "data-category", category);
  if (tag !== "all") setPressed(tagButtons, "data-tag", tag);
  if (initialQuery) input.value = initialQuery;
  apply();
})();
