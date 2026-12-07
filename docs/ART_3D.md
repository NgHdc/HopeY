# Bàn cờ 3D bằng three.js: sa bàn pixel (đề xuất B, 2026-12-07)

Người dùng duyệt hướng **B** ngày 2026-12-07. Bước đầu là **bản thử A20** do Agy làm. Chưa đụng vào game. Bản 0.11 (Mọi màn hình) tạm hoãn.

## 0. Vì sao làm lại

Bàn hiện tại (bố cục `go`, CSS 3D cộng sprite stack) có các vấn đề sau. Ảnh tham khảo: chụp ván Dải đất có đủ nhà.

1. **Ô luật chơi và cảnh vật là một.**
   - Nhà và địa danh đứng ngay trên ô có chữ, che chữ và che ô bên cạnh.
   - Cầu Rồng to gấp mấy ô, đứng trên một khối đất, không có sông bên dưới.
2. **Mỗi ô một kiểu nền** (cát, nước, gạch, cỏ), không có phần chuyển tiếp, nên giáp nhau thành vệt cắt.
3. **Bản đồ giữa bàn là tranh phẳng**, không liên quan gì tới đường đi.
4. **Tỉ lệ lộn xộn:** nhà, tháp, cầu và người chơi không theo một thước đo chung.

## 1. Học từ game đang bán

| Game | Lấy gì |
|---|---|
| Fortune Street / Itadaki Street | Ô là viên gạch trên đường. Cửa hàng đứng trên lô đất **cạnh** đường và lớn dần. |
| Mario Party Jamboree | Bàn là một thế giới liền mạch, ô là đĩa tròn trên lối đi. |
| Monopoly GO | Viền gọn và phẳng. Công trình lớn xây ở khu trung tâm. |
| Dorfromantik, Townscaper | Mỗi cạnh ô có loại địa hình, máy tự ghép phần chuyển tiếp (lưới đôi). Sông chảy liền qua nhiều ô. |
| Islanders, Tiny Glade | Sa bàn 3D, ánh sáng mềm, bóng đổ thật. |
| 3D pixel kiểu t3ssel8r | Dựng 3D, render độ phân giải thấp rồi phóng to: giữ chất pixel, có ánh sáng và góc quay. |

## 2. Nguyên tắc bố cục mới

1. **Tách ba lớp:**
   - **Đường:** vành đường đất hoặc đá liền mạch.
   - **Ô:** phiến đá thấp trên đường, chỉ cao 1–2 px. Chỉ có màu quận và số ô, **không có chữ**: tên và giá do UI HTML vẽ khi chạm hoặc hover vào ô.
   - **Lô đất:** nằm sát mép ngoài của đường, mỗi ô có một lô.
2. **Nhà mọc trên lô, không bao giờ trên ô.** Cấp 1–4 là thêm nhà trong lô, cấp phố là một khối lớn. Không có công trình nào được vượt khỏi lô của nó.
3. **Địa danh lớn đặt ở giữa bàn, đúng địa hình:** Cầu Rồng bắc qua sông thật, Hồ Gươm là mặt nước. Khi ô chủ (ví dụ ô Đà Nẵng) có chủ, địa danh đổi màu cờ hoặc sáng đèn. Ô trên viền chỉ có biểu tượng nhỏ.
4. **Mặt đất liền một khối:**
   - Dùng heightmap thấp (đồng bằng, đồi, núi phía tây; biển phía đông với map Việt Nam).
   - Sông cắt ngang đường thì đường có cầu nhỏ đúng tỉ lệ.
   - Giữa các vùng cỏ, cát, nước có chuyển tiếp tự động, không cắt vuông.
5. **Một thước đo chung:**
   - Người chơi cao khoảng 0,5 ô, nhà cấp 1 khoảng 0,6 ô, phố khoảng 1,2 ô.
   - Địa danh trung tâm không quá 2,5 ô.
6. **Camera:** góc cố định khoảng 45°, xoay được 4 hướng và zoom bằng chụm hoặc lăn chuột. Không tự bám theo từng bước đi.

## 3. Kỹ thuật

1. **three.js** bản ổn định mới nhất, ES module, **chép vào repo** (`design/lab/vendor/three/`, giữ file LICENSE và ghi số phiên bản).
   - Không npm, không build, không gọi CDN lúc chạy.
   - Chỉ chép những file cần: `three.module.js`, OrbitControls nếu dùng.
2. **Lọc pixel:**
   - Render vào render target nhỏ hơn màn hình: chia 3 trên máy tính, chia 2 trên điện thoại.
   - Phóng to bằng `NearestFilter`. Màu toon 3 bậc theo bảng màu A1.
   - Viền tối `#1B263B` 1 px bằng edge pass (normal + depth). Nếu nặng thì dùng inverted hull.
3. **Ánh sáng:**
   - 1 đèn hướng có bóng đổ (shadow map 1024, PCF) và 1 đèn môi trường.
   - Bật hoặc tắt bóng tùy máy.
4. **Tài nguyên (thứ tự ưu tiên):**
   - **a. Voxel từ lát cắt sẵn có:**
     - `assets/stacks/out/*.png` là các lát ngang, nên dựng lại thành khối voxel (`InstancedMesh` hoặc gộp mặt) là ra mô hình 3D giữ nguyên nét vẽ cũ.
     - Làm trước với Cầu Rồng (`dn-cau-rong-pixel`) và một nhà.
   - **b. Mô hình CC0:** KayKit, Kenney, Quaternius (định dạng glTF). Tô lại theo bảng màu A1 và ghi nguồn vào `SOURCES.md`.
   - **c. Dựng bằng code:** hộp, khối đùn cho nhà, cây, đá.
5. **Hiệu năng** (đo trong lab, in ra màn hình):
   - Từ 50 hình/giây trở lên trên laptop GPU tích hợp, khi có 40 ô, 22 lô đất đủ nhà, 4 người chơi và 5 địa danh.
   - Dưới 300 lần vẽ mỗi khung (`renderer.info.render.calls`).
   - Lần tải đầu dưới 1,5 MB, không tính three.js.
6. **Hợp đồng cho lúc ghép** (lab viết theo dạng này để Claude và Codex ghép về sau):
   ```js
   const board = createBoard3D(canvas, { map: 'vietnam' });
   board.update(view);                 // view = viewFor(S, seat): owner, houses, players[].pos, xl.layout/seen
   board.tileScreen(i)                 // → {x, y} toạ độ màn hình của ô i, để UI HTML gắn nhãn, popup
   board.pick(x, y)                    // → chỉ số ô hoặc -1
   board.moveToken(seat, path, onDone) // quân nhảy từng ô (squash & stretch)
   board.dispose()
   ```
   Không đọc DOM ngoài canvas, không tự tính luật.

## 4. Bản thử A20 (Agy)

**Phạm vi:** cạnh dưới bàn Dải đất, ô 0–10, cộng một phần góc giữa bàn có sông và Cầu Rồng. Chưa cần đủ 40 ô.

**File:** chỉ thêm file mới:
- `design/lab/board-three.html`
- `design/lab/three/*.js`
- `design/lab/vendor/three/**`
- `assets/3d/**` cùng `assets/3d/SOURCES.md`
- `design/lab/check/a20-*.png`
- `docs/agents/agy.md`

**Lab phải có:**
1. 11 ô trên đường liền, lô đất cạnh mỗi ô. Một nút xây nhà cấp 0 → 4 → phố trên 3 lô.
2. Sông cắt qua đường, đường có cầu nhỏ. Cầu Rồng ở phía trong bàn, bắc qua sông.
3. 3 quân cờ, bấm nút để một quân nhảy từ ô 0 tới ô 7.
4. Công tắc lọc pixel bật/tắt, công tắc bóng đổ, nút xoay camera 4 hướng.
5. Góc màn hình hiện hình/giây và số lần vẽ.
6. Chạm hoặc hover vào ô thì hiện nhãn HTML (tên, giá) qua `tileScreen(i)`.

**Nộp:**
- 6 ảnh `a20-{1440,390}-{thuong,nha,camera}.png`.
- Mỗi ảnh chụp có lọc pixel. Thêm một ảnh tắt lọc để so: `a20-1440-mo.png`.
- Một ảnh ghép đặt cạnh ảnh bàn hiện tại để người dùng so.
- Ghi số đo hiệu năng vào `docs/agents/agy.md`.

**Chụp ảnh:** Edge headless cần `--use-angle=swiftshader --enable-unsafe-swiftshader` thì WebGL mới chạy, ghi rõ nếu số hình/giây đo bằng phần mềm. Nếu không chụp được thì nhờ người dùng mở lab trên máy thật.

**Xong khi:** người dùng xem ảnh và chọn đi tiếp B, hoặc quay về A (giữ 2D, chỉ sắp lại bố cục theo mục 2).

## 5. Nếu đi tiếp B (chưa giao)

| Bước | Ai | Việc |
|---|---|---|
| A21 | Agy | Đủ 40 ô, 22 lô, địa danh trung tâm, heightmap cho cả 2 map |
| U17 | Codex | `src/render/board3d.js` theo hợp đồng mục 3.6, test hợp đồng, công cụ ghép chuyển tiếp nền |
| K7 | Claude | Ghép vào `goHtml` / `main.js`; sương Xóm lạ, hội làng, lệ làng; giữ bố cục cũ làm dự phòng khi máy không có WebGL |
| T3 | Claude | e2e online với bàn 3D, đo trên điện thoại |
