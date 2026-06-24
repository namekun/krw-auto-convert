// 환율 데이터를 가져와 chrome.storage.local 에 캐시한다.
// 기준 통화는 USD. rates = { USD:1, KRW:1380, EUR:0.92, ... } (1 USD 당 각 통화 값)

const API = "https://open.er-api.com/v6/latest/USD";
const REFRESH_MINUTES = 12 * 60; // 12시간마다

async function refreshRates() {
  try {
    const res = await fetch(API, { cache: "no-store" });
    const data = await res.json();
    if (data && data.result === "success" && data.rates && data.rates.KRW) {
      await chrome.storage.local.set({
        rates: data.rates,
        base: "USD",
        fetchedAt: Date.now(),
        updatedStr: data.time_last_update_utc || ""
      });
      return true;
    }
  } catch (e) {
    // 네트워크 실패 시 기존 캐시 유지
    console.warn("[KRW] rate refresh failed:", e);
  }
  return false;
}

chrome.runtime.onInstalled.addListener(() => {
  refreshRates();
  chrome.alarms.create("krw-refresh", { periodInMinutes: REFRESH_MINUTES });
});

chrome.runtime.onStartup.addListener(() => {
  refreshRates();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "krw-refresh") refreshRates();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg === "getRates") {
    chrome.storage.local.get(["rates", "base", "fetchedAt", "updatedStr"]).then(async (data) => {
      if (!data.rates) {
        await refreshRates();
        data = await chrome.storage.local.get(["rates", "base", "fetchedAt", "updatedStr"]);
      }
      sendResponse(data);
    });
    return true; // async
  }
  if (msg === "refresh") {
    refreshRates().then(async (ok) => {
      const data = await chrome.storage.local.get(["rates", "base", "fetchedAt", "updatedStr"]);
      sendResponse({ ok, ...data });
    });
    return true; // async
  }
});
