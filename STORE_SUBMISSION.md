# Chrome 웹스토어 제출 가이드

웹스토어 개발자 대시보드에 그대로 붙여넣을 수 있는 답변 모음. (이 파일은 확장 동작과 무관한 제출용 문서)

---

## 0. 사전 준비

- **개발자 등록비:** 일회성 $5 (Chrome Web Store 계정 등록).
- **개인정보처리방침 URL (필수):** 브로드 권한(`<all_urls>`)을 쓰므로 반드시 공개 URL 필요.
  - 가장 쉬운 방법: 이 저장소를 GitHub에 올린 뒤 **Settings → Pages** 활성화하고
    `PRIVACY.md`를 페이지로 노출하거나, raw 파일 URL 사용:
    `https://github.com/<아이디>/krw-auto-convert/blob/main/PRIVACY.md`
- **패키징:** 폴더를 zip으로 압축해 업로드. (`.git`, `STORE_SUBMISSION.md`, `README.md` 등은 빼도 됨)
  ```
  cd ~/Desktop/DEV/krw-auto-convert
  zip -r ../krw-auto-convert.zip . -x '.git/*' 'STORE_SUBMISSION.md'
  ```

---

## 1. Single Purpose (단일 목적) — 필수 기재

> This extension has a single purpose: to automatically display an approximate
> South-Korean-Won (KRW) equivalent next to foreign-currency prices on any
> website the user visits, helping the user understand overseas prices.

(국문)
> 이 확장의 단일 목적은, 사용자가 방문하는 웹사이트의 외화 가격 옆에 원화(KRW)
> 환산 근삿값을 자동으로 표시하여 해외 가격을 쉽게 파악하도록 돕는 것입니다.

---

## 2. 권한 정당화 (Permission justifications) — 각 항목 입력란에 기재

**storage**
> Used to cache fetched exchange rates and the user's on/off preference locally
> on the device. No personal data is stored.

**alarms**
> Used to schedule a background refresh of exchange rates roughly every 12 hours
> so conversions stay reasonably current without user action.

**Host permission — `https://open.er-api.com/*`**
> The extension fetches current exchange rates from ExchangeRate-API's open
> endpoint. No user data or page content is sent; only currency rates are received.

**Broad host / content-script access — `<all_urls>` (가장 중점 심사 항목)**
> Foreign-currency prices can appear on any shopping or content website, and the
> extension cannot know in advance which domains a user will visit. To fulfil its
> single purpose (annotating prices everywhere automatically, with no per-site
> setup), the content script must be able to run on all sites. The script only
> reads page text locally to detect price strings and appends a KRW annotation;
> it never transmits page content anywhere.

**Remote code 사용 여부:** **No.** 원격 자바스크립트를 로드/실행하지 않음.
환율 JSON 데이터를 받아올 뿐이며 이는 원격 코드가 아님.

---

## 3. Data usage / Privacy practices (데이터 사용 공시) — 체크 항목

수집하는 사용자 데이터 카테고리: **없음 (아무것도 체크하지 않음)**
- Personally identifiable information — ❌
- Health / Financial / Authentication / Personal communications — ❌
- Location / Web history / User activity — ❌
- Website content — ❌ (페이지 텍스트를 읽지만 로컬 처리만 하고 수집·전송하지 않음)

아래 3개 인증(certification)에 모두 **동의(체크):**
- [x] 승인된 용도 외에 제3자에게 사용자 데이터를 **판매/이전하지 않음**
- [x] 확장의 단일 목적과 **무관한 용도로 데이터를 사용/이전하지 않음**
- [x] 신용도 판단/대출 목적으로 데이터를 **사용/이전하지 않음**

**개인정보처리방침 URL:** (위 0번에서 만든 PRIVACY 공개 URL 입력)

---

## 4. 스토어 등록정보 (Listing) 추천 문구

- **이름:** 원화 자동 변환 (KRW Auto Convert)
- **요약(132자 이내):**
  > 해외 사이트의 외화 가격 옆에 원화(KRW) 환산값을 자동으로 표시합니다. 설정 없이 설치만 하면 바로 동작.
- **카테고리:** Shopping
- **언어:** 한국어
- **상세 설명:** README.md 의 "특징"·"동작 방식"·"한계" 섹션을 다듬어 사용.
  마지막에 데이터 출처 표기 포함:
  > 환율 데이터: Rates By Exchange Rate API (exchangerate-api.com)

---

## 5. 그래픽 자료 (필수/권장)

- **스크린샷:** 최소 1장 필수. 1280×800 또는 640×400 PNG/JPG.
  실제 쇼핑몰에서 `$30 (≈42,000원)`처럼 변환된 화면 캡처 권장.
- **아이콘:** 128×128 (저장소의 `icon128.png` 사용 가능, 다만 스토어용으로
  더 다듬은 디자인 권장).
- **작은 프로모 타일(선택):** 440×280.

---

## 6. 심사 시 주의점 (이 확장 특이사항)

1. **`<all_urls>` + `all_frames:true`** 는 브로드 권한이라 심사가 느려질 수 있음.
   - 만약 반려되면, iframe 변환이 꼭 필요하지 않은 경우 `manifest.json`에서
     `"all_frames": true` 를 제거해 상위 프레임만 대상으로 좁히면 통과 가능성↑.
2. **환율 데이터 면책 문구**를 상세 설명에 넣을 것: "표시되는 원화 값은 참고용
   근삿값이며 실제 거래/금융 데이터 용도가 아님."
3. **출처 표기**는 이미 팝업에 포함됨(약관 준수). 제거하지 말 것.
