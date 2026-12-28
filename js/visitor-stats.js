/**
 * 博客增强脚本：
 * 1. 首页底部右侧：随机展示 featured-images 文件夹中的图片（每次刷新切换）
 * 2. 访客统计上方：随机展示 quotes.txt（来自 quotes.org）中的一行名人名言（每次刷新切换）
 * 3. 访客统计：默认使用 Vercount (https://vercount.one)，无需注册即可使用
 */
(function () {
  "use strict";

  if (window.__visitorStatsInitialized) return;
  window.__visitorStatsInitialized = true;

  // 可选：额外统计后台配置（留空则仅启用 Vercount 前台计数）
  var ANALYTICS_CONFIG = {
    goatcounterSite: "",
    umamiWebsiteId: "",
    umamiScriptUrl: "https://cloud.umami.is/script.js",
    cloudflareToken: ""
  };

  function pickRandom(list) {
    if (!list || !list.length) return null;
    return list[Math.floor(Math.random() * list.length)];
  }

  // 1. 首页底部右侧无边框随机图片展示
  function initFeaturedImage() {
    var path = window.location.pathname || "";
    var isHome = path === "/" || path === "" || path.endsWith("/index.html");
    if (!isHome) return;

    var img = document.getElementById("featured-random-img");
    if (!img) {
      img = document.createElement("img");
      img.id = "featured-random-img";
      img.alt = "Featured Image";
      img.style.cssText =
        "position:fixed;right:20px;bottom:20px;max-width:220px;max-height:220px;" +
        "width:auto;height:auto;border:none;outline:none;box-shadow:none;" +
        "background:transparent;z-index:999;display:none;";
      document.body.appendChild(img);
    }

    fetch("/featured-images.json?t=" + Date.now())
      .then(function (res) {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then(function (images) {
        if (Array.isArray(images) && images.length > 0) {
          var chosen = pickRandom(images);
          if (chosen) {
            img.onload = function () {
              img.style.display = "block";
            };
            img.src = chosen.charAt(0) === "/" ? chosen : "/" + chosen;
          }
        }
      })
      .catch(function () {
        // 本地直接双击打开 HTML 或尚未生成 featured-images.json 时隐藏
        if (img && img.parentNode) {
          img.parentNode.removeChild(img);
        }
      });
  }

  // 2. 顶部标题下方：随机名言（按行读取 quotes.txt）
  function renderDailyQuote() {
    fetch("/quotes.txt?t=" + Date.now())
      .then(function (res) {
        if (!res.ok) throw new Error("not found");
        return res.text();
      })
      .then(function (text) {
        var lines = text
          .split(/\r?\n/)
          .map(function (line) {
            return line.replace(/^\*\s+/, "").trim();
          })
          .filter(function (line) {
            return line.length > 0 && line.charAt(0) !== "#";
          });

        var chosen = pickRandom(lines);
        if (!chosen) return;

        var quoteEl = document.getElementById("daily-quote");
        if (!quoteEl) {
          quoteEl = document.createElement("p");
          quoteEl.id = "daily-quote";
          quoteEl.className = "daily-quote";
          var titleEl =
            document.querySelector("#content header h1.title") ||
            document.querySelector("h1.title") ||
            document.querySelector("header");
          if (titleEl && titleEl.parentNode) {
            titleEl.parentNode.insertBefore(quoteEl, titleEl.nextSibling);
          } else {
            var fallback = document.getElementById("postamble") || document.body;
            fallback.insertBefore(quoteEl, fallback.firstChild);
          }
        }
        quoteEl.textContent = "“ " + chosen + " ”";
      })
      .catch(function () {
        // 无法读取 quotes.txt 时静默跳过
      });
  }

  // 3. 访客统计容器
  function renderStatsBar() {
    var postamble = document.getElementById("postamble") || document.body;
    if (!postamble) return;

    var statsEl = document.getElementById("visitor-stats");
    if (!statsEl) {
      statsEl = document.createElement("p");
      statsEl.id = "visitor-stats";
      statsEl.className = "visitor-stats";
      statsEl.innerHTML =
        '<span id="vercount_container_site_pv">本站总访问量 <strong id="vercount_value_site_pv">-</strong> 次</span>' +
        ' &nbsp;|&nbsp; ' +
        '<span id="vercount_container_site_uv">本站访客数 <strong id="vercount_value_site_uv">-</strong> 人次</span>' +
        ' &nbsp;|&nbsp; ' +
        '<span id="vercount_container_page_pv">本页阅读量 <strong id="vercount_value_page_pv">-</strong> 次</span>';
      postamble.appendChild(statsEl);
    }
  }

  function loadScript(src, attrs, onError) {
    var script = document.createElement("script");
    script.src = src;
    script.defer = true;
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        script.setAttribute(key, attrs[key]);
      });
    }
    if (typeof onError === "function") {
      script.onerror = onError;
    }
    (document.head || document.body).appendChild(script);
  }

  function init() {
    initFeaturedImage();
    renderDailyQuote();
    renderStatsBar();

    loadScript("https://events.vercount.one/js", null, function () {
      var el = document.getElementById("visitor-stats");
      if (el) {
        el.title = "统计服务暂时不可用或被浏览器拦截";
      }
    });

    if (ANALYTICS_CONFIG.goatcounterSite) {
      loadScript("//gc.zgo.at/count.js", {
        "data-goatcounter":
          "https://" + ANALYTICS_CONFIG.goatcounterSite + ".goatcounter.com/count"
      });
    }

    if (ANALYTICS_CONFIG.umamiWebsiteId) {
      loadScript(ANALYTICS_CONFIG.umamiScriptUrl, {
        "data-website-id": ANALYTICS_CONFIG.umamiWebsiteId
      });
    }

    if (ANALYTICS_CONFIG.cloudflareToken) {
      loadScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: ANALYTICS_CONFIG.cloudflareToken })
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
