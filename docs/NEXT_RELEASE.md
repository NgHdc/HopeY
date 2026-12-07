# Kế hoạch bản 0.10.0 · Lệ làng

> Viết 2026-12-04, ngay sau khi phát hành 0.9.0 · Xóm lạ (tag `v0.9.0`, `main` = `9ec2751`). Người dùng đã chơi thử 0.9 và thấy ổn.
> Phiên Claude mới đọc file này trước tiên (prompt ở cuối). Thiết kế: `docs/XOM_LA.md` phần C, I.7. Lộ trình: `docs/ROADMAP.md`.
> Kế hoạch 0.9.0 cũ: xem `git show v0.9.0:docs/NEXT_RELEASE.md`.

## Tình trạng
- 2026-12-04: viết kế hoạch, giao việc Codex (U15) và Agy (A19, G11).
- 2026-12-04: **X6a + X6b xong** (`src/core/customs.js`, móc lệ trong `rules.js`, action `claim`, `viewFor` giấu, SCHEMA 5 + migrate, PROTOCOL 7, `tests/customs.test.mjs` 11 test, `tools/customs-freq.mjs`). Đặc tả mục 3 đã chỉnh theo số đo. `npm test` 124/124. Bot chưa biết trình làng nên Nash lệch về Địa chủ 100%: **việc tiếp theo X6c**.
- 2026-12-07: X6c đang làm. Thưởng trình làng hạ còn +2 uy tín và nửa quỹ (thưởng +5 cả quỹ làm Thám tử thắng 46–56%). Bot né lệ xấu đã lộ. Kế hoạch mục 4 viết lại chi tiết; giao U15, U16 (Codex), A19, G12 (Agy).
- 2026-12-07: **X6c xong.** Bot né lệ xấu đã lộ hoặc tự đoán ra; mọi kiểu cùng mức suy luận và tiền dự phòng khi trình làng; phạt đoán sai 80. Cổng 1 000 ván: Địa chủ 30,9% · Liều 39,9% · Thám tử 36,6% · Ngẫu nhiên 7,0%. Nash (60 ván/tổ hợp): xóm trộn đều 25,4/25,4/24,2%, lệch tối đa 0,8%; cân bằng nghiêng về Liều (người lệch thắng 18–20%). Liều sát ngưỡng 40%: theo dõi khi chơi thật. A19 xong (`e505fbf`), Codex đang làm U15.
- 2026-12-07: merge `agy/assets` (G11, A19, G12) `2bb9a39` và `codex/art-pipeline` (U15, U16) `890a511`. **K4 + K5 + K6 xong** `2582e6b` (130 test + render 19 xanh). **Chưa kiểm bằng trình duyệt**: cần server dev (hỏi người dùng). Tiếp theo: kiểm hình 1440/390, rồi T2 e2e.
- 2026-12-07: **Đã phát hành v0.10.0** (main `f12f140`, live đã kiểm). T2 e2e xanh; con dấu dùng dải A19. Việc treo: A18 màu cho người mù màu (0.11), theo dõi Liều ~40% khi chơi thật.

## 1. Đang ở đâu

| Thứ | Trạng thái |
|---|---|
| Bản chính | **0.9.0** (tag `v0.9.0`), PROTOCOL 6, SCHEMA 4 |
| Xóm lạ có sẵn | bàn xáo + sương, chọn cách đi, 12 vòng uy tín, 3 trò hội làng chọn kín, bot 4 kiểu, `tools/balance.mjs` |
| Chỗ đã chừa cho lệ | `prestige()` đã có `rules: 5 * S.xl.claims[k]`; `content/xomla.json` có `customs` (8 lệ: id, tên, lời gợi ý) |
| Chờ người dùng | A18 màu quận cho mù màu (để 0.11 Mọi màn hình), P7 TURN (khóa Metered), P2 chuyển chủ phòng |
| Đổi số lộ trình | Lệ làng là tính năng mới nên thành **0.10.0** (trước ghi 0.9.x). Mọi màn hình → 0.11, Có hồn → 0.12, Beta → 0.13 |

## 2. Mục tiêu 0.10.0

**Ván Xóm lạ có 3 lệ làng ẩn: lệ ứng nghiệm thì cả bàn thấy tên lệ, ai bị, hệ quả, nhưng không thấy vì sao. Người chơi ghi sổ tay, trình làng để đoán, ẵm quỹ đình.** Gài lệ mới (C4) để bản sau.

**Xong khi (cổng phát hành):**
1. Giả lập 1 000 ván: mỗi lệ ứng nghiệm trung bình **4–8 lần/ván**; không kiểu bot nào thắng quá 40%; Thám tử (biết đoán lệ) thắng ≥ 20%.
2. `viewFor` không lộ điều kiện của lệ chưa trình làng, cũng không lộ nội dung lần đoán sai.
3. Trình làng chạy online (1 chủ + 2 khách) và trên một máy.
4. `npm test`, test render, `npm run e2e` xanh, có e2e trình làng.
5. Người dùng chơi thử `/next/` 2 máy, có mic.

## 3. Đặc tả lệ (để 3 agent dùng chung id)

Mỗi lệ = **sự kiện** (KHI) × **điều kiện** (MÀ) × **hệ quả** (THÌ). Một ván rút 3 trong 8 mẫu theo seed (ít nhất 2 lệ gắn với lựa chọn của người chơi, ít nhất 1 lệ tốt, 1 lệ xấu). Mẫu nào có nhiều biến thể thì điều kiện thật rút theo seed. Nguồn sự thật: `src/core/customs.js`.

**Sự kiện** (`ev`, 8): `buy` mua đất · `build` xây nhà · `rent` trả tiền thuê · `land` dừng ở ô · `start` qua Xuất phát · `card` rút thẻ · `bail` ra tù · `fest` mở hội làng.

**Điều kiện** (`cond`, 19, danh sách trình làng = tất cả): `round100` tiền còn lại tròn trăm · `round50` tiền tận cùng 50 · `oddRound` vòng lẻ · `evenRound` vòng chẵn · `doubles` xúc xắc ra đôi · `low3` tổng xúc xắc ≤ 3 · `low4` tổng ≤ 4 · `high10` tổng ≥ 10 · `high11` tổng ≥ 11 · `shared` có người khác cùng ô · `alone` ô không có ai khác · `poorest` nghèo nhất bàn · `belowAvg` tài sản dưới trung bình bàn · `richest` giàu nhất bàn · `lead2` hơn mọi người ≥ 2 nhà · `initial3` giữ 3 ô cùng chữ cái đầu · `own5` giữ ≥ 5 ô · `under500` tiền mặt dưới 500 · `over1500` tiền mặt trên 1 500.

Đã đo bằng `node tools/customs-freq.mjs` (bot 4 kiểu, 150 ván mỗi biến thể): mọi biến thể nằm trong 4–8 lần/ván. Bot chỉ xây ~1 lần/ván và qua Xuất phát ~4 lần/ván, nên không lệ nào gắn với `build`/`start` (hai sự kiện đó chỉ còn làm mồi trong danh sách đoán).

| Mẫu (`id` trong `content/xomla.json`) | Sự kiện | Điều kiện (biến thể) | Lần/ván | Hệ quả | Loại |
|---|---|---|---|---|---|
| `si_dien` | buy | under500 | 4,4 | nộp quỹ 50 | xấu, tránh được |
| `khao_lang` | land | over1500 | 6,4 | trả mỗi người 20 | xấu, tránh được (tiêu bớt tiền) |
| `toi_lua_tat_den` | land | shared | 4,3 | người dừng và người đứng đó mỗi người +30 | tốt, may rủi |
| `dat_lanh_chim_dau` | rent | belowAvg | 4,6 | mỗi người biếu 20 | tốt, kéo người thua |
| `bao_phuong` | rent | evenRound | 4,3 | nộp quỹ 50 | xấu, may rủi |
| `trau_cham` | land | low3 / high11 | 5,2 / 4,6 | được đổ thêm | tốt, may rủi |
| `phep_vua` | buy | richest / own5 | 7,1 / 6,5 | mất 10% tiền mặt vào quỹ | xấu, kìm người dẫn |
| `to_truong` | land | initial3 | 4,9 | mỗi người nộp 10 cho người đó | tốt, chủ động |

- **Quỹ đình** `S.xl.fund`: tiền phạt lệ + tiền đoán sai.
- **Trình làng** (action `{type:'claim', id, ev, cond}`, trong lượt mình, phase `roll` hoặc `end`, cần ≥ 80 tiền mặt, tối đa 1 lần/lượt): đúng → lệ vào hương ước (cả bàn thấy đủ), ẵm **nửa** quỹ (`XL_TUNE.claimPot`), +2 uy tín (`XL_TUNE.claimPrestige`, `S.xl.claims[k]++`), thành chủ lệ (tiền phạt lệ đó về sau vào túi họ). Sai → nộp 80 vào quỹ, cả bàn chỉ thấy "sai".
- **Sổ tay**: mỗi lần ứng nghiệm, engine ghi bối cảnh công khai vào `S.xl.notes[id]`: vòng, ai, ô, xúc xắc, tiền trước/sau, ai cùng ô. Giả thuyết người chơi đánh dấu chỉ lưu trên máy họ (localStorage).
- **Sự kiện** gửi UI: `{type:'custom', id, seat, fx}`; `{type:'claim', seat, ok, id?}`.
- `viewFor`: lệ chưa trình làng chỉ gửi `{id, owner: null, known: false}` + notes, không gửi `ev/cond`. Lệ trong hương ước gửi đủ.

## 4. Việc (chi tiết)

Ký hiệu: ✅ xong · 🔨 đang làm · ☐ chưa làm. Mỗi việc có **đầu vào** (cần gì trước), **file** (chỉ được sửa những file này), **làm gì**, **xong khi**.

### 4.0 Hợp đồng dữ liệu (cả 3 agent dùng chung, không ai tự đổi)

UI chỉ đọc những thứ sau, không tự tính luật:

```js
// S.xl (máy khách nhận qua viewFor)
S.xl.customs = [{ id, owner, known, cond? }]   // cond chỉ có khi known = true
S.xl.notes   = { [id]: [{ r, seat, i, dice: [a, b], before, after, with: [seat…] }] } // tối đa 24 dòng/lệ
S.xl.fund    = 0                               // quỹ đình
S.xl.claimed = false                           // người đang tới lượt đã trình làng lượt này chưa
S.xl.claims  = [0, 0, 0]                       // số lệ trình làng đúng của từng ghế
// Trình làng được khi: lượt mình, S.phase ∈ CLAIM_PHASES ('roll' | 'end'), !S.xl.claimed, tiền ≥ XL_TUNE.claimFine (80)
// Action:  { type: 'claim', id, ev, cond }
// Sự kiện: { type: 'custom', id, seat, fx }      → banner "Lệ … ứng nghiệm"
//          { type: 'claim', seat, ok: false }     → dấu SAI (không có id, không có nội dung đã đoán)
//          { type: 'claim', seat, ok: true, id, pot } → dấu ĐÚNG, quỹ bay về người đoán
```

Chữ: `content/xomla.json` → `customEvents` (8), `customConds` (19), `customs[].name/hint/fire[3]`, `claim.ok[4]`, `claim.wrong[4]` (G11, đã có trên `agy/assets` `64333d3`).
Tên lệ và id sự kiện/điều kiện: `src/core/customs.js` (`CUSTOMS`, `CUSTOM_EVENTS`, `CUSTOM_CONDS`).

### 4.1 Claude (engine, ghép)

| Mã | Đầu vào | Làm gì | Xong khi |
|---|---|---|---|
| ✅ **X6a** | — | `src/core/customs.js`, móc lệ vào `rules.js`, quỹ, sổ tay, `viewFor` giấu, SCHEMA 5, PROTOCOL 7 | `ea53966`, 11 test |
| ✅ **X6b** | X6a | action `claim` | `ea53966` |
| ✅ **X6c** | X6b | Bot trình làng (cùng mức khôn cho mọi kiểu, mô hình xác suất đoán đúng theo số dòng sổ tay); bot né lệ xấu đã lộ khi mua; quét `XL_TUNE.claimPrestige / claimPot / claimFine`; chỉnh hệ quả lệ nếu một lệ làm lệch hẳn một kiểu (đo bằng ép từng lệ) | `SIM=1 node --test tests/xomla.sim.test.mjs` xanh: không kiểu > 40%, Thám tử ≥ 20%; `tools/customs-freq.mjs` mọi biến thể 4–8 |
| ✅ **M1** | U15, A19, G11 xong, người dùng đồng ý | Merge `codex/art-pipeline`, `agy/assets` vào `dev` | test + render xanh sau merge |
| ✅ **K5** | U16 merge | Bật juice (thẻ nghiêng, nút nảy) trong game; kiểm tắt khi `prefers-reduced-motion` | e2e cũ xanh |
| ✅ **K4** | M1 | Ghép: nút "Trình làng" trong khay hành động (mờ khi không được, có lý do); cửa sổ 3 bước dùng `src/render/customs.js` của U15; banner khi có sự kiện `custom`; tab "Sổ tay" trong ngăn kéo; hũ quỹ trên HUD; hương ước trong ngăn kéo; dấu ĐÚNG/SAI; giả thuyết ✓/✗/? lưu `localStorage` theo mã ván; ván một máy: chuyền máy không cần (trình làng là công khai, chỉ nội dung đoán là kín → che cửa sổ khi gửi) | ảnh 1440 + 390; không lộ điều kiện ở máy khách (kiểm bằng `viewFor`) |
| ✅ **K6** | K4 | Luật chơi: thêm mục "Lệ làng" vào cửa sổ luật (`view.js`), lấy chữ từ G12 | ảnh |
| ✅ **T2** | K4 | E2E: Xóm lạ online 1 chủ + 2 khách, ép lệ bằng `?dev`, trình làng sai rồi đúng; khách không thấy `cond` trước khi lộ; một máy: trình làng chạy | `npm run e2e` xanh |
| ☐ **P** | T2, deploy `/next/` | Người dùng chơi thử 2 máy (1 điện thoại), có mic | người dùng báo ổn |
| ✅ **R10** | P | CHANGELOG, `APP_VERSION` 0.10.0, merge `main`, tag `v0.10.0` | live đúng số |

### 4.2 Codex (`src/render/**`, `design/**`, `tests/render/**`; tạm được sửa `src/go.css` cho U16)

**☐ U15 · Bộ dựng giao diện lệ làng + lab** (làm trước)
- **Đầu vào:** hợp đồng 4.0; chữ G11 (`git rebase dev` sau khi Claude merge, hoặc đọc thẳng từ nhánh `agy/assets`); art A19 nếu chưa có thì dùng khối màu tạm cùng kích thước.
- **File:** `src/render/customs.js` (mới), `design/lab/customs.html`, `design/themes/customs.css`, `tests/render/customs.test.mjs`, `design/lab/check/u15-*.png`.
- **Làm:** các hàm thuần trả chuỗi HTML (để Claude gọi trong `main.js`, giống `objects.js`):
  1. `customBannerHtml(ev, view, text)`: banner trên bàn: icon lệ, tên lệ, tên người dính, hệ quả (lấy từ `fx`, ví dụ "nộp 50 vào quỹ"), câu `fire` ngẫu nhiên. Không bao giờ hiện điều kiện.
  2. `notebookHtml(view, text, marks)`: Sổ tay. Mỗi lệ một khối: tên, số lần ứng nghiệm, bảng dòng `notes` (vòng · ai · ô · xúc xắc · tiền trước → sau · ai cùng ô), lưới 19 điều kiện có nút ✓/✗/? (`marks[id][cond]`). Lệ đã lộ: khối chuyển sang kiểu hương ước, hiện điều kiện thật và chủ lệ.
  3. `claimDialogHtml(step, view, text, pick)`: cửa sổ 3 bước: chọn lệ (chỉ lệ chưa lộ) → chọn sự kiện (8) → chọn điều kiện (19, xếp nhóm: tiền / xúc xắc / vị trí / tài sản / vòng). Bước cuối ghi rõ "Sai mất 80 vào quỹ" (số lấy từ `XL_TUNE.claimFine`). Nút quay lại từng bước.
  4. `claimResultHtml(ev, view, text)`: dấu ĐÚNG (quỹ bay về người đoán, số tiền) hoặc SAI (chỉ chữ "sai", không nói đã đoán gì).
  5. `fundHtml(amount)`: hũ quỹ trên HUD, 4 bậc ảnh theo mức (0 / < 150 / < 400 / ≥ 400), số tiền đếm lên khi đổi.
  6. `charterHtml(view, text)`: tờ hương ước liệt kê lệ đã lộ (KHI … MÀ … THÌ …, chủ lệ).
- Mọi chữ đưa vào HTML phải qua hàm escape. Không đọc `S` đầy đủ, chỉ đọc `view` (kết quả `viewFor`).
- Lab: dữ liệu giả 3 trạng thái: đầu ván (quỹ 0, sổ trống), giữa ván (6 dòng sổ, quỹ 230, 1 lệ đã lộ), đang trình làng (bước 3). Cỡ 1440 và 390.
- **Xong khi:** `tests/render/customs.test.mjs` kiểm: không có chuỗi điều kiện của lệ chưa lộ trong mọi HTML; escape đúng; 390 px không tràn ngang. 6 ảnh `u15-{1440,390}-{dau,giua,trinh}.png`. `npm test` + render xanh. BOARD `chờ duyệt`, nhắn Claude.

**☐ U16 · Chuẩn bị ghép juice (U10) vào bố cục go** (sau U15, nhỏ)
- **File:** `src/go.css` (tạm được phép), `design/themes/juice.css`.
- **Làm:** đưa CSS thẻ nghiêng / nút nảy vào `src/go.css` dưới selector `.go [data-juice-tilt]`, `.go .btn[data-juice-bounce]`; liệt kê trong `docs/agents/codex.md` chính xác phần tử nào trong `goHtml` cần thêm thuộc tính (Claude thêm vào `view.js` ở K5); hàm JS nghiêng theo chuột để ở `src/render/juice.js` (thuần DOM, gắn/tháo được, tắt khi cảm ứng hoặc reduced motion).
- **Xong khi:** lab `juice.html` dùng đúng file trong `src/`, render xanh, BOARD `chờ duyệt`.

### 4.3 Agy (`assets/**`, `content/*.json`)

**✅ G11 · Chữ lệ làng**: `64333d3` trên `agy/assets` (Claude commit hộ vì phiên hết giờ).

**☐ A19 · Art lệ làng** (làm trước)
- **File:** `assets/xomla/customs/*.png`, `assets/xomla/check/a19.png`, `assets/xomla/SOURCES.md`, `docs/agents/agy.md`.
- **Quy cách chung:** pixel, bảng màu A1, viền 1px `--ink` `#1B263B`, nền trong suốt, mỗi file < 4 KB, không làm mờ (nearest).

| File | Cỡ | Khung | Ghi chú |
|---|---|---|---|
| `fund-0.png` … `fund-3.png` | 32×32 | 1 | hũ sành: rỗng / vài đồng / lưng / đầy tràn |
| `fund-coin.png` | 8×8 | 4 (strip 32×8) | đồng xu xoay, bay từ hũ về người đoán |
| `notebook.png` | 32×32 | 1 | sổ tay bìa giấy dó, dùng cho tab ngăn kéo |
| `charter.png` | 96×64 | 1 | tờ hương ước cuộn, có chỗ trống ở giữa cho chữ (vùng an toàn 72×40) |
| `stamp-ok.png` | 96×40 | 4 (strip 384×40) | dấu đỏ "TRÌNH LÀNG ĐÚNG" đóng xuống: to → đập → nảy → nằm yên |
| `stamp-wrong.png` | 64×40 | 4 (strip 256×40) | dấu xám "SAI", cùng nhịp |
| `banner.png` | 192×32 | 1 | dải băng cho banner "Lệ … ứng nghiệm", chừa trái 32×32 cho icon |
| `si_dien.png`, `khao_lang.png`, `toi_lua_tat_den.png`, `dat_lanh_chim_dau.png`, `bao_phuong.png`, `trau_cham.png`, `phep_vua.png`, `to_truong.png` | 32×32 | 1 | icon từng lệ: ý của tên lệ (mâm cỗ, đèn dầu, chim, cồng, trâu, ấn vua, sổ tổ…), **không** gợi điều kiện |

- **Xong khi:** ảnh kiểm `a19.png` phóng ×4 đủ mọi file + strip; ghi nguồn vào `SOURCES.md`; `npm test` xanh; BOARD `chờ duyệt`; nhắn Claude.

**☐ G12 · Hướng dẫn lệ làng** (sau A19, nhỏ)
- **File:** `content/xomla.json` (khóa mới `customsHelp`).
- **Làm:** 5 đoạn ≤ 200 ký tự cho cửa sổ luật: lệ là gì; sổ tay dùng thế nào; trình làng (1 lần/lượt, sai mất 80, đúng ẵm nửa quỹ + 2 uy tín + thành chủ lệ); mẹo (giữ bí mật hay trình làng sớm); "chủ phòng biết hết". Thêm 3 câu `noClaim` khi nút bị mờ (chưa tới lượt / đã trình lượt này / không đủ tiền phạt).
- **Xong khi:** JSON hợp lệ, test xanh, BOARD `chờ duyệt`.

**Chờ người dùng (không giao):** áp màu A18 cho mù màu (để 0.11 Mọi màn hình).

### 4.4 Thứ tự và phụ thuộc

```
Claude: X6c ──────────────► (chờ) M1 ─► K5 ─► K4 ─► K6 ─► T2 ─► P ─► R10
Codex:  U15 ─────► U16 ──────┘  ▲
Agy:    A19 ─► G12 ─────────────┘
```
- Codex và Agy chạy song song, độc lập. `call_agent` chỉ chạy một agent một lúc: gọi **Agy (A19) trước, Codex (U15) sau**, mỗi lần một việc, timeout 1 200 s; xong thì kiểm `git status` worktree (hay hết giờ trước khi commit).
- M1 cần người dùng đồng ý merge.

## 5. Rủi ro
- **Chủ phòng biết hết** lệ (XOM_LA I.9): chấp nhận khi chơi với bạn bè, ghi trong luật.
- Lệ quá hiếm thì không đoán được, quá dày thì quá dễ: chỉnh bằng giả lập, đừng chỉnh tay theo cảm giác (xem memory `balance-by-game-theory`).
- Hub: `call_agent` chạy một agent một lúc, thông báo lỗi `.trim is not a function` không có nghĩa agent hỏng — xem `git log` worktree.
- Máy thiếu RAM: không tự bật server cổng 5173; server tạm cổng 5180 khi test.

## 6. Prompt cho phiên Claude mới
```
Đọc CLAUDE.md rồi docs/NEXT_RELEASE.md (kế hoạch 0.10.0 · Lệ làng). Đọc ../agents-hub/inbox/claude.md, BOARD.md và git status/log của ../Monopoly-codex, ../Monopoly-agy.
Làm tiếp việc Claude theo thứ tự ở mục 4, báo ngắn sau mỗi việc. Hỏi tôi trước khi merge nhánh agent vào dev và trước khi phát hành lên main. Trả lời bằng tiếng Việt.
```
