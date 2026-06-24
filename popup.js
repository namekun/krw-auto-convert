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
    ? "기준: " + data.updatedStr
    : (data && data.fetchedAt ? "갱신: " + new Date(data.fetchedAt).toLocaleString("ko-KR") : "환율 정보 없음");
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
