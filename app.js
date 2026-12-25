(function () {
  "use strict";

  var VERSION = "v6";
  var KEYS = {
    theme: "binshalan_pwa_v6_theme",
    custom: "binshalan_pwa_v6_custom_prompts",
    pins: "binshalan_pwa_v6_pins",
    links: "binshalan_pwa_v6_links",
    rates: "binshalan_pwa_v6_rates",
  };
  var CATEGORIES = [
    "الكل",
    "المفضلة",
    "تحليل مالي وتقارير",
    "صياغة رسمية وتجارية",
    "تسويق وسوشيال ميديا",
    "تنظيم ومهام",
    "تلخيص مستندات",
    "مخصص",
  ];
  var CURRENCIES = [
    { code: "YER", label: "الريال اليمني" },
    { code: "SAR", label: "الريال السعودي" },
    { code: "AED", label: "الدرهم الإماراتي" },
    { code: "USD", label: "الدولار" },
  ];
  var DEFAULT_LINKS = [
    {
      id: "ai-studio",
      title: "Google AI Studio",
      url: "https://ai.studio/apps/ccdfafde-4173-4980-9b3d-adc1098cd19a",
      locked: true,
    },
  ];

  var state = {
    view: "home",
    category: "الكل",
    query: "",
    custom: [],
    pins: [],
    links: [],
    rates: { YER: "", SAR: "", AED: "", USD: "1" },
    editingId: null,
  };

  function $(id) { return document.getElementById(id); }
  function toast(text) {
    var el = $("toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.classList.remove("show"); }, 1800);
  }
  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
  function uid() {
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }
  function allPrompts() {
    return StudioPrompts.LIBRARY.concat(state.custom);
  }
  function isPinned(id) {
    return state.pins.indexOf(id) !== -1;
  }

  function loadState() {
    state.custom = readJson(KEYS.custom, []);
    state.pins = readJson(KEYS.pins, []);
    var links = readJson(KEYS.links, null);
    state.links = Array.isArray(links) && links.length ? links : DEFAULT_LINKS.slice();
    if (!state.links.some(function (link) { return link.id === "ai-studio"; })) {
      state.links.unshift(DEFAULT_LINKS[0]);
    }
    state.rates = Object.assign({ YER: "", SAR: "", AED: "", USD: "1" }, readJson(KEYS.rates, {}));
    var theme = localStorage.getItem(KEYS.theme) || "dark";
    document.documentElement.dataset.theme = theme;
  }

  function saveCustom() { writeJson(KEYS.custom, state.custom); }
  function savePins() { writeJson(KEYS.pins, state.pins); }
  function saveLinks() { writeJson(KEYS.links, state.links); }
  function saveRates() { writeJson(KEYS.rates, state.rates); }

  function setView(view) {
    state.view = view;
    document.querySelectorAll(".view").forEach(function (el) {
      el.classList.toggle("hidden", el.id !== "view-" + view);
    });
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.view === view);
    });
  }

  function renderCategories() {
    $("promptCats").innerHTML = CATEGORIES.map(function (cat) {
      return '<button class="chip' + (state.category === cat ? " active" : "") + '" data-cat="' + cat + '" type="button">' + cat + "</button>";
    }).join("");
    $("customCategory").innerHTML = CATEGORIES.filter(function (cat) {
      return cat !== "الكل" && cat !== "المفضلة";
    }).map(function (cat) {
      return "<option>" + cat + "</option>";
    }).join("");
  }

  function filteredPrompts() {
    var q = state.query.trim().toLocaleLowerCase("ar");
    return allPrompts().filter(function (item) {
      if (state.category === "المفضلة" && !isPinned(item.id)) return false;
      if (state.category !== "الكل" && state.category !== "المفضلة" && item.category !== state.category) return false;
      if (!q) return true;
      return matchesQuery(item.title + " " + item.body + " " + item.category, q);
    });
  }

  function renderPrompts() {
    var items = filteredPrompts();
    $("promptList").innerHTML = items.length ? items.map(function (item) {
      var custom = Boolean(item.custom);
      return (
        '<article class="card" data-id="' + item.id + '">' +
          "<h3>" + escapeHtml(item.title) + "</h3>" +
          '<p class="muted">' + escapeHtml(item.category) + "</p>" +
          "<p>" + escapeHtml(item.body) + "</p>" +
          '<div class="row">' +
            '<button class="btn primary" data-copy="' + item.id + '" type="button">نسخ</button>' +
            '<button class="btn" data-pin="' + item.id + '" type="button">' + (isPinned(item.id) ? "إلغاء التثبيت" : "تثبيت") + "</button>" +
            (custom ? '<button class="btn" data-edit="' + item.id + '" type="button">تعديل</button>' : "") +
            (custom ? '<button class="btn" data-del="' + item.id + '" type="button">حذف</button>' : "") +
          "</div>" +
        "</article>"
      );
    }).join("") : '<div class="panel muted">لا توجد قوالب مطابقة.</div>';
  }

  function renderLinks() {
    $("linkList").innerHTML = state.links.map(function (link, index) {
      return (
        '<article class="card">' +
          "<h3>" + escapeHtml(link.title) + "</h3>" +
          '<p class="muted" dir="ltr">' + escapeHtml(link.url) + "</p>" +
          '<div class="row">' +
            '<a class="btn primary" href="' + escapeAttr(link.url) + '" target="_blank" rel="noopener noreferrer">فتح</a>' +
            '<button class="btn" data-up="' + index + '" type="button"' + (index === 0 ? " disabled" : "") + ">أعلى</button>" +
            '<button class="btn" data-down="' + index + '" type="button"' + (index === state.links.length - 1 ? " disabled" : "") + ">أسفل</button>" +
            (link.locked ? "" : '<button class="btn" data-unlink="' + link.id + '" type="button">حذف</button>') +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  function fillCurrencyControls() {
    var options = CURRENCIES.map(function (item) {
      return '<option value="' + item.code + '">' + item.label + " (" + item.code + ")</option>";
    }).join("");
    $("fxFrom").innerHTML = options;
    $("fxTo").innerHTML = options;
    $("fxFrom").value = "USD";
    $("fxTo").value = "YER";
    $("rateYER").value = state.rates.YER || "";
    $("rateSAR").value = state.rates.SAR || "";
    $("rateAED").value = state.rates.AED || "";
    $("rateUSD").value = state.rates.USD || "1";
  }

  function collectRates() {
    state.rates = {
      YER: $("rateYER").value.trim(),
      SAR: $("rateSAR").value.trim(),
      AED: $("rateAED").value.trim(),
      USD: $("rateUSD").value.trim() || "1",
    };
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function escapeAttr(value) {
    return escapeHtml(value).replace(/'/g, "&#39;");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    var area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    return Promise.resolve();
  }

  function matchesQuery(haystack, query) {
    return String(haystack).toLocaleLowerCase("ar").indexOf(query) !== -1;
  }

  function searchIndex(query) {
    var q = query.trim().toLocaleLowerCase("ar");
    var results = [];
    allPrompts().forEach(function (item) {
      if (!q || matchesQuery(item.title + " " + item.body + " " + item.category, q)) {
        results.push({ type: "قالب", title: item.title, action: "prompt", id: item.id });
      }
    });
    [
      { title: "حاسبة الزكاة", view: "calc" },
      { title: "حاسبة هامش الربح", view: "calc" },
      { title: "محول العملات", view: "calc" },
    ].forEach(function (item) {
      if (!q || matchesQuery(item.title, q)) results.push({ type: "حاسبة", title: item.title, action: "view", view: item.view });
    });
    state.links.forEach(function (link) {
      if (!q || matchesQuery(link.title + " " + link.url, q)) {
        results.push({ type: "رابط", title: link.title, action: "link", url: link.url });
      }
    });
    return results.slice(0, 20);
  }

  function renderSearch() {
    var results = searchIndex($("globalSearch").value);
    $("searchResults").innerHTML = results.map(function (item, index) {
      return '<button class="card" data-search="' + index + '" type="button"><strong>' + escapeHtml(item.title) + '</strong><div class="muted">' + item.type + "</div></button>";
    }).join("") || '<div class="muted">لا توجد نتائج.</div>';
    $("searchResults")._results = results;
  }

  function updateOnline() {
    var online = navigator.onLine;
    $("offlinePill").textContent = online ? "متصل · جاهز للعمل دون إنترنت بعد أول زيارة" : "غير متصل · الوضع المحلي يعمل";
    $("offlinePill").className = "pill " + (online ? "ok" : "warn");
  }

  function setupPwa() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("./sw.js").then(function (reg) {
      if (reg.waiting) $("updateBanner").classList.remove("hidden");
      reg.addEventListener("updatefound", function () {
        var worker = reg.installing;
        if (!worker) return;
        worker.addEventListener("statechange", function () {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            $("updateBanner").classList.remove("hidden");
          }
        });
      });
    }).catch(function () {});
    var hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener("message", function (event) {
      if (event.data && event.data.type === "STUDIO_UPDATED" && hadController) {
        $("updateBanner").classList.remove("hidden");
      }
    });
    $("applyUpdateBtn").addEventListener("click", function () {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg && reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
        window.location.reload();
      });
    });
  }

  function bind() {
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { setView(btn.dataset.view); });
    });
    document.querySelectorAll("[data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () { setView(btn.dataset.jump); });
    });
    $("themeBtn").addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem(KEYS.theme, next);
    });
    $("promptSearch").addEventListener("input", function () {
      state.query = $("promptSearch").value;
      renderPrompts();
    });
    $("promptCats").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-cat]");
      if (!btn) return;
      state.category = btn.dataset.cat;
      renderCategories();
      renderPrompts();
    });
    $("promptList").addEventListener("click", function (event) {
      var copyId = event.target.dataset.copy;
      var pinId = event.target.dataset.pin;
      var editId = event.target.dataset.edit;
      var delId = event.target.dataset.del;
      if (copyId) {
        var item = allPrompts().find(function (entry) { return entry.id === copyId; });
        if (item) copyText(item.body).then(function () { toast("تم نسخ القالب"); });
      }
      if (pinId) {
        var pinned = isPinned(pinId);
        state.pins = pinned ? state.pins.filter(function (id) { return id !== pinId; }) : state.pins.concat(pinId);
        savePins();
        renderPrompts();
        toast(pinned ? "أُلغي تثبيت القالب" : "تم تثبيت القالب");
      }
      if (editId) {
        var custom = state.custom.find(function (entry) { return entry.id === editId; });
        if (!custom) return;
        state.editingId = editId;
        $("customTitle").value = custom.title;
        $("customCategory").value = custom.category;
        $("customBody").value = custom.body;
        $("saveCustomBtn").textContent = "تحديث القالب";
      }
      if (delId) {
        state.custom = state.custom.filter(function (entry) { return entry.id !== delId; });
        state.pins = state.pins.filter(function (id) { return id !== delId; });
        saveCustom();
        savePins();
        renderPrompts();
        toast("تم حذف القالب");
      }
    });
    $("saveCustomBtn").addEventListener("click", function () {
      var title = $("customTitle").value.trim();
      var body = $("customBody").value.trim();
      var category = $("customCategory").value || "مخصص";
      if (!title || !body) { toast("أدخل العنوان والنص"); return; }
      if (state.editingId) {
        state.custom = state.custom.map(function (item) {
          return item.id === state.editingId ? Object.assign({}, item, { title: title, body: body, category: category }) : item;
        });
      } else {
        state.custom.unshift({ id: uid(), title: title, body: body, category: category, custom: true });
      }
      state.editingId = null;
      $("customTitle").value = "";
      $("customBody").value = "";
      $("saveCustomBtn").textContent = "حفظ القالب";
      saveCustom();
      renderPrompts();
      toast("تم حفظ القالب محلياً");
    });
    $("zakatBtn").addEventListener("click", function () {
      var result = StudioCalc.zakat({
        sales: $("zakatSales").value,
        returns: $("zakatReturns").value,
        paid: $("zakatPaid").value || "0",
      });
      $("zakatOut").innerHTML = result.ok
        ? '<div class="result">صافي المبيعات: ' + result.netSales + "<br>الزكاة المستحقة: " + result.due + "<br>" +
          (result.remaining >= 0 ? "المتبقي: " + result.remaining : "الفائض: " + result.surplus) + "</div>"
        : '<div class="error">' + result.error + "</div>";
    });
    $("marginBtn").addEventListener("click", function () {
      var result = StudioCalc.margin({ cost: $("marginCost").value, price: $("marginPrice").value });
      $("marginOut").innerHTML = result.ok
        ? '<div class="result">صافي الربح: ' + result.profit + "<br>نسبة الهامش: " + result.marginPct + "%<br>نسبة الزيادة: " + result.markupPct + "%</div>"
        : '<div class="error">' + result.error + "</div>";
    });
    $("saveRatesBtn").addEventListener("click", function () {
      collectRates();
      saveRates();
      toast("تم حفظ أسعار الصرف محلياً");
    });
    $("fxBtn").addEventListener("click", function () {
      collectRates();
      var from = $("fxFrom").value;
      var to = $("fxTo").value;
      var result = StudioCalc.convert({
        amount: $("fxAmount").value,
        fromRate: state.rates[from],
        toRate: state.rates[to],
      });
      $("fxOut").innerHTML = result.ok
        ? '<div class="result">' + result.amount + " " + from + " = " + result.result + " " + to + "</div>"
        : '<div class="error">' + result.error + "</div>";
    });
    $("addLinkBtn").addEventListener("click", function () {
      var title = $("linkTitle").value.trim();
      var url = $("linkUrl").value.trim();
      if (!title || !/^https:\/\//i.test(url)) { toast("أدخل اسماً ورابطاً يبدأ بـ https://"); return; }
      state.links.push({ id: uid(), title: title, url: url });
      $("linkTitle").value = "";
      $("linkUrl").value = "";
      saveLinks();
      renderLinks();
    });
    $("linkList").addEventListener("click", function (event) {
      var up = event.target.dataset.up;
      var down = event.target.dataset.down;
      var unlink = event.target.dataset.unlink;
      if (up != null) {
        var i = Number(up);
        var tmp = state.links[i - 1];
        state.links[i - 1] = state.links[i];
        state.links[i] = tmp;
        saveLinks();
        renderLinks();
      }
      if (down != null) {
        var j = Number(down);
        var next = state.links[j + 1];
        state.links[j + 1] = state.links[j];
        state.links[j] = next;
        saveLinks();
        renderLinks();
      }
      if (unlink) {
        state.links = state.links.filter(function (link) { return link.id !== unlink; });
        saveLinks();
        renderLinks();
      }
    });
    $("exportBtn").addEventListener("click", function () {
      var payload = {
        version: VERSION,
        customPrompts: state.custom,
        pins: state.pins,
        links: state.links,
        rates: state.rates,
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "bin-shalan-studio-pwa-v6-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      toast("تم تصدير النسخة الاحتياطية");
    });
    $("importFile").addEventListener("change", function () {
      var file = $("importFile").files && $("importFile").files[0];
      if (!file) return;
      file.text().then(function (text) {
        var data = JSON.parse(text);
        if (Array.isArray(data.customPrompts)) state.custom = data.customPrompts;
        if (Array.isArray(data.pins)) state.pins = data.pins;
        if (Array.isArray(data.links)) state.links = data.links;
        if (data.rates && typeof data.rates === "object") state.rates = Object.assign(state.rates, data.rates);
        saveCustom(); savePins(); saveLinks(); saveRates();
        fillCurrencyControls();
        renderPrompts();
        renderLinks();
        toast("تم استيراد النسخة الاحتياطية");
      }).catch(function () { toast("ملف غير صالح"); });
    });
    function closeSearch() {
      $("searchOverlay").classList.remove("open");
      $("globalSearch").value = "";
    }
    $("searchBtn").addEventListener("click", function () {
      $("searchOverlay").classList.add("open");
      $("globalSearch").value = "";
      $("globalSearch").focus();
      renderSearch();
    });
    $("closeSearchBtn").addEventListener("click", closeSearch);
    $("searchOverlay").addEventListener("click", function (event) {
      if (event.target === $("searchOverlay")) closeSearch();
    });
    $("globalSearch").addEventListener("input", renderSearch);
    $("searchResults").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-search]");
      if (!btn) return;
      var item = $("searchResults")._results[Number(btn.dataset.search)];
      closeSearch();
      if (!item) return;
      if (item.action === "prompt") {
        setView("prompts");
        state.query = item.title;
        $("promptSearch").value = item.title;
        renderPrompts();
      } else if (item.action === "view") {
        setView(item.view);
      } else if (item.action === "link") {
        window.open(item.url, "_blank", "noopener,noreferrer");
      }
    });
    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        $("searchBtn").click();
      }
      if (event.key === "Escape") closeSearch();
    });
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
  }

  loadState();
  renderCategories();
  renderPrompts();
  renderLinks();
  fillCurrencyControls();
  bind();
  updateOnline();
  setupPwa();
})();
