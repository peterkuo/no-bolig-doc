# no-bolig-doc 專案知識庫

> 最後壓縮日期：2026-12-27
> 本檔為 `no-bolig-doc` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 為在挪威買房的自住／首購與外籍居民，提供一秒看懂 **Selveier（2.5% Dokumentavgift）與 Borettslag（0% 印花稅但含 fellesgjeld 共用債務）** 真實資金差異，以及 **Utlånsforskriften（2025 年 10% 自備款／90% LTV、5x 年收總負債上限、+3%／最低 7% 壓力測試）** 的零上傳離線試算工具。

### 🏛️ 不可動憲法原則
- **(A) 類地區限定標記與雙語豁免**：`data-region="NO"`；Beta 期提供 `[nb, en]` 雙語（不支援語系回退 `en`），`#language` 收進「？」頂端（R127），摘 `Beta` 轉正前必補齊 18 語系 UI。
- **法規透明度**：導出機器可讀 `LAW_META`（`region: 'NO'`, `taxYear: '2025-2026'`, `reviewDue: '2027-01-01'`）與 `Date.UTC()` 跨年黃條（過期仍開放試算），並於結果區與「？」雙處標註免責三要素（R130）。
- **零上傳隱私底線**：純本機運算，`#share` 只編碼數字參數於 URL `#s=` hash fragment，絕不傳送後端或記錄個資。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前必先在 AI 內部完成硬防線全綠 ⇄ 獨立唯讀評審團 2.1 雙端截圖複驗 ≥ 90 分閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- **2026-12-27｜Borettslag 的 `fellesgjeld` 同時計入 10% 自備款分母與 5x 負債分子**：依挪威 Utlånsforskriften § 7，合作社住宅雖免繳 2.5% *dokumentavgift*，但銀行計算 LTV 時分母為 `kjøpesum + fellesgjeld`，分子為 `banklån + fellesgjeld`，故最小現金自備款為 `10% × (kjøpesum + fellesgjeld) + tinglysing`，且 `fellesgjeld` 直接吃掉 5x 總負債額度。｜未來可擴充自訂 *felleskostnader*（月管理費）納入月收支明細。
- **2026-12-27｜Kartverket 2026 年登記規費口徑**：採 2026 年官方公告 `545 NOK / 件`（買賣契據 + 抵押設定共 2 件 = `1 090 kr`），預設開啟並收折於例外區可供關閉（若為無貸款現金買房可於選項取消或調整）。
- **2026-12-27｜手機 390px 並列比較表不橫向裁切策略**：在 `≤ 600px` 對 `.cmp-table` 啟用 `table-layout: fixed`（`40% / 30% / 30%`）與縮小字級至 `0.76rem`，使「項目 / Selveier / Borettslag」三欄完整並存於 `390px` 內而無須橫向捲動。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- **2026-12-27｜整數 NOK 運算與雙欄＋雙分頁佈局**：所有金額四捨五入為整數 NOK，確保 `bankLoanNeeded + equity === purchasePrice + omkostninger` 零尾差；桌機 `1280×800` 左右雙欄一屏比較，手機 `390×844` 以「Kalkulator（附即時戰報條）」＋「Sammenligning & Stresstest」雙分頁降低捲動比（`1.28` / `1.49`）。
- **2026-12-27｜新成屋例外預設收折（R132）**：*Nybygg*（2.5% 僅計 *tomteverdi* 土地價值）與利率壓力測試參數（預設 `5.25%` / `25 år`）收於 `<details id="exceptionsDetails">`，避免首屏干擾 80% 二手房買家（R203）。

### 踩坑與解法（防重踩）
- **2026-12-27｜R105 限縮 `@media screen` 誤致 `@media print` 外露 `[hidden]` 黃條**：本專案分頁切換用 `.is-active` 而非 `[hidden]`，將 `[hidden]` 限縮進 `@media screen` 反讓 `.year-banner { display: flex }` 在列印時蓋掉 `[hidden]`。解法：改回全域 `[hidden] { display: none !important; }`，同時 `@media print` 以 `#panelCalc, #panelCompare { display: block !important; }` 展開雙欄。`[promote:family]`
- **2026-12-27｜`site.js` `canApplyUpdate()` 殘留 `count` 參考與 `index.html` `#feedback` 靜態參數**：範本 `site.js` 預設寫 `count === 0`，替換為本專案試算邏輯時須改為 `typeof count === 'number' ? count === 0 : ...` 兼顧單元測試與實機；靜態 `#feedback` href 須維持 `?app=no-bolig-doc&amp;lang=en` 以符合 `verify.mjs` 正則（由 `app.js` 動態補 `v=`）。
- **2026-12-27｜`tools/directory-names.json` 禁用 `/` 與雙欄標籤高度錯位**：`directory-names.mjs` 禁止斜線 `/`，18 語簡稱統一用 `·` 或空白；左右並排 `.field-pair` 中單側若有動作膠囊（如 `Set 10% + costs`），須置於輸入框下方而非 label 列，避免兩側輸入框基線高低錯位。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- **2026-12-27｜不做個人敏感財務輸入明細或銀行 API 連線**：維持 100% 離線估算，不要求輸入身分證號、銀行帳戶或聯網查詢徵信，符合零上傳隱私底線。

## 📥 第四層：近期討論收件區（待壓縮）

（2026-12-27 初版定案已整理入一至三層，收件區已清空）
