(function () {
  "use strict";

  /* ===== الوضع الفاتح / الداكن ===== */
  var root = document.documentElement;
  var KEY = "fe-theme";

  function savedTheme() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function saveTheme(t) {
    try { localStorage.setItem(KEY, t); } catch (e) { /* التخزين غير متاح */ }
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    var dark = theme === "dark";
    btn.setAttribute("aria-pressed", String(dark));
    btn.setAttribute("aria-label", dark ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن");
    var label = btn.querySelector(".theme-label");
    if (label) label.textContent = dark ? "فاتح" : "داكن";
  }

  /* الافتراضي فاتح، ويُحترم اختيار الزائر المحفوظ */
  var initial = savedTheme() || "light";

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(initial);

    document.getElementById("themeToggle").addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      saveTheme(next);
    });

    /* ===== المختبر التفاعلي ===== */
    var stage = document.getElementById("stage");
    if (!stage) return; /* هذه الصفحة بلا مختبر */
    var swCss = document.getElementById("swCss");
    var swJs = document.getElementById("swJs");
    var btn = document.getElementById("miniBtn");
    var count = document.getElementById("miniCount");
    var note = document.getElementById("labNote");
    var likes = 0;

    var notes = {
      "00": "HTML فقط: عنوان وفقرة وزر بلا أي تنسيق، والزر لا يفعل شيئًا.",
      "10": "أضفنا CSS: ألوان وخطوط وظل وحواف مدوّرة، لكن الزر ما زال لا يستجيب.",
      "01": "أضفنا JavaScript بدون CSS: الزر يعمل الآن، لكن الشكل بدائي.",
      "11": "الأدوات الثلاث معًا: هيكل واضح ومظهر جميل وتفاعل حقيقي."
    };

    function render() {
      var css = swCss.checked, js = swJs.checked;
      stage.classList.toggle("has-css", css);
      count.hidden = !(js && likes > 0);
      note.textContent = notes[(css ? "1" : "0") + (js ? "1" : "0")];
    }

    btn.addEventListener("click", function () {
      if (!swJs.checked) return; /* بدون JavaScript لا يحدث شيء */
      likes++;
      count.textContent = likes + " إعجاب";
      render();
    });

    swCss.addEventListener("change", render);
    swJs.addEventListener("change", render);
    render();
  });
})();

/* ===== التجربة التفاعلية: تعمل داخل iframe معزول ===== */
(function () {
  "use strict";

  var DEFAULTS = {
    html: '<h1>رحلة إلى الأقصر</h1>\n<p>ثلاثة أيام بين المعابد ووادي الملوك.</p>\n<button id="btn">أعجبني</button>\n<span id="count"></span>',
    css: 'body {\n  font-family: sans-serif;\n  background: #fff7e6;\n  text-align: center;\n  padding: 2rem;\n}\nh1 { color: #b4531a; }\nbutton {\n  background: #b4531a;\n  color: #fff;\n  border: 0;\n  border-radius: 999px;\n  padding: .6rem 1.4rem;\n  font-size: 1rem;\n  cursor: pointer;\n}',
    js: 'let likes = 0;\nconst btn = document.getElementById("btn");\nconst count = document.getElementById("count");\n\nbtn.addEventListener("click", () => {\n  likes++;\n  count.textContent = " " + likes + " إعجاب";\n});'
  };

  var NOTES = {
    "00": "HTML فقط: المحتوى موجود بتنسيق المتصفح الافتراضي، والزر لا يفعل شيئًا.",
    "10": "أضفت CSS: تغيّر الشكل بالكامل دون أن يتغير المحتوى، لكن الزر ما زال ساكنًا.",
    "01": "أضفت JavaScript بلا CSS: الزر يعمل الآن لكن الشكل افتراضي.",
    "11": "الأدوات الثلاث معًا: هيكل ومظهر وتفاعل."
  };

  document.addEventListener("DOMContentLoaded", function () {
    var frame = document.getElementById("pgFrame");
    if (!frame) return;

    var src = {
      html: document.getElementById("srcHtml"),
      css: document.getElementById("srcCss"),
      js: document.getElementById("srcJs")
    };
    var incCss = document.getElementById("incCss");
    var incJs = document.getElementById("incJs");
    var note = document.getElementById("pgNote");
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".pg-tabs [role=tab]"));
    var timer = null;
    var errorText = "";

    function fill() {
      src.html.value = DEFAULTS.html;
      src.css.value = DEFAULTS.css;
      src.js.value = DEFAULTS.js;
    }

    function stateKey() { return (incCss.checked ? "1" : "0") + (incJs.checked ? "1" : "0"); }

    function build() {
      var css = incCss.checked ? src.css.value.replace(/<\/style/gi, "<\\/style") : "";
      var js = incJs.checked ? src.js.value.replace(/<\/script/gi, "<\\/script") : "";
      /* ينقل أخطاء JavaScript إلى الموقع دون أن يلمس الإطار شيئًا منه */
      var reporter = "window.onerror=function(m){parent.postMessage({pgError:String(m)},'*')};";
      return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        "<style>" + css + "</style></head><body>" + src.html.value +
        "<script>" + reporter + "<\/script><script>" + js + "<\/script></body></html>";
    }

    function run() {
      errorText = "";
      frame.srcdoc = build();
      note.textContent = NOTES[stateKey()];
    }

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(run, 350);
    }

    window.addEventListener("message", function (e) {
      if (e.source !== frame.contentWindow || !e.data || !e.data.pgError) return;
      errorText = e.data.pgError;
      note.textContent = "حدث خطأ في JavaScript: " + errorText;
    });

    /* HTML وCSS يتحدّثان فورًا، أما JavaScript فيحتاج زر التشغيل حتى لا تعمل أسطر ناقصة أثناء الكتابة */
    src.html.addEventListener("input", schedule);
    src.css.addEventListener("input", function () { if (incCss.checked) schedule(); });
    src.js.addEventListener("input", function () {
      if (incJs.checked) note.textContent = "تغيّر كود JavaScript. اضغط «تشغيل الكود» لتجربته.";
    });

    incCss.addEventListener("change", run);
    incJs.addEventListener("change", run);
    document.getElementById("pgRun").addEventListener("click", run);
    document.getElementById("pgReset").addEventListener("click", function () {
      fill();
      incCss.checked = false;
      incJs.checked = false;
      run();
    });

    /* التبويبات */
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById("pane-" + t.dataset.pane).hidden = !on;
      });
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(tab); });
      tab.addEventListener("keydown", function (e) {
        var step = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0; /* الاتجاه معكوس في RTL */
        if (!step) return;
        var next = tabs[(i + step + tabs.length) % tabs.length];
        next.focus();
        select(next);
      });
    });

    fill();
    run();
  });
})();

/* ===== قائمة التنقل في الجوال ===== */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("menuBtn");
    var nav = document.getElementById("mainNav");
    if (!btn || !nav) return;

    function setOpen(open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    }
    btn.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    nav.addEventListener("click", function (e) { if (e.target.tagName === "A") setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  });
})();
