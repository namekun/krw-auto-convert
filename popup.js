function fmt(v) {
  return v == null ? "–" : Math.round(v).toLocaleString("ko-KR") + "원";
}

function render(data) {
  const r = data && data.rates;
  if (r && r.KRW) {
    document.getElementById("usd").textContent = fmt(r.KRW); // base USD
    document.getElementById("jpy").textContent = r.JPY ? fmt((r.KRW / r.JPY) * 100) : "–";
    document.getElementById("eur").textContent = r.EUR ? fmt(r.KRW / r.EUR) : "–";
  }
  const u = document.getElementById("updated");
  u.textContent = data && data.updatedStr
    ? "기준 환율: " + data.updatedStr
    : (data && data.rates ? "기준 환율: 알 수 없음" : "환율 정보 없음");

  const c = document.getElementById("checked");
  if (data && data.fetchedAt) {
    c.textContent = "마지막 확인: " + relTime(data.fetchedAt) +
      " (" + new Date(data.fetchedAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) + ")";
  } else {
    c.textContent = "";
  }
}

function relTime(ts) {
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return "방금 전";
  const min = Math.floor(sec / 60);
  if (min < 60) return min + "분 전";
  const hr = Math.floor(min / 60);
  if (hr < 24) return hr + "시간 전";
  return Math.floor(hr / 24) + "일 전";
}

function loadToggle() {
  chrome.storage.local.get(["enabled"], (d) => {
    const on = d.enabled !== false;
    const cb = document.getElementById("toggle");
    cb.checked = on;
    document.getElementById("toggleLabel").textContent = on ? "켜짐" : "꺼짐";
  });
}

document.getElementById("toggle").addEventListener("change", (e) => {
  const on = e.target.checked;
  document.getElementById("toggleLabel").textContent = on ? "켜짐" : "꺼짐";
  chrome.storage.local.set({ enabled: on }, () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) chrome.tabs.reload(tabs[0].id);
    });
  });
});

document.getElementById("refresh").addEventListener("click", () => {
  const btn = document.getElementById("refresh");
  btn.textContent = "갱신 중…";
  btn.disabled = true;
  chrome.runtime.sendMessage("refresh", (resp) => {
    render(resp);
    btn.textContent = "환율 새로고침";
    btn.disabled = false;
  });
});

chrome.runtime.sendMessage("getRates", (resp) => {
  if (chrome.runtime.lastError) return;
  render(resp);
});
loadToggle();
