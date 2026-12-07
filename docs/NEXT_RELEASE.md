# Kế hoạch bản 0.11.0 · Sa bàn (làm lại art bàn cờ + UI)

> Viết 2026-12-07, sau khi phát hành 0.10.0 · Lệ làng (`main` = `f12f140`) và xem bản thử A20 (sa bàn three.js của Agy).
> Phiên Claude mới đọc file này trước tiên. Thiết kế bàn 3D: `docs/ART_3D.md`. Lộ trình: `docs/ROADMAP.md`.
> Kế hoạch 0.10.0 cũ: `git show v0.10.0:docs/NEXT_RELEASE.md`.

## Tình trạng
- 2026-12-07: người dùng xem A20 và khen "đẹp lắm", nhưng **nhân vật nhìn không rõ nét**. Duyệt làm tiếp hướng B (three.js). Viết kế hoạch này. Chưa giao việc.
- Các file A20 đang được chép tạm (chưa commit) vào thư mục làm việc của Claude để người dùng xem qua server dev. Bản gốc nằm trên nhánh `agy/assets` (`86619df`).

## 1. Đang ở đâu

| Thứ | Trạng thái |
|---|---|
| Bản chính | **0.10.0** (tag `v0.10.0`), PROTOCOL 7, SCHEMA 5 |
| Bàn hiện tại | Bố cục `go`: CSS 3D nghiêng, sprite stack, mặt đất `src/render/ground.js`. Nhà đứng trên ô, nền mỗi ô một kiểu, bản đồ giữa bàn phẳng (`docs/ART_3D.md` mục 0) |
| Bản thử A20 | `design/lab/board-three.html` + `design/lab/three/*.js` (11 file), three.js 0.187.0 chép trong `design/lab/vendor/three/`. 252–289 lần vẽ mỗi khung, khoảng 144 KB tài nguyên. Hình/giây trên máy thật **chưa đo** |
| Hoãn | 0.11 Mọi màn hình cũ chuyển thành 0.12. A18 màu cho người mù màu đi cùng mục UI ở bản này (U19) |

## 2. Mục tiêu 0.11.0

**Bàn cờ thành một sa bàn 3D liền mạch có lọc pixel:**
- ô nằm trên đường;
- nhà mọc trên lô đất cạnh ô;
- địa danh lớn đứng ở giữa bàn, đúng địa hình;
- nhân vật sắc nét.

**Giao diện quanh bàn được làm lại cho gọn và thống nhất.** Luật, online và bot giữ nguyên.

**Xong khi (cổng phát hành):**
1. Cả 2 map (Dải đất, Phố Giấy) và chế độ Xóm lạ (sương, hội làng, lệ làng) chạy trên sa bàn, online 3 máy.
2. **Nhân vật nét:** 1 điểm ảnh sprite = đúng 2 hoặc 3 điểm màn hình (số nguyên), không nhòe, không lẫn viền. Ảnh kiểm phóng to thấy rõ.
3. **Hiệu năng:**
   - Laptop GPU tích hợp ≥ 50 hình/giây.
   - Điện thoại tầm trung ≥ 30 hình/giây.
   - ≤ 300 lần vẽ mỗi khung.
   - Tải lần đầu ≤ 2 MB, kể cả three.js.
4. **Máy không có WebGL**, hoặc người chơi chọn "Đồ họa: Đơn giản": tự dùng bố cục cũ, không lỗi.
5. **Giao diện:**
   - Ở 1440 và 390 không chữ nào bị tràn hay xuống dòng vụng.
   - Chỉ dùng 2 font trong màn chơi.
   - Mọi nút đều dùng được bằng ngón tay (≥ 44 px).
6. `npm test`, test render và e2e xanh. Người dùng chơi thử trên `/next/` bằng 2 máy (có 1 điện thoại).

## 3. Vấn đề cần sửa

### Art (từ A20 và bàn hiện tại)

| # | Vấn đề | Hướng sửa | Việc |
|---|---|---|---|
| P1 | **Nhân vật mờ.** Sprite 32×32 bị vẽ vào khung 480×300 chỉ còn khoảng 18 điểm, rồi viền tối đè lên | Vẽ nhân vật ở **lớp riêng, độ phân giải thật**, phóng nguyên lần (×2/×3), bám lưới điểm màn hình. Bị nhà che thì hiện bóng mờ xuyên khối như bàn cũ | U18 + A21 |
| P2 | Lô đất trống là tấm màu be phẳng | Bãi cỏ có rào thấp. Có chủ thì cắm cờ màu người chơi. Xây thì lát nền đá. Cầm cố thì cỏ úa kèm bảng gỗ | A24 |
| P3 | Biểu tượng trên ô to và rối | Ô chỉ có dải màu quận cộng biểu tượng 16 px. Tên và giá hiện bằng nhãn HTML | A26, U20 |
| P4 | Góc bàn và mép đường trống trơn | 4 góc thành công trình riêng (cổng Xuất phát, đồn, đình hội làng, chốt) | A22 |
| P5 | Điện thoại chật, cảnh nhỏ | Camera tự lại gần lượt đang chơi (kiểu Fortune Street), chạm đúp để xem toàn bàn | K7 |
| P6 | Bản đồ giữa bàn rời rạc | Địa hình thật: núi phía tây, biển phía đông, sông cắt qua đường. Địa danh lớn ở giữa | A22, A23 |

### UI (bàn `go` hiện tại, ảnh chụp 2026-12-07)

| # | Vấn đề | Hướng sửa | Việc |
|---|---|---|---|
| Q1 | 3 kiểu chữ lẫn nhau: pixel VT323, chữ nghiêng có chân (ô xúc xắc), Inter (ngăn kéo) | Màn chơi dùng 2 font: pixel cho số, tiêu đề, nút; một font thường cho câu dài. Bỏ chữ nghiêng có chân trong màn chơi | U19 |
| Q2 | Ô xúc xắc trắng to ở góc trái, che bàn | Xúc xắc 3D lăn ngay trên sa bàn. Câu sự kiện thành dải chữ ngắn trên khay hành động | U19, K10 |
| Q3 | Hàng người chơi đè lên mép bàn, hũ quỹ chen vào | Thẻ người chơi gọn (ảnh, tiền, uy tín) xếp dọc bên trái trên máy tính, ngang trên cùng trên điện thoại. Hũ quỹ đứng riêng cạnh đình giữa bàn | U19 |
| Q4 | Tab ngăn kéo xuống dòng ("Đất của Minh · 0") | Tab chỉ có biểu tượng và chữ ngắn (Đất · Nhật ký · Sổ tay · Hương ước · Chat), số đặt trong huy hiệu | U19 |
| Q5 | Khay hành động rộng, nút phụ nằm lệch | Một nút chính to, nút phụ nhỏ hơn cạnh bên, khay rộng theo nội dung | U19 |
| Q6 | Thẻ đất bật lên che bàn ở góc phải | Nhãn nhỏ gắn ngay trên ô qua `tileScreen(i)`. Thẻ đầy đủ là tấm trượt lên từ dưới | U20 |
| Q7 | Màu quận khó phân biệt với người mù màu (A18) | Áp bộ màu A18 người dùng chọn, kèm hoa văn quận trên dải ô | U19 (chờ người dùng chọn) |

## 4. Quy tắc chung cho mọi việc

1. **Mật độ điểm ảnh:**
   - Mọi lát voxel, texture và tile thì 1 điểm ảnh = 1 điểm của khung vẽ nhỏ.
   - Riêng nhân vật, biểu tượng và chữ: vẽ ở lớp độ phân giải thật, phóng nguyên lần.
   - Không cho phép phóng không nguyên lần (0,72 lần…).
2. **Bảng màu:** A1 (`design/themes/palettes.md`), viền `#1B263B`, ánh sáng từ trên–trái, toon 3 bậc.
3. **Thước đo:**
   - 1 ô = 1 đơn vị.
   - Người chơi cao 0,5. Nhà cấp 1 cao 0,6. Phố cao 1,2. Địa danh không quá 2,5.
   - Lô đất 1 × 0,9.
4. **Lớp vẽ (từ dưới lên):**
   - (1) Sa bàn ở khung nhỏ;
   - (2) phóng to;
   - (3) nhân vật và biểu tượng ở độ phân giải thật;
   - (4) HTML: nhãn, khay, ngăn kéo, cửa sổ.
5. **Hợp đồng `createBoard3D`:** `docs/ART_3D.md` mục 3.6. Thêm 3 hàm:
   - `focus(i | null)`: camera lại gần ô, hoặc về toàn bàn;
   - `setQuality('high'|'low')`;
   - `fx(name, i)` cho hiệu ứng: khói xây nhà, mây tan, xu bay.
6. **Không tự tính luật:** bàn 3D chỉ đọc `viewFor(S, seat)`. Máy khách không được nhận gì nhiều hơn bây giờ.

## 5. Việc chi tiết

### 5.1 Agy (art, `agy/assets`)

**A21 · Nhân vật rõ nét** (đợt 1, làm trước)
- Xuất lại 12 nhân vật thành sheet 32×32 sạch:
  - viền ngoài 1 px `#1B263B`;
  - mỗi nhân vật 4 hướng × (đứng 2 khung, nhảy 3 khung);
  - không khử răng cưa, nền trong suốt.
- Thêm **bản 48×48** cho 3 nhân vật để so trên điện thoại.
- Làm thêm vòng màu người chơi dưới chân, cùng mũi tên "bạn" 16 px.
- File: `assets/avatars/**`, `assets/3d/tokens/**`, ảnh kiểm `assets/3d/check/a21-*.png` (phóng 4 lần, cạnh nhau: cũ, mới 32, mới 48).

**A22 · Sa bàn Dải đất đủ 40 ô** (đợt 1)
- Địa hình:
  - heightmap thấp (núi phía tây, đồng bằng, biển phía đông);
  - 2 con sông cắt qua đường (Hồng, Hàn), có cầu nhỏ đúng tỉ lệ.
- Đường và ô:
  - đường liền chạy vòng;
  - 4 góc là công trình riêng;
  - 22 lô đất ở mép ngoài.
- Giữa bàn có 5 địa danh dựng voxel từ `assets/stacks/out`: Hồ Gươm và Tháp Rùa, Cầu Rồng, Chợ Bến Thành, Cầu Cần Thơ, và một địa danh tùy chọn. Mỗi địa danh gắn với một quận, đổi cờ và sáng đèn khi quận có chủ.
- Ngân sách: ≤ 250 lần vẽ khi chưa có nhà.
- File: `design/lab/three/maps/vietnam.js` (dữ liệu bố cục, không có logic), `assets/3d/**`.

**A23 · Sa bàn Phố Giấy (classic)** (đợt 2)
- Thành phố bên sông:
  - phố cổ phía bắc;
  - cảng phía đông;
  - vườn và hồ phía nam.
- Dùng lại bộ khối của A22, đổi bảng màu.
- File: `design/lab/three/maps/classic.js`.

**A24 · Lô đất và nhà** (đợt 2)
- Các trạng thái lô:
  - trống: cỏ và rào;
  - có chủ: cờ màu người chơi;
  - cấp 1–4: thêm nhà;
  - phố: một khối liền;
  - cải tạo: giàn giáo;
  - cầm cố: cỏ úa, bảng gỗ.
- Mỗi map một bộ nhà: Dải đất là nhà ống mái ngói, Phố Giấy là nhà giấy gấp.
- Hiệu ứng mọc lên có co giãn (squash & stretch), khói pixel.

**A25 · Xóm lạ trên sa bàn** (đợt 2)
- Mây sương voxel che ô và lô; mở ô thì mây tan rồi nhà mọc.
- Ô hội làng có cờ phướn.
- **Đình làng ở giữa bàn**, trong có hũ quỹ đình 4 bậc theo số quỹ (thay hũ HTML trên thanh người chơi).

**A26 · Biểu tượng ô 16 px** (đợt 1, nhỏ)
- Một bộ biểu tượng dùng chung: ga, tiện ích, thuế, Vận mệnh, Cơ hội, hội làng, 4 góc.
- Đặt trên dải màu quận của ô, thay chữ và biểu tượng to hiện nay.

### 5.2 Codex (bộ vẽ + UI lab, `codex/art-pipeline`)

**U17 · Bộ vẽ sa bàn chính thức** (đợt 1)
- Chuyển code lab A20 thành `src/render/board3d.js` (cùng các module con trong `src/render/three/`), đúng hợp đồng ở mục 4.5.
- three.js chép vào `vendor/three/` ở gốc repo, có LICENSE và số phiên bản.
- Test trong `tests/render/board3d.test.mjs`: các hàm thuần (bố cục ô, `tileScreen`, `pick`, chọn khung sprite) chạy không cần WebGL.
- Ước lượng số lần vẽ cho 2 map.
- `detectWebGL()` cho Claude dùng để chuyển về bố cục cũ.

**U18 · Lớp nhân vật nét** (đợt 1, sau khi U17 có khung)
- Lớp thứ hai vẽ ở độ phân giải thật: nhân vật, vòng màu, biểu tượng.
- Vị trí lấy từ phép chiếu của cảnh, rồi làm tròn tới điểm màn hình nguyên. Phóng nguyên lần (×2 trên máy tính, ×3 trên điện thoại có DPR 3).
- Bị nhà che thì vẽ bóng mờ: so với bản độ sâu của khung nhỏ.
- Lab: `design/lab/tokens-crisp.html`, ảnh kiểm 1440, 390 và phóng 4 lần.

**U19 · Bộ giao diện quanh sa bàn** (đợt 2)
- Lab `design/lab/hud.html` có 6 trạng thái:
  - tới lượt mình;
  - lượt người khác;
  - mua đất;
  - hội làng;
  - trình làng;
  - điện thoại dọc.
- Sửa các vấn đề Q1–Q5 và Q7. CSS mới viết trong `design/themes/hud.css`. Codex ghi đề xuất đổi `view.js` vào `docs/agents/codex.md`, Claude sửa.
- Ảnh kiểm `u19-{1440,390}-*.png`.

**U20 · Nhãn và thẻ gắn trên ô** (đợt 2)
- Nhãn nhỏ (tên, giá, chủ) bám theo `tileScreen(i)`, tự né mép màn hình.
- Thẻ đất đầy đủ là tấm trượt lên từ dưới, kéo xuống để đóng.

### 5.3 Claude (ghép, engine, `dev`)

**K7 · Ghép sa bàn vào game** (đợt 1 làm khung, đợt 2 làm đủ)
- Canvas nằm **ngoài** phần `render()` vẽ lại, nên không bị tạo lại mỗi lần đổi trạng thái.
- `main.js` gọi `board.update(view)`.
- Hàng đợi hoạt ảnh `show()` dùng `moveToken`. Con dấu, tiền nảy, lệ làng gắn tọa độ qua `tileScreen`.
- Camera `focus` theo lượt.

**K8 · Xóm lạ trên sa bàn** (đợt 2): sương và mở ô, hội làng, lệ làng (banner, đình, quỹ).

**K9 · Chọn đồ họa** (đợt 1)
- Nút "Đồ họa: 3D / Đơn giản" trong menu, lưu trên máy.
- Không có WebGL thì tự dùng bố cục cũ.
- Hình/giây dưới 25 trong 5 giây thì gợi ý chuyển sang Đơn giản.

**K10 · Ghép giao diện U19 và U20** vào `view.js` / `style.css` (đợt 3).

**T3 · Test** (đợt 3)
- e2e bật WebGL (SwiftShader) gồm ván thử, online 3 máy, Xóm lạ.
- Chụp 1440 và 390.
- Kiểm máy khách không nhận thêm dữ liệu.

**R11 · Phát hành 0.11.0** (sau khi người dùng chơi thử).

## 6. Thứ tự và cổng duyệt

```
Đợt 1  Agy A21 → A26 → A22   │ Codex U17 → U18     │ Claude K9, khung K7
        ── Cổng 1 (người dùng): nhân vật đã nét chưa? (ảnh A21 + U18), Dải đất đủ 40 ô (ảnh A22)
Đợt 2  Agy A24, A25, A23     │ Codex U19, U20      │ Claude K7 đủ, K8
        ── Cổng 2 (người dùng): giao diện mới (ảnh U19), chọn màu A18
Đợt 3                          Codex sửa theo góp ý │ Claude K10, T3
        ── Cổng 3: chơi thử /next/ (2 máy, có điện thoại), đo hình/giây máy thật → R11
```

- `call_agent` chạy từng agent một, nên Claude giao xen kẽ: Agy A21 → Codex U17 → Agy A26/A22 → Codex U18.
- Mỗi agent commit theo mốc nhỏ, vì phiên hay hết giờ.
- Merge vào `dev` chỉ khi người dùng đồng ý.

## 7. Rủi ro

| Rủi ro | Cách giữ |
|---|---|
| Máy yếu hoặc điện thoại không đủ 30 hình/giây | `setQuality('low')`: tắt bóng, khung nhỏ hơn. Vẫn chậm thì về bố cục cũ (K9) |
| Lớp nhân vật lệch khỏi cảnh khi xoay hoặc phóng | Cùng một ma trận camera, làm tròn sau khi chiếu, test `tileScreen` trong U17 |
| Bố cục mới làm hỏng online | Bàn 3D chỉ đọc `view`. Không đổi PROTOCOL / SCHEMA. T3 chạy online 3 máy |
| Việc quá lớn cho một bản | Phố Giấy (A23) có thể giữ bố cục cũ ở 0.11 và lên sa bàn ở 0.11.x |
