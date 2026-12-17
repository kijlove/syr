/*
  维权指南列表页的筛选。每篇文章在生成时已经写进页面。
  这里只根据 data-category、data-search、data-date 决定显示哪些、按什么顺序、当前第几页。

  和 directory.js 的差别：网站导航一次把结果都铺开；文章多了以后按每页 4 篇分页。
  没有 JavaScript 时，分页不会生效，全部文章卡片仍然可以点开。
*/
(function () {
  var pageSize = 4;
  var list = document.getElementById("guide-list");
  var input = document.getElementById("guide-q");
  var form = document.getElementById("guide-search");
  var empty = document.getElementById("guide-empty");
  var pager = document.getElementById("guide-pager");
  var sortSelect = document.getElementById("guide-sort");
  var featured = document.getElementById("guide-featured");
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-guide-category]"));
  var category = "all";
  var sort = "newest";
  var page = 1;

  if (!list || !input) return;

  function cards() {
    return Array.prototype.slice.call(list.querySelectorAll("[data-guide-card]"));
  }

  function queryText() {
    return input.value.trim().toLowerCase();
  }

  function matches(el) {
    if (!el) return false;
    var q = queryText();
    var haystack = (el.getAttribute("data-search") || "").toLowerCase();
    var sameCategory = category === "all" || el.getAttribute("data-category") === category;
    return sameCategory && (!q || haystack.indexOf(q) !== -1);
  }

  function setPressed(value) {
    buttons.forEach(function (button) {
      var on = button.getAttribute("data-guide-category") === value;
      button.classList.toggle("is-active", on);
      if (button.hasAttribute("aria-pressed")) button.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function writeQuery() {
    var params = new URLSearchParams();
    if (category !== "all") params.set("cat", category);
    var q = input.value.trim();
    if (q) params.set("q", q);
    if (sort !== "newest") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    var next = params.toString();
    var url = next ? window.location.pathname + "?" + next : window.location.pathname;
    window.history.replaceState(null, "", url);
  }

  function renderPager(pages) {
    if (!pager) return;
    pager.innerHTML = "";
    if (pages <= 1) return;
    for (var i = 1; i <= pages; i += 1) {
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = String(i);
      button.setAttribute("aria-label", "第 " + i + " 页");
      if (i === page) button.setAttribute("aria-current", "page");
      button.addEventListener("click", function (event) {
        page = Number(event.currentTarget.textContent);
        apply();
        writeQuery();
      });
      pager.appendChild(button);
    }
    var next = document.createElement("button");
    next.type = "button";
    next.textContent = "下一页";
    next.disabled = page >= pages;
    next.addEventListener("click", function () {
      if (page < pages) {
        page += 1;
        apply();
        writeQuery();
      }
    });
    pager.appendChild(next);
  }

  function apply() {
    var items = cards();
    items.sort(function (a, b) {
      var delta = Number(a.getAttribute("data-date")) - Number(b.getAttribute("data-date"));
      return sort === "oldest" ? delta : -delta;
    });
    items.forEach(function (card) { list.appendChild(card); });

    var visible = items.filter(matches);
    var pages = Math.max(1, Math.ceil(visible.length / pageSize));
    if (page > pages) page = pages;
    if (page < 1) page = 1;

    items.forEach(function (card) { card.hidden = true; });
    visible.forEach(function (card, index) {
      card.hidden = Math.floor(index / pageSize) !== page - 1;
    });

    var featureOk = matches(featured);
    if (featured) featured.hidden = !featureOk;
    if (empty) empty.hidden = visible.length !== 0 || featureOk;
    renderPager(visible.length ? pages : 0);
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      category = button.getAttribute("data-guide-category");
      page = 1;
      setPressed(category);
      apply();
      writeQuery();
    });
  });

  input.addEventListener("input", function () {
    page = 1;
    apply();
    writeQuery();
  });

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      page = 1;
      apply();
      writeQuery();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", function () {
      sort = sortSelect.value === "oldest" ? "oldest" : "newest";
      page = 1;
      apply();
      writeQuery();
    });
  }

  var params = new URLSearchParams(window.location.search);
  var initialCategory = params.get("cat");
  var initialSort = params.get("sort");
  var initialPage = Number(params.get("page"));
  buttons.forEach(function (button) {
    if (button.getAttribute("data-guide-category") === initialCategory) category = initialCategory;
  });
  if (category !== "all") setPressed(category);
  if (initialSort === "oldest") {
    sort = "oldest";
    if (sortSelect) sortSelect.value = "oldest";
  }
  if (params.get("q")) input.value = params.get("q");
  if (initialPage > 1) page = initialPage;
  apply();
})();
