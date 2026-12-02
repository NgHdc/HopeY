# Bộ mặt đất autotile diorama (A16)

Bộ sprite pixel gốc (`16×16` mặt đất, `16×10` mặt trước phiến) cho bàn cờ liền khối 2.5D (`src/render/ground.js`, việc U14), bám bảng màu A1 (`design/themes/palettes.md`), hướng sáng trên–trái, không khử răng cưa. Mọi PNG asset đều `< 2,4 KB`.

Thư mục:
- `assets/ground/vietnam/` — vùng đất **Dải đất** (ấm nắng, đất nung, xanh ngọc nhiệt đới, mực `#1F1A2E`).
- `assets/ground/classic/` — vùng đất **Phố Giấy** (giấy thủ công tươi mát, xanh trời, mực `#1B263B`).
- `assets/ground/trans-edge-mask.png` — mặt nạ dither 3 mảnh dùng chung cho cả 2 map (chuyển tiếp giữa mọi cặp đất bất kỳ).
- `assets/ground/manifest.json` — siêu dữ liệu JSON đầy đủ (tên file, chỉ số khung, gợi ý ánh xạ 40 ô của cả 2 map & `GROUND_KINDS`).
- `assets/ground/check/` — ảnh kiểm tra phóng ×4 nearest-neighbor.

---

## 1. Bảng file → dùng ở đâu

### 1.1 Mặt đất cơ bản (`<map>/*.png`, `48×16` = 3 biến thể `16×16` xếp ngang)

Cả 3 biến thể (`x = 0, 16, 32`) ghép liền mạch với nhau ở cả 4 cạnh, chọn biến thể bằng `(hash(gx, gy) % 3)` để tránh lặp ô.

| File | Kích thước | Dùng ở đâu |
|---|---|---|
| `grass-1.png` | `48×16` (3× `16×16`) | Cỏ xanh tươi — nhóm quận đồng bằng / vườn (`d1`, `d7`: Hưng Yên, TP.HCM · Ngõ Đất, Vườn Xanh) |
| `grass-2.png` | `48×16` (3× `16×16`) | Cỏ xanh mát — nhóm quận sông núi / cố đô (`d2`, `d4`, `d8`: Thanh Hóa, Huế, Hà Nội · Bến Sông, Phố Cổ) |
| `grass-3.png` | `48×16` (3× `16×16`) | Cỏ vàng nắng — nhóm quận đồi / ven biển (`d3`, `d5`, `d6`: Cần Thơ, Hải Phòng, Đà Nẵng · Chợ Hoa, Đồi Nắng) |
| `rice.png` | `48×16` (3× `16×16`) | Ruộng lúa / đồi chè (Làng Nôm, Cầu Cần Thơ · Đồi Chè) |
| `stone.png` | `48×16` (3× `16×16`) | Đá lát (`station`, `util` điện, Thành Nhà Hồ, Cảng Hải Phòng, Cửa Ô, Phố Rèn) |
| `brick.png` | `48×16` (3× `16×16`) | Sân gạch (`tax`, Nhà thờ Đức Bà, Chợ Bến Thành, Lò Gốm, Xưởng Mộc, Chợ Sớm, Phố Đèn Lồng) |
| `courtyard.png` | `48×16` (3× `16×16`) | Sân đình / sân hội (`card` Vận mệnh / Câu hỏi / Hàng xóm, ô hội làng `fest`, Đại Nội, Văn Miếu, Đình Làng) |
| `sand.png` | `48×16` (3× `16×16`) | Cát biển / bờ sông (Sầm Sơn, Đồ Sơn – Cát Bà, Ngũ Hành Sơn · Bến Lưới, Cảng Cá) |
| `water.png` | `48×16` (3× `16×16`) | Mặt nước (Bến Ninh Kiều, Chợ nổi Cái Răng, Cầu Rồng, Nước sạch, Hồ Hoàn Kiếm · Bến Đò, Bến Trăng, Giếng Nước, Vườn Sen, Hải Đăng). 3 biến thể dịch pha sóng ngang → có thể dùng tĩnh hoặc chạy hoạt ảnh `3 fps` |
| `plaza.png` | `48×16` (3× `16×16`) | Quảng trường 4 ô góc (`corner`: ô `0`, `10`, `20`, `30`) |
| `fog.png` | `48×16` (3× `16×16`) | Đất trong sương cho ô `hidden` / chế độ **Xóm lạ** |

> Ánh xạ sẵn cho từng ô `0..39` của cả 2 map và bảng dự phòng theo `GROUND_KINDS` (`src/render/ground.js`) nằm trong `assets/ground/manifest.json` (`boardPresets` và `groundKindFallback`).

---

### 1.2 Bộ chuyển tiếp 16 mảnh (`<map>/trans-*.png`, `64×64` = lưới 4×4 ô `16×16`)

Nền trong suốt; vẽ đè trực tiếp lên ô nền bên dưới (`ctx.drawImage(sheet, col*16, row*16, 16, 16, dx, dy, w, h)`).

| File | Cặp chuyển tiếp | Cách dùng |
|---|---|---|
| `trans-path.png` | **Lối đi ↔ mọi đất** | Vẽ đè lên bất kỳ kiểu đất nào có cạnh kề lối đi đất nện |
| `trans-grass-stone.png` | **Cỏ ↔ đá lát** | Vẽ đè cỏ (kèm bóng đổ nhẹ 1px) tràn lên ô `stone` kề cỏ |
| `trans-grass-water.png` | **Cỏ ↔ mặt nước** | Vẽ đè cỏ + bờ cát mỏng + bọt sóng trắng tràn lên ô `water` kề cỏ |

#### Quy ước vị trí 16 mảnh trong lưới `4×4` (`col = idx % 4`, `row = Math.floor(idx / 4)`)

| Hàng | Cột 0 | Cột 1 | Cột 2 | Cột 3 |
|---|---|---|---|---|
| **Hàng 0 — 4 cạnh** | `[0] N` (trên) | `[1] E` (phải) | `[2] S` (dưới) | `[3] W` (trái) |
| **Hàng 1 — 4 góc trong** | `[4] NE` (trên+phải) | `[5] SE` (phải+dưới) | `[6] SW` (dưới+trái) | `[7] NW` (trái+trên) |
| **Hàng 2 — 4 góc ngoài** | `[8] NE-out` | `[9] SE-out` | `[10] SW-out` | `[11] NW-out` |
| **Hàng 3 — 4 tổ hợp** | `[12] N+S` (kẹp dọc) | `[13] E+W` (kẹp ngang) | `[14] U-N` (3 cạnh N+E+W, xoay được) | `[15] ALL` (4 cạnh bao quanh) |

#### Mặt nạ dither xoay được cho **mọi cặp đất bất kỳ** (`assets/ground/trans-edge-mask.png`, `48×16`)

Gồm 3 mảnh `16×16` màu trắng có độ mờ alpha bậc (`255 → 205 → 110 → 0`):
- `[0] edge-N` (`x=0`): cạnh thẳng phía Bắc (xoay `0°/90°/180°/270°` cho `N/E/S/W`).
- `[1] inner-NE` (`x=16`): góc trong Bắc–Đông (xoay 4 hướng).
- `[2] outer-NE` (`x=32`): góc ngoài Đông–Bắc (xoay 4 hướng).

Cách dùng trên canvas (chuyển tiếp từ ô hàng xóm `A` sang ô hiện tại `B`):
1. Vẽ tile `A` vào offscreen `16×16`.
2. Đặt `globalCompositeOperation = 'destination-in'` và vẽ mảnh mặt nạ đã xoay đúng hướng biên chung.
3. Vẽ kết quả offscreen chồng lên ô `B` (`source-over`).

---

### 1.3 Lối đi đất nện (`<map>/path.png`, `128×16` = 8 mảnh `16×16`)

Nền trong suốt ngoài dải đường (bề rộng lõi `8px` ở tọa độ `4..11`, mép sỏi dither `3` và `12`), vẽ chồng trực tiếp lên mặt đất của cả 40 ô:

| Chỉ số (`x = i * 16`) | Tên | Dùng ở đâu |
|---|---|---|
| `0` | `straight-h` | Đoạn thẳng ngang (cạnh trên & dưới bàn cờ) |
| `1` | `straight-v` | Đoạn thẳng dọc (cạnh trái & phải bàn cờ) |
| `2` | `turn-ne` | Rẽ góc Bắc–Đông → **ô 10** (Tù / Trạm Nghỉ) |
| `3` | `turn-se` | Rẽ góc Nam–Đông → **ô 20** (Cà phê vỉa hè / Công Viên) |
| `4` | `turn-sw` | Rẽ góc Nam–Tây → **ô 30** (Vào Tù / Lạc Đường) |
| `5` | `turn-nw` | Rẽ góc Bắc–Tây → **ô 0** (Xuất phát / Nhà) |
| `6` | `straight-h-v2` | Thẳng ngang xen 2 viên đá bước (chống lặp) |
| `7` | `straight-v-v2` | Thẳng dọc xen 2 viên đá bước (chống lặp) |

---

### 1.4 Mặt trước phiến đất / đá (`<map>/slab-*.png`, chiều cao `10px`)

Đặt ngay dưới mép trước của vành ngoài (dưới hàng ô `0..10`) và vành trong (dưới hàng ô `20..30`, nhìn xuống lòng bàn cờ):

| File | Kích thước | Dùng ở đâu |
|---|---|---|
| `slab-outer.png` | `48×10` (3× `16×10`) | Mặt trước phiến **đất/cỏ** cho vành ngoài |
| `slab-outer-stone.png` | `48×10` (3× `16×10`) | Mặt trước phiến **tường đá** cho ô đá/gạch/quảng trường ở vành ngoài |
| `slab-inner.png` | `48×10` (3× `16×10`) | Mặt trước phiến **đất tối hơn** (hắt bóng lòng bàn) cho vành trong |
| `slab-inner-stone.png` | `48×10` (3× `16×10`) | Mặt trước phiến **đá tối hơn** cho vành trong |
| `slab-corners.png` | `32×10` (2× `16×10`) | 2 mảnh kết thúc trái (`x=0`, viền mực trái) và phải (`x=16`, viền mực phải) cho 2 đầu mút vành ngoài |

---

## 2. Ảnh kiểm tra (`assets/ground/check/`)

- `a16-vietnam-tiles.png` — toàn bộ tile, chuyển tiếp, lối đi, mặt phiến và đoạn 5 ô liền mạch của **Dải đất** (×4).
- `a16-classic-tiles.png` — tương tự cho **Phố Giấy** (×4).
- `a16-transitions.png` — kiểm tra ghép không vết cho cặp cỏ↔đá, cỏ↔nước, và `trans-edge-mask.png` cho cặp đất bất kỳ (×4).
- `a16-board-vietnam.png` — vành bàn 40 ô ghép thử đầy đủ cho **Dải đất** (×4).
- `a16-board-classic.png` — vành bàn 40 ô ghép thử đầy đủ cho **Phố Giấy** (×4).
