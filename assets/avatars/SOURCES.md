# Nguồn avatar nhân vật (`assets/avatars/`)

Mọi avatar trong thư mục này đều do dự án tự vẽ dạng **sprite pixel 2D có hoạt ảnh** ở kích thước gốc (32×32/khung, sheet 128×128, chân dung 48×48, nền trong suốt, không khử răng cưa, viền ngoài 1px `--ink`, mỗi sheet ~2,0–2,6 KB < 20 KB). Không dùng ảnh của tác giả bên ngoài.
*(Các bản avatar SVG vector cũ của A2/A3 đã được gỡ bỏ theo kế hoạch A3p.)*

## Công cụ & quy chuẩn chung
- **Công cụ:** Python 3 + Pillow + NumPy, vẽ từng pixel theo mảng RGBA từ bảng màu `design/themes/palettes.md`.
- **Cấu trúc sheet `<id>.png` (192×192 = 6×6 ô 32×32, mở rộng từ 128×128 ở A11):**
  - Hàng 0: `idle` (4 khung, 4 fps) — đứng thở, chớp mắt.
  - Hàng 1: `walk` (4 khung, 8 fps) — bước đi quay phải (lật ngang là đi trái).
  - Hàng 2: `happy` (4 khung, 6 fps) — nhảy vui, giơ tay, lấp lánh.
  - Hàng 3: `sad` (3 khung, 4 fps) — cúi đầu, giọt mồ hôi rơi.
  - Hàng 4: `jump` (4 khung, 10 fps, A11) — lấy đà nén nhẹ, bật cao + bóng nhỏ, hạ xuống, đáp đất kèm 2 đốm bụi nhỏ.
  - Hàng 5: `win` (6 khung, 8 fps, A11) — ăn mừng chiến thắng, nhảy liên hoàn kèm sao vàng và pháo giấy.

## A2p · 6 sprite Dải đất (`assets/avatars/vietnam/`, 2026-11-28)

| ID | Tên | Màu áo & đại diện | Tạo hình |
|---|---|---|---|
| `non-la` | Cô Hai | `#C93420` (đỏ son) | Áo bà ba đỏ son, nón lá vàng rơm, quai nón dưới cằm (không vắt ngang mặt), quang gánh tre + 2 thúng trái cây. |
| `xich-lo` | Bác Ba | `#F0A814` (vàng hoa mai) | Áo sơ mi vàng mai, khăn trắng vắt vai, mũ cối xanh rêu, ghi-đông xích lô có chuông vàng. |
| `ao-dai` | Minh Thư | `#D43F84` (hồng sen) | Áo dài hồng sen cổ cao, tà dài tới gối xẻ 2 bên lộ quần dài trắng, tóc dài đen cài nơ; tà áo bay rõ khi `walk`. |
| `ong-do` | Ông Đồ | `#177D8C` (xanh ngọc lam) | Áo the xanh ngọc viền vàng, khăn đóng, kính tròn, chòm râu bạc nhọn dưới cằm, cầm bút lông mực đỏ. |
| `ngu-dan` | Anh Năm | `#1D73B2` (xanh biển) | Áo sọc xanh biển – trắng, khăn đỏ buộc trán bay đuôi sau, mái chèo gỗ vắt chéo lưng. |
| `tha-dieu` | Bé Tí | `#1A7D43` (xanh lá mạ) | Áo thun xanh lá mạ sọc vàng + quần ngắn nâu, tóc chỏm dựng, dây thả con diều vàng-đỏ bay phía sau. |

## A3p · 6 sprite Phố Giấy (`assets/avatars/classic/`, 2026-11-28)

| ID | Tên | Màu áo & đại diện | Tạo hình |
|---|---|---|---|
| `chu-do` | Ông Lái Đò | `#1E74BA` (xanh sông) | Áo bà ba xanh sông, mũ rơm rộng vành đai đỏ, râu ngắn, mái chèo gỗ sau lưng. |
| `co-hoa` | Chị Hoa | `#BD3E6D` (hồng phấn) | Váy & tạp dề hồng phấn, tóc 2 búi cài hoa 5 cánh trắng-vàng, tay cầm bó hoa. |
| `tho-gom` | Bác Thợ Gốm | `#C7461E` (cam đất nung) | Áo cam đất nung + tạp dề nâu, khăn trắng chấm cam buộc trán, tay cầm bình gốm. |
| `be-den-long` | Bé Lồng Đèn | `#F0B41C` (vàng nắng) | Áo vàng nắng viền đỏ, 2 búi tóc tròn viền đỏ, tay xách đèn lồng đỏ sáng lung linh. |
| `co-vuon` | Chị Vườn Sen | `#1B7D44` (xanh lá vườn) | Áo & yếm xanh lá vườn, kính tròn, mũ vải xanh có mầm lá non mọc trên đỉnh. |
| `hai-dang` | Bác Hải Đăng | `#C73236` (đỏ – trắng hải đăng) | Áo sọc đỏ – trắng ngọn hải đăng (tách hẳn màu xanh của Ông Lái Đò), mũ thủy thủ trắng sao vàng, râu bạc gọn, đèn hiệu biển. |

## A11 · Mở rộng hoạt ảnh `jump` & `win` cho cả 12 nhân vật (2026-12-01)
- **Công cụ:** Python 3 + Pillow, mở rộng trực tiếp từ 12 sheet gốc A2p/A3p (`128×128` → `192×192`, 6×6 ô `32×32`, mỗi file 3,8–4,8 KB), giữ nguyên 4 hàng đầu (0..3) và bổ sung hàng 4 (`jump`, 4 khung, 10 fps) + hàng 5 (`win`, 6 khung, 8 fps).
- **Cập nhật:** `assets/avatars/vietnam/avatars.json`, `assets/avatars/classic/avatars.json` (thêm `anims.jump = [4, 4, 10]`, `anims.win = [5, 6, 8]`), kèm ảnh kiểm tra ×3 `assets/avatars/check/a11-vietnam-jump-win.png` và `assets/avatars/check/a11-classic-jump-win.png`.

## A15 · Thử nghiệm 3D + Mesh2Motion → Sprite pixel 32×32 (`assets/avatars/lab/`, 2026-12-02)
- **Công cụ:** `tools/art/make_chibi_glb.py` (Python 3 + NumPy, xuất glTF 2.0 `.glb` tương thích khung xương Human Rig của [Mesh2Motion](https://github.com/mesh2motion/mesh2motion-app), MIT / hoạt ảnh CC0) và `tools/art/glb_to_sprite.py` (Python 3 + Pillow + NumPy, đọc mọi GLB có `skins` + `animations`, rasterize trực giao cel-shading 3 bậc, thu về `32×32`, giảm màu về bảng màu A1, viền 1px `--ink`).
- **Phạm vi (chỉ để trong `lab/`, không ghi đè sprite đang dùng):** `assets/avatars/lab/non-la-mesh.glb`, `non-la-rigged.glb`, `non-la-3d.png`, `non-la-3d-raw.png`, `README.md`, và ảnh so sánh ×4 `assets/avatars/check/a15-mesh2motion-vs-hand.png`.

## A17 (bước đầu · 1 nhân vật Dải đất) · Cô Hai `non-la` từ 3D Mesh2Motion → 32×32 → sửa tay (2026-12-02)
- **Quy trình:** Nâng cấp lưới 3D low-poly chibi Cô Hai (tỷ lệ chibi mặt rộng, gắn thêm quang gánh tre + 2 thúng trái cây vàng/xanh trên `spine_02`, chỉnh biên độ 6 clip khớp Human Rig Mesh2Motion `Idle`/`Walk`/`Happy_Wave`/`Sad`/`Jump`/`Win_Cheer`) → xuất `assets/avatars/lab/non-la-mesh.glb` (28,9 KB) & `non-la-rigged.glb` (62,9 KB) → chạy `python -I tools/art/glb_to_sprite.py` ra bản thô `32×32` (`assets/avatars/lab/non-la-3d.png`) → **sửa tay toàn bộ 25 khung `32×32`** (khóa mắt/miệng/má hồng không lệch 1px, tách miệng khỏi quai nón dưới cằm, chỉnh 3 tông nón lá/áo bà ba/tạp dề kem/quang gánh, viền 1px `--ink`, bóng chân co khi nhảy, hiệu ứng chớp mắt/lấp lánh/mồ hôi/bụi đáp/pháo giấy) và dựng chân dung bán thân `48×48` từ chính mô hình 3D + sửa tay.
- **File cập nhật:** ghi đè `assets/avatars/vietnam/non-la.png` (`192×192`, 8,36 KB, 24 màu thuần A1, không khử răng cưa) và `assets/avatars/vietnam/non-la-portrait.png` (`48×48`, 942 B, 19 màu thuần A1).
- **Sao lưu lùi lại:** giữ nguyên bản vẽ tay cũ tại `assets/avatars/hand/vietnam/non-la.png` và `non-la-portrait.png`.
- **Ảnh so sánh ×4:** `assets/avatars/check/a17-vietnam.png` (Vẽ tay cũ vs 3D thô vs A17 3D + sửa tay + chân dung cũ/mới).

## A17 (Phố Giấy · phần 1/2 · 3 nhân vật đầu) · `chu-do`, `co-hoa`, `tho-gom` từ 3D Mesh2Motion → 32×32 → sửa tay (2026-12-03)
- **Quy trình:** Dựng 3 lưới 3D low-poly chibi theo đúng khung xương 16 khớp Human Rig của [Mesh2Motion](https://github.com/mesh2motion/mesh2motion-app) (`Idle`, `Walk`, `Happy_Wave`, `Sad`, `Jump`, `Win_Cheer`) bằng Python + NumPy → xuất `assets/avatars/lab/<id>-mesh.glb` (tư thế A-pose) & `<id>-rigged.glb` → chạy `python -I tools/art/glb_to_sprite.py ... --palette classic` ra bản thô `32×32` (`assets/avatars/lab/<id>-3d.png`) → **sửa tay toàn bộ 25 khung `32×32`** theo bảng màu A1 Phố Giấy (`design/themes/palettes.md`) với viền ngoài 1px `--ink` Phố Giấy `#1B263B`, bóng chân `(27, 38, 59, 110)` co khi nhảy, hiệu ứng chớp mắt (`idle`), lấp lánh (`happy`), giọt mồ hôi (`sad`), bụi đáp (`jump`), sao & pháo giấy (`win`) → dựng chân dung bán thân `48×48` mới trực tiếp từ bust 3D + sửa tay trong khung huy hiệu bo góc 2px `#1B263B`.
- **3 nhân vật đã hoàn thiện (ghi đè `assets/avatars/classic/`):**
  - `chu-do` (**Ông Lái Đò**, `#1E74BA`): mũ rơm rộng vành đai đỏ cam `#C7461E`, râu ngắn xám xanh, áo bà ba xanh sông + khăn trắng cổ, mái chèo gỗ sau lưng (`chu-do.png` 8,36 KB, `chu-do-portrait.png` 1,16 KB).
  - `co-hoa` (**Chị Hoa**, `#BD3E6D`): tóc đen 2 búi tròn cài hoa trắng 5 cánh nhụy vàng, váy hồng phấn + cổ áo trắng & khuy vàng, tay cầm bó hoa (`co-hoa.png` 7,06 KB, `co-hoa-portrait.png` 904 B).
  - `tho-gom` (**Bác Thợ Gốm**, `#C7461E`): tóc nâu, khăn trắng chấm cam đất nung buộc trán, áo cam đất nung + tạp dề nâu viền kem, tay cầm bình gốm miệng vàng (`tho-gom.png` 8,05 KB, `tho-gom-portrait.png` 926 B).
- **Sao lưu lùi lại:** bản vẽ tay cũ của cả 3 nhân vật lưu nguyên vẹn tại `assets/avatars/hand/classic/` (`chu-do*`, `co-hoa*`, `tho-gom*`).
- **Ảnh so sánh:** `assets/avatars/check/a17-classic-1.png` (Vẽ tay cũ vs A17 3D + sửa tay + chân dung cũ/mới + sheet 192×192).

## A17 (Phố Giấy · phần 2/2 · 3 nhân vật cuối — đủ 6/6 Phố Giấy) · `be-den-long`, `co-vuon`, `hai-dang` từ 3D Mesh2Motion → 32×32 → sửa tay (2026-12-04)
- **Quy trình:** Tiếp nối đúng quy trình phần 1/2: dựng 3 lưới 3D low-poly chibi theo đúng khung xương 16 khớp Human Rig của [Mesh2Motion](https://github.com/mesh2motion/mesh2motion-app) (`Idle`, `Walk`, `Happy_Wave`, `Sad`, `Jump`, `Win_Cheer`) bằng Python + NumPy → xuất `assets/avatars/lab/<id>-mesh.glb` (A-pose) & `<id>-rigged.glb` → chạy `python -I tools/art/glb_to_sprite.py ... --palette classic` xuất bản thô `assets/avatars/lab/<id>-3d.png` → **sửa tay toàn bộ 25 khung `32×32`** theo bảng màu A1 Phố Giấy (`design/themes/palettes.md`), viền ngoài 1px `--ink` Phố Giấy `#1B263B`, bóng chân `(27, 38, 59, 110)` co khi nhảy, hiệu ứng chớp mắt (`idle`), lấp lánh (`happy`), giọt mồ hôi (`sad`), bụi đáp (`jump`), sao & pháo giấy (`win`), biên đỉnh `min_y ≥ 1` không chạm mép trên → dựng chân dung bán thân `48×48` mới từ chính mô hình 3D + sửa tay trong khung huy hiệu bo góc 2px `#1B263B`.
- **3 nhân vật đã hoàn thiện (ghi đè `assets/avatars/classic/`):**
  - `be-den-long` (**Bé Lồng Đèn**, `#F0B41C`): tóc đen 2 búi tròn buộc dây đỏ son, áo vàng nắng viền cổ & gấu đỏ, tay xách đèn lồng đỏ phát sáng vàng (`be-den-long.png` 6,98 KB, `be-den-long-portrait.png` 740 B).
  - `co-vuon` (**Chị Vườn Sen**, `#1B7D44`): mũ vải xanh lá có 2 mầm lá non đỉnh mũ, kính tròn thanh mảnh, áo sáng + yếm xanh lá 2 khuy vàng, tay cầm chậu mầm sen hồng (`co-vuon.png` 7,62 KB, `co-vuon-portrait.png` 967 B).
  - `hai-dang` (**Bác Hải Đăng**, `#C73236`): mũ thủy thủ trắng dáng tròn thấp viền đỏ sao vàng, râu bạc gọn, áo thủy thủ sọc đỏ–trắng tách hẳn màu xanh Ông Lái Đò, tay xách đèn hiệu biển sáng vàng (`hai-dang.png` 7,75 KB, `hai-dang-portrait.png` 769 B).
- **Sao lưu lùi lại:** bản vẽ tay cũ của cả 3 nhân vật lưu nguyên vẹn tại `assets/avatars/hand/classic/` (`be-den-long*`, `co-vuon*`, `hai-dang*`).
- **Ảnh so sánh:** `assets/avatars/check/a17-classic-2.png` (Vẽ tay cũ vs A17 3D + sửa tay + chân dung cũ/mới + sheet 192×192).

## A21 · 12 nhân vật 3D nét mực (`assets/avatars/lab/*-rigged.glb`, 2026-12-08)
- **Công cụ:** Python 3 + NumPy (không dùng ảnh AI ngoài; chỉnh sửa trực tiếp 12 file `assets/avatars/lab/*-rigged.glb` đã dựng ở A15/A17, giữ nguyên 16 khớp Human Rig và 6 clip hoạt ảnh `Idle`, `Walk`, `Happy_Wave`, `Sad`, `Jump`, `Win_Cheer`).
- **Thay đổi:** tô lại màu đỉnh theo bảng màu dịu Việt Nam (`assets/3d/palette-vietnam.json` mục `inkStyle.characterAccents`, chuyển sang linear RGB chuẩn glTF 2.0, mỗi nhân vật đúng **1 màu nhấn riêng biệt**, mọi màu đạt OKLCH `C ≤ 0,182` và `L ≤ 0,923`); vẽ thêm mặt nét mực `#1B263B` (mắt đậm, lông mày mảnh, miệng cười cong) đọc rõ ở cỡ bàn cờ; chỉnh góc vành nón/mũ/khăn/râu (`non-la`, `chu-do`, `co-vuon`, `xich-lo`, `ngu-dan`, `ong-do`) và gắn cố định diều của `tha-dieu` vào vai bằng que tre; giữ ≤ 1 748 tam giác/nhân vật (`< 3 000`), tổng 12 GLB `664,0 KB → 701,9 KB`.
- **Trang thử & ảnh kiểm:** `design/lab/characters-ink.html` (kèm vòng màu người chơi dưới chân từ `design/lab/ink/characters.js` và hợp đồng `window.__styleReport()`), 5 ảnh kiểm `design/lab/check/a21-{closeup,board-scale,happy,sad,jump}.png` (`< 150 KB`/ảnh).
