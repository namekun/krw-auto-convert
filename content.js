(() => {
  "use strict";

  let RATES = null;
  let BASE = "USD";
  let started = false;

  // ---- 통화 매핑 -----------------------------------------------------------
  // 기호 -> ISO 코드
  const SYMBOL = {
    "US$": "USD", "CA$": "CAD", "A$": "AUD", "NZ$": "NZD",
    "HK$": "HKD", "NT$": "TWD", "S$": "SGD", "R$": "BRL",
    "$": "USD", "€": "EUR", "£": "GBP", "¥": "JPY", "₩": "KRW",
    "₹": "INR", "₽": "RUB", "฿": "THB", "₫": "VND", "₪": "ILS",
    "₱": "PHP", "CHF": "CHF"
  };

  function normIso(code) {
    code = code.toUpperCase();
    if (code === "RMB") return "CNY";
    return code;
  }

  // ---- 정규식 --------------------------------------------------------------
  // 천단위 구분(쉼표/점/공백) + 소수점 처리
  const NUM = "\\d{1,3}(?:[.,\\u00A0\\u202F ]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?";
  const SYM_PRE = "US\\$|CA\\$|A\\$|NZ\\$|HK\\$|NT\\$|S\\$|R\\$|CHF|\\$|€|£|¥|₩|₹|₽|฿|₫|₪|₱";
  const SYM_POST = "€|£";
  const ISO = "USD|EUR|GBP|JPY|CNY|RMB|AUD|CAD|CHF|HKD|SGD|SEK|NOK|DKK|PLN|THB|INR|RUB|BRL|MXN|TWD|VND|PHP|IDR|MYR|NZD|ZAR|TRY|AED|SAR|ILS|CZK|HUF";

  const RE = new RegExp(
    `(?<sympre>${SYM_PRE})\\s?(?<n1>${NUM})` +
    `|(?<n2>${NUM})\\s?(?<sympost>${SYM_POST})` +
    `|(?<isopre>${ISO})\\s?(?<n3>${NUM})\\b` +
    `|(?<n4>${NUM})\\s?(?<isopost>${ISO})\\b`,
    "g"
  );

  function resolveMatch(m) {
    const g = m.groups;
    if (g.sympre != null) return { cur: SYMBOL[g.sympre], numStr: g.n1 };
    if (g.sympost != null) return { cur: SYMBOL[g.sympost], numStr: g.n2 };
    if (g.isopre != null) return { cur: normIso(g.isopre), numStr: g.n3 };
    if (g.isopost != null) return { cur: normIso(g.isopost), numStr: g.n4 };
    return { cur: null, numStr: null };
  }

  // ---- 숫자 파싱 -----------------------------------------------------------
  function parseAmount(s) {
    s = s.replace(/[\u00A0\u202F\s]/g, "");
    const hasComma = s.includes(",");
    const hasDot = s.includes(".");
    if (hasComma && hasDot) {
      if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
        s = s.replace(/\./g, "").replace(",", ".");
      } else {
        s = s.replace(/,/g, "");
      }
    } else if (hasComma) {
      const parts = s.split(",");
      if (parts.length === 2 && parts[1].length !== 3) {
        s = parts[0] + "." + parts[1];
      } else {
        s = s.replace(/,/g, "");
      }
    } else if (hasDot) {
      const parts = s.split(".");
      if (parts.length > 2) {
        s = s.replace(/\./g, ""); // 1.234.567 형태 천단위
      } else if (parts[1] && parts[1].length === 3 && parts[0].length <= 3) {
        // 1.234 -> 천단위로 간주 (유럽식)
        s = s.replace(/\./g, "");
      }
    }
    const n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  // ---- 환산 ----------------------------------------------------------------
  function toKRW(amount, cur) {
    if (!RATES || cur === "KRW") return null;
    const rC = cur === BASE ? 1 : RATES[cur];
    const rK = RATES.KRW;
    if (!rC || !rK) return null;
    return (amount * rK) / rC;
  }

  function fmtKRW(v) {
    let n = Math.round(v);
    if (n >= 100) n = Math.round(n / 10) * 10; // 100원 이상은 10원 단위 반올림
    return n.toLocaleString("ko-KR");
  }

  // ---- DOM 처리 ------------------------------------------------------------
  const ANNOT_CLASS = "krw-conv-annot";
  const SKIP_TAGS = new Set([
    "SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT",
    "OPTION", "CODE", "PRE", "KBD", "SAMP"
  ]);
  const processed = new WeakSet();

  function shouldSkip(node) {
    let el = node.parentElement;
    while (el) {
      if (SKIP_TAGS.has(el.tagName)) return true;
      if (el.isContentEditable) return true;
      if (el.classList && el.classList.contains(ANNOT_CLASS)) return true;
      el = el.parentElement;
    }
    return false;
  }

  function processTextNode(node) {
    if (processed.has(node)) return;
    const text = node.nodeValue;
    if (!text || text.length < 2 || !/\d/.test(text)) return;
    if (shouldSkip(node)) return;

    RE.lastIndex = 0;
    let m;
    const hits = [];
    while ((m = RE.exec(text)) !== null) {
      const { cur, numStr } = resolveMatch(m);
      if (!cur || cur === "KRW") continue;
      const amount = parseAmount(numStr);
      if (amount == null || amount <= 0) continue;
      const krw = toKRW(amount, cur);
      if (krw == null) continue;
      hits.push({ index: m.index, length: m[0].length, krw });
    }

    processed.add(node);
    if (!hits.length) return;

    const frag = document.createDocumentFragment();
    let last = 0;
    for (const h of hits) {
      const before = document.createTextNode(text.slice(last, h.index + h.length));
      processed.add(before);
      frag.appendChild(before);

      const span = document.createElement("span");
      span.className = ANNOT_CLASS;
      span.textContent = " (≈" + fmtKRW(h.krw) + "원)";
      span.style.cssText =
        "color:#0a7d2c;font-weight:600;white-space:nowrap;font-size:0.92em;";
      frag.appendChild(span);
      last = h.index + h.length;
    }
    const tail = document.createTextNode(text.slice(last));
    processed.add(tail);
    frag.appendChild(tail);

    node.parentNode.replaceChild(frag, node);
  }

  function scan(root) {
    if (!RATES || !root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        return n.nodeValue && /\d/.test(n.nodeValue)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);
    for (const node of nodes) processTextNode(node);
  }

  let observer = null;
  function startObserver() {
    observer = new MutationObserver((muts) => {
      if (!RATES) return;
      for (const mut of muts) {
        for (const node of mut.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            processTextNode(node);
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.classList && node.classList.contains(ANNOT_CLASS)) continue;
            scan(node);
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function run() {
    if (started || !RATES || !document.body) return;
    started = true;
    scan(document.body);
    startObserver();
  }

  // ---- 초기화 --------------------------------------------------------------
  chrome.storage.local.get(["rates", "base", "enabled"], (data) => {
    if (data.enabled === false) return; // 사용자가 끔
    if (data.rates) {
      RATES = data.rates;
      BASE = data.base || "USD";
      run();
    } else {
      chrome.runtime.sendMessage("getRates", (resp) => {
        if (chrome.runtime.lastError) return;
        if (resp && resp.rates) {
          RATES = resp.rates;
          BASE = resp.base || "USD";
          run();
        }
      });
    }
  });

  // 환율이 나중에 도착하면 그때 적용
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.rates && changes.rates.newValue && !started) {
      RATES = changes.rates.newValue;
      run();
    }
  });
})();
