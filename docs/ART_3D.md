# Bàn cờ 3D bằng three.js: sa bàn "nét mực" (cập nhật 2026-12-07)

> **Đổi style 2026-12-07 (người dùng):** sau khi xem A20, người dùng chọn art style kiểu **Messenger** (Abeto, 2025, cũng làm bằng three.js) thay cho lọc pixel. Mục **S** dưới đây thay cho mọi chỗ nói "lọc pixel", "voxel", "pixel" ở các mục 2–4. Bố cục (tách đường, ô, lô đất; địa danh ở giữa) giữ nguyên.
> Chỉ học **kỹ thuật** (tô phẳng, nét mực, màu dịu). Không chép nhân vật, font, giao diện, logo hay bảng màu của Messenger. Chủ đề và đồ vật là của Phố Giấy và Việt Nam.

## S. Style "nét mực" (thay cho lọc pixel)

Quan sát Messenger (chụp trong game 2026-12-07):
- **Tô phẳng 2 tông:** sáng và bóng, ranh giới cứng, không chuyển màu mượt. Bóng nghiêng về màu lạnh (xanh xám), không phải màu đen.
- **Nét mực:** đường viền tối, mảnh, hơi run như vẽ tay. Có ở viền ngoài và các nếp chính. Vật ở xa có nét mảnh hơn.
- **Màu dịu:** trời ngọc lam, xanh xô thơm, xám ấm. Chỉ một hai màu nhấn đậm (áo cam, nút vàng).
- **Trời và mây:** mảng màu phẳng, mép mây răng cưa như vệt cọ. Tán cây là từng chùm có vân lá vẽ tay.
- **Nhân vật 3D,** tỉ lệ khoảng 5 đầu, mặt vẽ nét đơn giản.
- **Đồ vật đời thường nhiều chi tiết:** cột điện, rào chắn, biển báo.
- **Giao diện vẽ tay:** khung trắng viền đậm hơi méo, chữ in hoa viết tay, 1–2 màu nhấn.

Kỹ thuật cho Phố Giấy (mọi thông số đo được — màu nét, độ dày nét, bóng nhuộm, độ bão hòa tối đa, lệch sắc, tỉ lệ, ngân sách tam giác/lần vẽ, kích thước chạm — đặt trong `assets/3d/style-<map>.json`, xem `docs/DESIGN_FORMULA.md`):
1. **Tô phẳng:**
   - `MeshToonMaterial` hoặc shader riêng: 2 bậc sáng (thêm bậc 3 cho vùng rất tối), bóng nhuộm màu lạnh theo `shadowTint` trong file style.
   - Dùng bóng đổ thật (shadow map), mép bóng cứng.
2. **Nét mực (hậu kỳ):**
   - So độ sâu + pháp tuyến (Sobel) ở **độ phân giải thật**.
   - Nhiễu dịch nhẹ tọa độ để nét run như vẽ tay. Viền ngoài dày hơn nếp bên trong theo `ink.outerPx` / `ink.innerPx`, dùng màu `ink.color`.
   - Tham khảo kỹ thuật kiểu "Moebius post-processing" phổ biến trong cộng đồng three.js.
3. **Không còn lọc pixel.** Nhân vật là **mô hình 3D thật** (đã có 12 file `assets/avatars/lab/*-rigged.glb` từ đợt Mesh2Motion), tô cùng shader. Nhờ vậy hết vấn đề nhân vật mờ.
4. **Mô hình:**
   - Low-poly gọn (nhà ống, mái ngói, cột điện, cây chùm). Style chủ yếu đến từ shader, bảng màu và nét, nên mô hình CC0 (Kenney, KayKit, Quaternius) dùng được sau khi tô lại.
   - Địa danh làm riêng theo đường làm nhân vật trước đây (ảnh → mesh → chỉnh).
   - Voxel lập phương A20 không dùng tiếp. **Mô hình sprite stack cũ (38 mẫu) được dùng lại làm cảnh vật** dưới dạng giấy cắt lớp: mỗi lát thành tấm đùn có viền trơn, màu ánh xạ về bảng màu dịu giữ nguyên sắc gốc trong giới hạn `maxHueShift`, tô cùng shader và nét mực (người dùng yêu cầu 2026-12-07, việc S3).
5. **Bảng màu & ngôn ngữ thiết kế theo map:**
   - Dải đất: trời ngọc lam nhạt, ruộng xanh, ngói đỏ gạch, đất son; nhấn vàng.
   - Phố Giấy: giấy ngà, mực xanh đen, đỏ son; như một mô hình giấy.
   - Mỗi map có một file ngôn ngữ thiết kế `assets/3d/style-<map>.json` tham chiếu bảng màu cùng thư mục (`palette-<map>.json`).
   - Ngưỡng đo OKLCH của Dải đất (`assets/3d/style-vietnam.json`): `maxChroma: 0.20` (nhỉnh hơn vật thể đậm nhất S5 `0.182` `#C93A2B`, vẫn chặn màu chói như `#FF0000` `0.258`); `maxLightness: 0.94` (nhỉnh hơn vật thể thường sáng nhất S5 `0.938` `#EFEAE0` / `0.930` `#EFE7D8`, chặn trắng gắt `#FFFFFF` `1.0`; Cầu Hàm Rồng S5 đo `0.813` nhưng nổi sáng trên nền sông `0.665` nên đã hạ riêng xuống `≤ 0.727`); `accentIds` chỉ miễn trần sáng cho 3 quân người chơi (`player-0-non-la`, `player-1-xich-lo`, `player-2-ao-dai`).
   - Kiểm tra cảm giác (văn xuôi, không đo bằng số): câu kiểm tra *"Sa bàn có trông như một bức tranh tô phẳng vẽ nét mực tay về dải đất Việt Nam, dịu mắt và gọn gàng không?"*; bóng lạnh rõ ranh giới; lan can không lặp đều như máy.
6. **Giao diện cùng style:** bỏ khung pixel 9 ô và VT323 trong màn chơi.
   - Khung giấy trắng viền mực hơi méo (SVG hoặc `border-image`).
   - 1 font viết tay **có dấu tiếng Việt** cho chữ, 1 font khối cho tiêu đề và số.
   - Font phải hỗ trợ đầy đủ tiếng Việt, kiểm từng dấu.
7. **Hiệu năng:**
   - Nét mực là 1 lần vẽ toàn màn hình. Shadow map độ phân giải cao hơn trên máy tính, giảm trên điện thoại; chất lượng thấp tắt bóng và hạ độ phân giải render.
   - Mọi giới hạn lần vẽ, tam giác theo loại vật thể và dung lượng tải đầu nằm trong mục `budgets` của `assets/3d/style-<map>.json`.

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
