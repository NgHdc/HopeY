# Art pixel chế độ "Xóm lạ" (`assets/xomla/`) — A9, A12, A13 & A19

Toàn bộ ảnh vẽ ở kích thước gốc, không khử răng cưa, nền trong suốt, dùng bảng màu `design/themes/palettes.md` (A1) và viền ngoài 1px màu `--ink` (`#1F1A2E` cho Dải đất, `#1B263B` cho Phố Giấy). Khi hiển thị dùng `image-rendering: pixelated` và phóng nguyên bội. Mọi file PNG đều `< 8 KB`.

## 1. Ô trong sương (`assets/xomla/fog/`)

| File (Dải đất / Phố Giấy) | Kích thước | Ghi chú dùng trong UI (U9 / U13) |
|---|---|---|
| `fog-tile-h.png` / `fog-tile-h-classic.png` | `32×24` | Che ô nằm ngang (cạnh trên/dưới), đám mây pixel có dấu "?" |
| `fog-tile-v.png` / `fog-tile-v-classic.png` | `24×32` | Che ô nằm dọc (cạnh trái/phải), đám mây pixel có dấu "?" |
| `fog-clear.png` / `fog-clear-classic.png` | `96×32` | **3 khung `32×32` xếp ngang** (`steps(3)`), dùng khi mở ô tan sương |

## 2. Bầu cua 3D & hoạt ảnh lắc hột (`assets/xomla/baucua/`)

| Nhóm | File | Kích thước | Số khung / FPS gợi ý | Ghi chú |
|---|---|---|---|---|
| Chiếu bầu cua 3D nhẹ (có linh vật) | `mat.png` (Dải đất), `mat-classic.png` (Phố Giấy) | `192×120` | 1 | Hình thang 3D nhẹ (nhìn chéo như bàn `go`), gờ gỗ sơn mài dày 6px + tua cói 2 bên |
| Chiếu bầu cua 3D nhẹ (khung trống) | `mat-empty.png`, `mat-empty-classic.png` | `192×120` | 1 | Lưới 3×2 trống để đặt nút bấm linh vật riêng nếu cần |
| Bát sứ úp lắc | `baucua/bowl.png` (có bản sao `assets/xomla/bowl.png`) | `48×36` | 1 | Bát sứ men lam úp sấp (nhấc lên khi lật 3 hột) |
| Dải hột bầu cua lăn | `baucua/dice-roll.png` | `96×16` | **6 khung `16×16`** (`15 fps`, `steps(6)`) | Dùng cho cả 3 hột khi đang lắc; dừng ở mặt nào thì đổi sang `die-<id>.png` |
| 6 mặt linh vật | `nai.png`, `bau.png`, `ga.png`, `ca.png`, `cua.png`, `tom.png` | `32×32` | 1 | Linh vật cỡ lớn đặt trên chiếu hoặc bảng kết quả |
| 6 mặt hột xúc xắc dừng | `die-nai.png`, `die-bau.png`, `die-ga.png`, `die-ca.png`, `die-cua.png`, `die-tom.png` | `16×16` | 1 | Khung dừng sau khi `baucua/dice-roll.png` lăn xong |

- **Thứ tự & toạ độ 6 ô trên chiếu 3D `192×120`** (trái → phải, trên → dưới):
  - Hàng 1 (`y = 10..53`): `nai` (tâm `42, 31`), `bau` (tâm `95, 31`), `ga` (tâm `149, 31`).
  - Hàng 2 (`y = 56..103`, gần người nhìn hơn): `ca` (tâm `39, 79`), `cua` (tâm `95, 79`), `tom` (tâm `152, 79`).

## 3. Đấu giá kín & Đoán giá chợ (`assets/xomla/`)

| File | Kích thước | Số khung / FPS gợi ý | Công dụng |
|---|---|---|---|
| `envelope-closed.png` | `24×24` | 1 | Phong bì giá đóng kín có dấu sáp đỏ (chờ mở) |
| `envelope-open-anim.png` | `96×24` | **4 khung `24×24`** (`12 fps`, `330 ms`, `steps(4) forwards`) | Hoạt ảnh nứt dấu sáp → bật nắp → phiếu giá vọt lên kèm tia sáng |
| `envelope-open.png` | `24×24` | 1 | Phong bì đã mở lộ tờ giấy ghi giá (khung tĩnh sau khi lật) |
| `market-scale.png` | `32×32` | 1 | Cái cân đĩa chợ ở trạng thái cân bằng |
| `market-scale-anim.png` | `160×32` | **5 khung `32×32`** (`10 fps` hoặc chọn khung `0..4`) | Thứ tự trái → phải: `0` lệch trái mạnh → `1` lệch trái nhẹ → `2` cân bằng → `3` lệch phải nhẹ → `4` lệch phải mạnh |

## 4. 12 món hàng chợ `32×32` (`assets/xomla/market/`)

Khớp 1:1 với `market.items` trong `content/xomla.json` (`assets/xomla/market/<id>.png`):

| ID (`<id>.png`) | Tên món hàng | Kích thước |
|---|---|---|
| `bo-rau.png` | Bó rau muống | `32×32` |
| `con-ga.png` | Con gà ta | `32×32` |
| `noi-dong.png` | Nồi đồng | `32×32` |
| `buong-chuoi.png` | Buồng chuối chín | `32×32` |
| `bao-gao.png` | Bao gạo thơm | `32×32` |
| `non-la.png` | Nón lá | `32×32` |
| `xe-dap.png` | Xe đạp Phượng Hoàng | `32×32` |
| `am-tra.png` | Ấm trà men lam | `32×32` |
| `chieu-coi.png` | Chiếu cói Nga Sơn | `32×32` |
| `thung-trung.png` | Thúng trứng quê | `32×32` |
| `ca-chep.png` | Cá chép vàng | `32×32` |
| `doi-dep.png` | Đôi dép tổ ong | `32×32` |

## 5. 6 Icon Xóm lạ `16×16` (`assets/xomla/icons/`)

| File | Ý nghĩa |
|---|---|
| `festival.png` | Ô hội làng (đèn lồng đỏ son tua vàng) |
| `prestige.png` | Uy tín (huy chương vàng mai ruy-băng đỏ) |
| `fund.png` | Quỹ đình (hũ tiền đất nung đầy xu vàng) |
| `charter.png` | Hương ước (cuộn giấy cổ buộc dây đỏ) |
| `explore.png` | Khai hoang (cờ cắm trên mô đất xanh) |
| `choose-move.png` | Chọn cách đi (2 hột xúc xắc + mũi tên rẽ hướng) |

## 6. Huy hiệu uy tín, danh hiệu cuối ván & banner vòng cuối — A13

| Nhóm | File | Kích thước | Ghi chú |
|---|---|---|---|
| Huy hiệu uy tín 5 bậc | `badges/rep-1.png` … `badges/rep-5.png` | `32×32` | 5 bậc từ mộc bài gỗ (`rep-1`), đồng (`rep-2`), bạc (`rep-3`), vàng (`rep-4`) tới kim bài phượng hoàng (`rep-5`) |
| 4 danh hiệu cuối ván | `titles/landlord.png`, `titles/detective.png`, `titles/gambler.png`, `titles/trapper.png` | `32×32` | Khớp `id` trong `titles` của `content/xomla.json` (Địa chủ, Thám tử, Liều ăn nhiều, Kẻ gài bẫy) |
| Banner vòng cuối | `banner-final.png` | `192×32` | Dải băng rôn sơn son thếp vàng **"VÒNG 12 — VÒNG CUỐI"** (rộng `192px ≤ 200px` ở `×1`) |

## 7. Art lệ làng (`assets/xomla/customs/`) — A19

Toàn bộ 18 PNG đều `< 2 KB` (`< 4 KB`), bảng màu A1, viền 1px `#1B263B`, nền trong suốt, không khử răng cưa:

| Nhóm | File | Kích thước | Số khung / Ghi chú |
|---|---|---|---|
| Hũ quỹ đình 4 bậc | `fund-0.png` … `fund-3.png` | `32×32` | 1 khung (`0` rỗng / `<150` vài đồng / `<400` lưng / `≥400` đầy tràn), chung dáng hũ cố định |
| Đồng xu bay | `fund-coin.png` | `32×8` | **4 khung `8×8`** (`steps(4)`, 10–12 fps) bay từ hũ về người đoán |
| Sổ tay | `notebook.png` | `32×32` | 1 khung — bìa giấy dó khâu chỉ đỏ + bút lông, dùng cho tab ngăn kéo |
| Tờ hương ước | `charter.png` | `96×64` | 1 khung — cuộn giấy dó, **vùng chữ an toàn `72×40`** tại `x = 12..83, y = 12..51` |
| Banner ứng nghiệm | `banner.png` | `192×32` | 1 khung — sơn son thếp vàng cùng họ `banner-final.png`, **chừa trái `32×32`** (`x = 0..31`) làm khung đón icon lệ |
| Con dấu ĐÚNG | `stamp-ok.png` | `384×40` | **4 khung `96×40`** (`steps(4) forwards`, ~320 ms): to → đập → nảy → nằm yên (`"TRÌNH LÀNG ĐÚNG"`) |
| Con dấu SAI | `stamp-wrong.png` | `256×40` | **4 khung `64×40`** (`steps(4) forwards`, cùng nhịp): dấu xám `"SAI"` |
| 8 icon lệ làng | `si_dien.png`, `khao_lang.png`, `toi_lua_tat_den.png`, `dat_lanh_chim_dau.png`, `bao_phuong.png`, `trau_cham.png`, `phep_vua.png`, `to_truong.png` | `32×32` | 1 khung — vẽ theo ý tên lệ (gương soi, mâm cỗ, đèn dầu, chim đậu cành, cồng phường, trâu, ấn vua, sổ tổ), không gợi điều kiện |

## 8. Ảnh kiểm tra (phóng ×4 nearest-neighbor)

- A9 tổng hợp: `check/xomla-all.png`
- A12 Bầu cua 3D + bát + hột lăn: `check/a12-baucua.png`
- A12 Hoạt ảnh phong bì mở + cân nghiêng: `check/a12-anims.png`
- A12 12 món hàng chợ: `check/a12-market.png`
- A13 Huy hiệu uy tín + danh hiệu + banner vòng cuối: `check/a13-badges-titles.png`
- A19 Art lệ làng: `check/a19.png`
