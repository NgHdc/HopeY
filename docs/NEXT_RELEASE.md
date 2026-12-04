# Kế hoạch bản 0.10.0 · Lệ làng

> Viết 2026-12-04, ngay sau khi phát hành 0.9.0 · Xóm lạ (tag `v0.9.0`, `main` = `9ec2751`). Người dùng đã chơi thử 0.9 và thấy ổn.
> Phiên Claude mới đọc file này trước tiên (prompt ở cuối). Thiết kế: `docs/XOM_LA.md` phần C, I.7. Lộ trình: `docs/ROADMAP.md`.
> Kế hoạch 0.9.0 cũ: xem `git show v0.9.0:docs/NEXT_RELEASE.md`.

## Tình trạng
- 2026-12-04: viết kế hoạch, giao việc Codex (U15) và Agy (A19, G11). Claude bắt đầu X6a.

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

Mỗi lệ = **sự kiện** (KHI) × **điều kiện** (MÀ) × **hệ quả** (THÌ). Một ván rút 3 trong 8 mẫu theo seed (ít nhất 2 lệ gắn với lựa chọn của người chơi, ít nhất 1 lệ tốt, 1 lệ xấu). Mỗi mẫu có điều kiện thật chọn từ 2–3 biến thể theo seed, nên chơi nhiều cũng không thuộc lòng.

**Sự kiện** (`ev`): `buy` mua đất · `build` xây nhà · `rent` trả tiền thuê · `land` dừng ở ô · `start` qua Xuất phát · `card` rút thẻ · `bail` ra tù · `fest` chơi hội làng.

**Điều kiện** (`cond`, danh sách trình làng = tất cả, nhiều hơn hẳn số lệ thật): `round100` tiền còn lại tròn trăm · `round50` tròn 50 · `oddRound` vòng lẻ · `evenRound` vòng chẵn · `doubles` xúc xắc ra đôi · `low4` tổng xúc xắc ≤ 4 · `high10` tổng ≥ 10 · `shared` có người khác cùng ô · `alone` ô vắng · `poorest` nghèo nhất bàn · `richest` giàu nhất bàn · `lead2` hơn mọi người ≥ 2 nhà trong quận · `initial3` giữ 3 ô cùng chữ cái đầu · `own5` giữ ≥ 5 ô.

| Mẫu (`id` trong `content/xomla.json`) | Sự kiện | Điều kiện (biến thể) | Hệ quả | Loại |
|---|---|---|---|---|
| `si_dien` | buy | round100 / round50 | nộp quỹ 50 | xấu, tránh được |
| `khao_lang` | build | oddRound / evenRound | trả mỗi người 20 | xấu, tránh được |
| `toi_lua_tat_den` | land | shared | người dừng và người đứng đó mỗi người +30 | tốt, may rủi |
| `dat_lanh_chim_dau` | start | poorest | mỗi người biếu 20 | tốt, kéo người thua |
| `bao_phuong` | build | lead2 | nộp quỹ 50 | xấu, kìm người dẫn |
| `trau_cham` | land | low4 / doubles | được đổ thêm | tốt, may rủi |
| `phep_vua` | card | richest | mất 10% tiền mặt vào quỹ | xấu, kìm người dẫn |
| `to_truong` | start | initial3 / own5 | mỗi người nộp 10 cho người đó | tốt, chủ động |

- **Quỹ đình** `S.xl.fund`: tiền phạt lệ + tiền đoán sai.
- **Trình làng** (action `{type:'claim', id, ev, cond}`, trong lượt mình, phase `act`, tối đa 1 lần/lượt): đúng → lệ vào hương ước (cả bàn thấy đủ), ẵm cả quỹ, +5 uy tín (`S.xl.claims[k]++`), thành chủ lệ (tiền phạt lệ đó về sau vào túi họ). Sai → nộp 50 vào quỹ, cả bàn chỉ thấy "sai".
- **Sổ tay**: mỗi lần ứng nghiệm, engine ghi bối cảnh công khai vào `S.xl.notes[id]`: vòng, ai, ô, xúc xắc, tiền trước/sau, ai cùng ô. Giả thuyết người chơi đánh dấu chỉ lưu trên máy họ (localStorage).
- **Sự kiện** gửi UI: `{type:'custom', id, seat, fx}`; `{type:'claim', seat, ok, id?}`.
- `viewFor`: lệ chưa trình làng chỉ gửi `{id, name}` + notes, không gửi `ev/cond`. Lệ trong hương ước gửi đủ.

## 4. Việc

### Claude (engine)
| Mã | Việc | Tiêu chí xong |
|---|---|---|
| **X6a** | Dữ liệu 8 mẫu + rút 3 lệ theo seed, kiểm lệ ở các điểm buy/build/rent/land/start/card/bail/fest, quỹ đình, sổ tay `notes`, `viewFor` giấu | test trong `tests/xomla.test.mjs`: lệ nổ đúng/không nổ khi lệch điều kiện, view không lộ |
| **X6b** | Action `claim` (đúng/sai, 1 lần/lượt, chủ lệ, ẵm quỹ, +5) | test |
| **X6c** | Bot: Thám tử suy lệ từ `notes` rồi trình làng; Địa chủ né lệ xấu đã lộ. `tools/balance.mjs` chạy lại với lệ; chỉnh hệ quả/biến thể cho 4–8 lần/ván | cổng 1 |
| **K4** | Giao diện: nút "Trình làng" trong khay hành động, cửa sổ chọn lệ → sự kiện → điều kiện, banner "Lệ … ứng nghiệm", tab Sổ tay trong ngăn kéo, hũ quỹ đình trên HUD, hương ước. Ghép lab U15 + art A19 | ảnh 1440/390 |
| **K5** | Ghép U10 (thẻ nghiêng theo chuột, nút nảy) vào bố cục go | e2e không đổi |
| **T2** | E2E: Xóm lạ online, trình làng sai rồi đúng, khách không thấy điều kiện | xanh |
| **R10** | `PROTOCOL_VERSION` 7 (action `claim`), `SCHEMA_VERSION` 5 + migrate (`S.xl.customs/fund/notes`), CHANGELOG, tag | `docs/RELEASE.md` §4 |

### Codex (`design/**`, `src/render/**`, `tests/render/**`)
| Mã | Việc |
|---|---|
| **U15** | Lab `design/lab/customs.html` theo bố cục go: banner lệ ứng nghiệm, sổ tay (mỗi lệ một cột, bảng bối cảnh, ô đánh dấu giả thuyết ✓/✗/?), cửa sổ trình làng 3 bước (lệ → sự kiện → điều kiện, dùng id ở mục 3), lật kết quả đúng/sai, hũ quỹ đình trên HUD, tờ hương ước. Cỡ 1440 + 390, ảnh `design/lab/check/u15-*.png` |

### Agy (`assets/**`, `content/*.json`)
| Mã | Việc |
|---|---|
| **A19** | Art lệ làng pixel: hũ quỹ đình 4 bậc đầy, cuốn sổ tay, tờ hương ước, con dấu "TRÌNH LÀNG ĐÚNG" / "SAI", 8 icon lệ 32×32 (`assets/xomla/customs/<id>.png`) |
| **G11** | `content/xomla.json`: nhãn tiếng Việt cho 8 `ev` và 14 `cond` (mục 3), mỗi lệ 3 câu lúc ứng nghiệm, 4 câu trình làng đúng, 4 câu sai |

### Thứ tự
1. Claude X6a ‖ Agy G11 → A19 ‖ Codex U15.
2. Claude X6b, X6c (cân bằng).
3. Claude K4 ghép U15 + A19, K5, T2.
4. Người dùng chơi thử `/next/` → R10.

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
