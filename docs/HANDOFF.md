# no-bolig-doc 接手紀錄

## 專案定位與地區標記
- **產品名稱**：NO Dokumentavgift & 5x DTI（中文：挪威買房印花稅與 5x DTI）
- **Slug / Repo**：`no-bolig-doc` / `peterkuo/no-bolig-doc`（**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`NO`**（`<html data-region="NO">`，公開清單標記 `data-region="NO"`）。
- **語系政策**：Beta 期產品內文 UI 提供 `nb`（Norsk bokmål，涵蓋 `nb`/`nn`/`no`）+ `en`（English，其餘首選語系依 `languages.md` 回退 `en`）；`#language` 依 R127 收進「？」頂端。`tools/directory-names.json` 已填齊全 18 語系簡短名稱並附挪威地區標示（轉正式版前補齊 18 語系 UI）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 核心功能與合規要點
- **Selveier vs Borettslag 買房印花稅試算（`calc.js`）**：
  - **Selveier（產權獨立屋／公寓）**：2.5% *Dokumentavgift*（整數 NOK 四捨五入），另收摺疊例外開關「Nybygg 新成屋僅依土地持份 *tomteverdi* 計稅」與 Kartverket 2026 年規費 `2 × 545 kr = 1 090 kr`（`skjøte + pantedokument`）。
  - **Borettslag（合作社住宅）**：0% *Dokumentavgift*，並將 *fellesgjeld*（共用債務）併入房產總價計算 10% 自備款／90% LTV 與 5x 總負債上限，即時顯示節省印花稅額。
- **2025–2026 Utlånsforskriften 檢核**：
  - **10% 自備款／90% LTV（2025 新制）**：檢核現金自備款是否覆蓋 `10% × 總價 + 購買規費（omkostninger）`。
  - **5x 總負債上限（Gjeldsgrad）**：合計新房貸、*fellesgjeld* 與既有學貸／車貸／信用卡額度，對比 `5 × 年總收入` 並算出雙重瓶頸下之**最高可負擔買價（Maks kjøpesum）**。
  - **+3% / 最低 7.0% 利率壓力測試**：即時試算現行利率與壓力測試利率之月付年金差異。
- **雙導流與輸出**：
  - `#moreApps` 固定置於「？」彈窗底部（`#feedback` 旁），指向 `https://peterkuo.github.io/webApps/`；主頁無該連結（R110）。
  - `#share` 依 R053 置於結果對比操作列，附 `#s=` 隱私 hash 狀態與 `navigator.share`／剪貼簿雙重回退；另備複製摘要與 A4 列印／PDF（`@media print` 強制展開雙欄且嚴格隱藏 `[hidden]` 黃條）。
  - `LAW_META`（`reviewDue: '2027-01-01'`）搭配 `Date.UTC()` 自動偵測跨年度並顯示低調黃條（仍開放試算），結果區與「？」均具免責三要素（R130）。

## 預覽編號、測試與硬防線結果（2026-12-27）
- `node tools/icons.mjs`：PASS（產出 180 / 192 / 512 客製挪威屋頂＋文書印章 PNG）
- `node tools/prepare-preview.mjs`：PASS（`v001`，同步產出 `offline.html`）
- `node --test tools/verify.mjs`：**20/20 PASS**（含 `LAW_META`、`Date.UTC` 跨年邊界、Selveier 2.5% / Borettslag 0% + `fellesgjeld`、整數 NOK 零尾差守恆、Nybygg 例外、+3%/min 7% 壓力測試、`nb`+`en` 回退、18 語 `directory-names.json`、SW 與離線白名單）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs no-bolig-doc --strict`：**PASS（0 error, 0 warn）**
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs no-bolig-doc`：**PASS（8/8 gates）**
- **獨立唯讀「評審團 2.1」實機雙端截圖複驗**：**93 / 100（`PASS`，0 P0 / 0 P1）**，R105 / R110 / R099 / R053 / R127 / R130 / R170 / R203 全綠通過；桌機 `1280×800` `shRatio=1.06`（頂列 `44px`）、手機 `390×844` `shRatio=1.28` / `1.49`（頂列單行 `44px`、零溢位）。

## 公開清單 18 語系一句話簡介草稿（R040）
- `en`: Compare Norway Selveier 2.5% stamp duty vs Borettslag 0% + fellesgjeld, 10% equity, and 5x DTI offline.
- `zh-TW`: 比較挪威 Selveier 2.5% 印花稅與 Borettslag 免稅及共用債務，離線試算 10% 自備款與 5x 負債上限。
- `zh-CN`: 对比挪威 Selveier 2.5% 印花税与 Borettslag 免税及共有债务，离线试算 10% 首付与 5x 负债上限。
- `ja`: ノルウェーのSelveier 2.5%印紙税とBorettslag免税・共有負債を比較し、自己資金10%と年収5倍上限をオフライン試算。
- `ko`: 노르웨이 Selveier 2.5% 인지세와 Borettslag 면세·공동부채를 비교하고 자기자본 10%와 5배 DTI를 오프라인 계산.
- `es`: Compara el impuesto del 2,5% (Selveier) frente a Borettslag 0% y deuda común, 10% de entrada y límite 5x DTI en Noruega.
- `pt`: Compare imposto de 2,5% (Selveier) vs Borettslag 0% + dívida comum, entrada de 10% e limite 5x DTI na Noruega.
- `fr`: Comparez les droits de 2,5 % (Selveier) au Borettslag 0 % + dette commune, apport de 10 % et plafond 5x DTI en Norvège.
- `de`: Vergleiche Norwegens 2,5 % Dokumentavgift (Selveier) vs. Borettslag 0 % + Fellesgjeld, 10 % Eigenkapital & 5x-DTI offline.
- `it`: Confronta imposta 2,5% (Selveier) e Borettslag 0% + fellesgjeld, anticipo 10% e limite 5x DTI in Norvegia offline.
- `ru`: Сравните пошлину 2,5% (Selveier) и Borettslag 0% с общим долгом, взнос 10% и лимит 5x DTI в Норвегии офлайн.
- `tr`: Norveç'te Selveier %2,5 damga vergisi ile Borettslag %0 + ortak borcu, %10 peşinatı ve 5x DTI sınırını çevrimdışı karşılaştırın.
- `ar`: قارن رسوم Selveier 2.5% مقابل Borettslag 0% والدين المشترك وحد 10% والتمويل 5x في النرويج دون اتصال.
- `hi`: नॉर्वे में Selveier 2.5% स्टाम्प शुल्क बनाम Borettslag 0% + साझा कर्ज, 10% इक्विटी और 5x DTI की ऑफ़लाइन गणना करें।
- `bn`: নরওয়েতে Selveier 2.5% স্ট্যাম্প ফি বনাম Borettslag 0% + যৌথ ঋণ, 10% ইকুইটি এবং 5x DTI অফলাইনে হিসাব করুন।
- `id`: Bandingkan bea 2,5% Selveier vs Borettslag 0% + utang bersama, DP 10%, dan batas utang 5x DTI Norwegia secara luring.
- `vi`: So sánh thuế trước bạ 2,5% Selveier với Borettslag 0% + nợ chung, vốn tự có 10% và trần nợ 5x tại Na Uy ngoại tuyến.
- `th`: เทียบอากร 2.5% Selveier กับ Borettslag 0% + หนี้ส่วนกลาง เงินดาวน์ 10% และเพดานหนี้ 5 เท่าของนอร์เวย์แบบออฟไลน์

## GitHub 儲存庫與發布狀態（GH 單線解耦）
- **本機 Git**：已完成 `main` 分支乾淨本機提交（`v001 · Beta`）。
- **待辦（交 GH 發布員）**：**待 GH 發布員統一建倉（`peterkuo/no-bolig-doc`，Public）、推送 `main`、啟用 GitHub Pages（`main` `/` 根目錄）與投遞 `directory-queue`（標註 `data-region="NO"`、`Beta` 標籤）**。
- **Local 測試清單**：已透過 `catalog.mjs --add no-bolig-doc "NO Dokumentavgift & 5x DTI"` 登記。
- **下一步（轉正式版前）**：補齊全 18 語系 UI（`locales.js`）並執行 5 角色黑盒假人驗貨（`PERSONA-QA.md`）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T16:08:18.768Z
- **GitHub 儲存庫**：https://github.com/peterkuo/no-bolig-doc（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/no-bolig-doc/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs no-bolig-doc --sync --queue` 投遞至 `webApps` 待合批收錄。
