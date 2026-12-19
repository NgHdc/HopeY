# Kế hoạch bản 0.11.0 · Sa bàn (làm lại art bàn cờ + UI, style "nét mực")

> Viết 2026-12-07, sau khi phát hành 0.10.0 · Lệ làng (`main` = `f12f140`). Phiên Claude mới đọc file này trước tiên.
> Thiết kế bàn 3D và style: `docs/ART_3D.md` (**mục S là style hiện hành**). Lộ trình: `docs/ROADMAP.md`.
> Kế hoạch 0.10.0 cũ: `git show v0.10.0:docs/NEXT_RELEASE.md`.

## Tình trạng
- **2026-12-19 (đọc trước):** người dùng yêu cầu đưa `dev` lên `main` → phát hành **0.11.1** (tag `v0.11.1`): 3D cho map Phố Giấy, vẫn tắt sẵn. Test 151, render 68, e2e online và e2e:3d qua; **hình/s trên máy thật chưa đo**. Rollback: `deploy/current.txt` → `v0.11.0`. Người dùng: **việc nặng giao Agy/Codex, Claude chỉ điều phối**. Hàng việc kế tiếp: **U26** (Codex, biểu cảm bàn Phố Giấy) → **A29** (Agy, lab dùng chung mã `src/render/three/classic/`) → **A30** (Agy, tên ô trong danh sách người chơi; được phép sửa `src/ui/**` riêng việc này). Sau đó: kiểm nhánh, hỏi merge. Để 0.11.2: Xóm lạ 3D, 5–6 người 3D.
- **2026-12-15 khuya:** A23a3 xong (Agy 13 commit, test 151 xanh). Subagent: đèn/đồi/sông đạt, khung 390 của mẫu chưa đạt (lề trái sát, nửa khung trống). **Người dùng duyệt thiết kế A23a3.** Đã cho chạy **A23b** (bàn 40 ô `design/lab/board-classic.html`, builder thuần cho Codex chuyển vào `src/render/three/`, khung 390 ≥ 55% bề rộng) trong hàng việc. Phiên sau: đọc `queue/queue.log` → subagent xem `a23b-*.png` → hỏi người dùng merge `agy/assets`.
- **A23b xong** (Agy 5 commit + 10 builder thuần `design/lab/ink/classic*.js`, test 151 xanh). Subagent: chưa đạt (~20 hình/s, 119k tam giác; nét mực nhạt, đồi đốm phẳng, lô trùng màu giấy, nền phẳng như gạch nổi). **Người dùng đồng ý chạy A23c** (hiệu năng ≤ 60k tam giác, nét mực đậm, nền trang sổ). Phiên sau: `queue.log` → subagent xem `a23c-*.png` → hỏi merge.
- **A23c xong** (Agy 4 commit, test 151 xanh): 119k→53k tam giác, 188→89 lần vẽ, ~20→63 hình/s (Agy đo). Subagent Claude: hiệu năng + lô xanh đạt; nét mực mảnh, đồi vẫn đốm nhạt, nền dưới còn trống, 390 bàn nhỏ ~45% trống (hình học màn dọc). Agy tự chấm ĐẠT (K16). Đã hỏi người dùng: xem ảnh rồi chọn merge hay thêm vòng.
- **2026-12-16:** người dùng đồng ý → **đã merge `agy/assets` (A23a3–A23c) vào `dev`** (`4127f4e`, test 151 xanh, chưa push). Đang chạy **U25** (Codex): chuyển 11 builder `classic*` vào `src/render/three/classic/`, `board3d.js` dựng cảnh Phố Giấy khi map classic, test ≤ 60k tam giác / ≤ 150 lần vẽ. Phiên sau: `queue.log` → kiểm nhánh Codex → subagent xem `tools/art/out/u25-classic-*.png` → hỏi merge → Claude mở `supports3d` cho map classic + e2e (K15: map × chế độ × số người) → Agy đổi import lab sang `src/render/three/classic/` (K13).
- **U25 xong** (Codex `fd3205b`, test 151 + render 65 xanh): `createBoard3D` gọi `createClassicBoard3D` khi map classic; 53k tam giác, 93–95 lần vẽ. Subagent: khớp lab ở 1440; 390 đủ 40 ô, bàn nhỏ. **Điểm yếu:** `getStyleReport` cổ điển gán cứng `floatingObjects/tileOverlaps/terrainOutside/powerLineConflicts = 0`, `layerCountsInView = counts`; test gán cứng `clouds: 4, riverRipples: 1` → đề xuất U25b đo thật (K13). Đang hỏi người dùng merge.
- **2026-12-16 tối:** đã merge U25 (`cd32b9e`). **U25b xong** (Codex tự commit `f475f0d`, `a6404a5`; render 68 xanh): báo cáo style Phố Giấy đo thật, dây điện `null` = không áp dụng, test đỏ trước khi nhấc cây/đạo cụ. **Đã merge (`646b6c4`, render 68 + test 151 xanh).** **Claude: mở `supports3d` cho map `classic`** (≤ 4 người, không Xóm lạ); e2e:3d thêm classic 1440/390, Phố Giấy 5 người và Xóm lạ → bản Đơn giản; tất cả qua (server riêng cổng 5181, `PYTHONIOENCODING=utf-8`). Tiếp: UI đọc vị trí quân 390, K8 bước 2 (Xóm lạ), Agy đổi import lab, push `/next/`.
- **BÀN GIAO 2026-12-15 tối (đọc trước):**
  - **Đã merge `codex/art-pipeline` (U22–U24b) vào `dev`** (`2777c12`, người dùng đồng ý; test 151 + render 63 xanh; chưa push). Subagent xem ảnh: U22b đạt (390 thấy cả bàn; còn trống dưới ~35%), U23b đạt (mây theo ô; mây trắng hơi nặng), **U24b chưa đạt bằng mắt**: phép đo vết chân xanh nhưng 6 quân vẫn thành cụm ở ô 0; ở 390 quân chỉ ~5 px (Codex tính: muốn 14 px cần camera gần/góc đọc riêng).
  - Quyết định (K12): không siết thêm phép đo quân. Việc "biết quân mình ở ô nào" ở 390 px do UI (Claude) làm: camera theo quân đang đi và/hoặc danh sách người chơi có số ô; làm cùng bước 5–6 người trên sa bàn.
  - **A23a2 chưa đạt** (đèn nhỏ, quầng mờ; đỉnh đồi xám nặng; sông khấc vuông; 390 cắt 2 đầu phố). Hàng việc đang chạy **A23a3** (Agy, người dùng đồng ý 2026-12-15). Việc xong đã chuyển `queue/done/`.
  - Phiên sau: đọc `queue/queue.log` → subagent xem `design/lab/check/a23a3-*.png` → đạt thì gửi người dùng ảnh mẫu Phố Giấy, duyệt rồi mới A23b → K8 bước 2 (mở `supports3d` cho Xóm lạ, e2e) → 5–6 người trên sa bàn + UI đọc vị trí quân 390 → push `dev` lên `/next/`, hỏi phát hành 0.11.1.
  - Chờ người dùng: đo hình/s trên máy thật (`?local=2&gfx=3d&fps`); chọn dùng ảnh bìa A28 không.
- ✅ **2026-12-14: đã phát hành 0.11.0** (người dùng đồng ý; `main` `50f3104`, tag `v0.11.0`). 3D tắt sẵn. Hình/s trên máy thật **chưa đo**. Rollback: `deploy/current.txt` → `v0.10.0`.
- **Đợt 0.11.x đang chạy (người dùng 2026-12-14: việc nặng, lâu giao Agy chạy Gemini 4 Neon Medium = model mặc định của CLI Agy).** Hub chỉ chạy **một agent một lúc**:
  1. **A23a** (Agy, đang chạy): `style-classic.json` + mẫu 1 cạnh Phố Giấy → **người dùng duyệt mẫu** rồi mới A23b (đủ 40 ô).
  2. **U22** (Codex, chờ Agy xong): cột điện/dây trong phép đo, khung 390 px, `setPickable`. Codex không ghi được git → Claude commit hộ (K14).
  3. **A24** (Agy): trạng thái lô và nhà. 4. **A25** (Agy): mây sương, phướn, đình làng cho Xóm lạ. 5. Claude **K8**: truyền `layout` + sương, gọi `setPickable`. 6. Ván 5–6 người: 2 màu ghế (Agy) + 2 nhân vật (Codex).
- **Hàng việc tự chạy** (không cần Claude): `../agents-hub/queue/run-queue.mjs`, thứ tự U22 → A24 → U23 (sương 3D) → A25 → U24 (5–6 người, lô A24). Xem `queue/queue.log`, `queue/state.json`; tạm dừng bằng file `../agents-hub/.pause`; chạy lại: `node queue/run-queue.mjs` trong `agents-hub` (bỏ qua việc đã xong). Chỉ commit trên nhánh worker, **không merge, không push**. Phiên Claude sau: xem log, kiểm từng nhánh, hỏi người dùng rồi mới merge.
- Claude K8: `viewFor3d` đã gửi `layout/seen/fests/mort` và che ô còn sương. Khi U23 merge: mở `supports3d` cho Xóm lạ, thêm e2e.
- Ảnh bìa A28 nằm trên `agy/assets`, chưa merge, chờ người dùng xem.
- **2026-12-14 · phạm vi 0.11.0 thu hẹp (người dùng đồng ý):** 3D là tùy chọn thử nghiệm, tắt sẵn; chỉ map Việt Nam, ván thường, ≤ 4 người (`supports3d` trong `src/ui/gfx.js`). U18, U18b đã merge. Còn lại trước tag: người dùng chơi thử `/next/` (laptop + điện thoại, mục tiêu ≥ 50 / ≥ 30 hình/s) → PR `dev → main` → tag `v0.11.0`. Đạt thì có thể đổi `DEFAULT_GFX` thành `3d`.
- **Để 0.11.x:** A23 sa bàn Phố Giấy; K8 Xóm lạ trên sa bàn (truyền `layout`, sương); ván 5–6 người (2 màu ghế + 2 nhân vật nữa); A24 lô/nhà; 390 px (số ô nhỏ, ô bị cắt mép); cột điện đứng trong sông, dây qua ô 11–13 (Haiku 2026-12-14, `tileOverlaps` không bắt được dây); tô sáng ô được chọn trên sa bàn.
- **Agy gọi được Nano Banana** qua subagent `image-generator` có sẵn (thử 2026-12-14, không cần API key): ảnh 1024², nền trắng phẳng; phải tách nền và nén. Hợp cho ảnh bìa, hình thẻ, biểu tượng; không tạo mô hình 3D.
- 2026-12-07: A20 (sa bàn three.js lọc pixel, Agy `86619df`) được khen "đẹp lắm", nhưng **nhân vật không rõ nét**.
- 2026-12-07: **người dùng chọn art style kiểu Messenger (Abeto)**: tô phẳng 2 tông, nét mực vẽ tay, màu dịu, nhân vật 3D, giao diện vẽ tay. Bỏ lọc pixel và voxel. Kế hoạch viết lại theo style này. Chưa giao việc.
- 2026-12-07: **S1 xong** (Agy `98c41fb`, 168–210 lần vẽ). Người dùng duyệt hướng nét mực ("hợp lý rồi, tiếp tục hoàn thiện"). Giao **S2** sửa 5 điểm: nhân vật bị nón che, nét đều như máy, mây tròn, màu tươi, sông ô vuông.
- 2026-12-07: **S2 xong** (Agy `36f36b0`): nhân vật GLB rõ, có vòng màu; nét mực có thanh trượt độ dày và độ rung; mây phẳng; sông có gợn và đá; 172–238 lần vẽ.
- 2026-12-08: **S3 xong** (Agy `91d348f`): dùng lại 38 sprite stack cũ thành mô hình "giấy cắt lớp" (`design/lab/ink/stackMesh.js`, `stack-gallery-ink.html`), tối đa 1 508 tam giác, bàn 262 lần vẽ, nút "Cảnh: Sprite cũ / Low-poly".
  - Nhận xét của Claude: bản cắt lớp bị sọc như bánh nhiều tầng, nhà trên lô và Cầu Rồng xấu hơn bản low-poly.
  - **Đang chờ người dùng chọn.** Claude đề xuất: nhà trên lô và Cầu Rồng dùng low-poly; địa danh trong bàn dùng sprite cũ, nhưng giao **S4** để gộp các lát cùng hình thành tường liền, mỗi mặt một màu, bỏ sọc.
  - Người dùng đồng ý thì giao S4 cho Agy, xong mới sang Đợt 1 (A21/A22/A26, U17/U18, K9/K7).
- 2026-12-08: **người dùng đồng ý đề xuất trên, giao S4 cho Agy.** S4: (1) nhà trên lô và Cầu Rồng chỉ dùng low-poly, bỏ bản cắt lớp của chúng; (2) `stackMesh.js` gộp các lát liền nhau cùng đường viền thành một khối tường liền (mặt bên một màu, nắp trên một màu), hết sọc; (3) giữ ≤ 300 lần vẽ, ≤ 1 500 tam giác mỗi địa danh; (4) bỏ công tắc "Cảnh"; (5) ảnh kiểm `s4-*` so S3 với S4.
- 2026-12-08: **S4 xong** (Agy `a85b8f8`): hết sọc, 38/38 mẫu ≤ 1 500 tam giác (lớn nhất 1 412), bàn 262 lần vẽ. Nhận xét của Claude: Thành Nhà Hồ tường xanh lam (nên là đá xám ngả vàng), Cầu Hàm Rồng còn tối và vòm bậc thang răng cưa, khối nước vuông dưới Sầm Sơn trông lạc. **Chờ người dùng duyệt**, xong thì sang Đợt 1.
- 2026-12-08: người dùng chọn áp dụng **Kaizen** và **công thức thiết kế** cho mọi dự án (`KAIZEN.md`, `docs/DESIGN_FORMULA.md`, commit `ddd5fa6`; bản dùng chung ở `Vibing/agent-kit/`). S4 coi như xong; 3 lỗi còn lại sửa ở **S5** (Agy: `style-vietnam.json`, `__styleReport()`, sửa 3 lỗi) và **U21** (Codex: `tools/art/style_check.mjs`). Đây là vòng thử công thức: đo xem có bớt vòng duyệt không. Xong S5 + U21 mới sang Đợt 1.
- 2026-12-08 tối: **S5 xong** (Agy `2b147f5`), **U21 xong** (Codex `4e3949a`). Subagent xem ảnh: 3 lỗi S4 đã sửa; còn lan can cầu lặp đều, Cầu Hàm Rồng sáng nhất khung hình. Máy kiểm chạy thật (server 5173 phục vụ `Monopoly-agy`, chạy checker với cwd ở `Monopoly-agy`): đạt draw calls 244, tam giác (nhà 248, địa danh 1 412, nhân vật 1 696), lệch sắc độ 24,9° (giới hạn 25), 0 lỗi console. **Không đạt** `paletteSaturation`: 4 màu UI (`bg`, `surface2`, `accent2`, `special.card`).
  - **Bài học (bước 6 công thức):** độ bão hoà HSL đo sai: màu gần trắng như `#FFF6DC` có S = 1. Ngưỡng 0,9 vì thế không chặn được gì (vật tươi nhất 0,891 vẫn qua). Và palette lẫn màu UI với màu vật 3D.
  - **Việc tiếp theo (phiên mới):**
    1. Codex **U21b**: đổi sang độ đậm màu OKLCH (`maxChroma`) và trần độ sáng (`maxLightness`, trừ `accentIds`); chỉ kiểm màu vật 3D; đường dẫn `paletteFile` tính theo vị trí file style, không theo cwd.
    2. Agy **S5b**: đặt `maxChroma`, `maxLightness`, `accentIds` trong `style-vietnam.json` sao cho bản đã duyệt qua được. Hạ sáng Cầu Hàm Rồng cho đạt trần. Lan can bớt lặp đều (đưa vào checklist cảm giác).
    3. Người dùng duyệt S5 rồi merge `agy/assets` + `codex/art-pipeline` vào `dev`, sang Đợt 1.
  - Chưa push `dev` lên GitHub (các commit Kaizen `ddd5fa6`…`7790a36`).
- 2026-12-08 đêm: **U21b xong** (Codex `38458fa`: OKLCH `maxChroma`, `maxLightness` trừ `accentIds`, chỉ màu vật 3D, `paletteFile` theo thư mục file style). **S5b xong** (Agy `a134665`: `maxChroma` 0,20, `maxLightness` 0,94, `accentIds` = 3 quân; Cầu Hàm Rồng hạ sáng; lan can gom cụm). Máy kiểm: board-ink và stack-gallery-ink **đều đạt** (draw calls 256/159, chroma 0,182, lightness 0,93/0,938, hue 17,7°/24,9°, 0 lỗi console). Haiku xem ảnh: cầu dịu, lan can hết đều; **Cầu Rồng vàng còn hơi chói**. **Người dùng duyệt S5, đã merge** `codex/art-pipeline` + `agy/assets` vào `dev` (`63c44d2`, `08bbf43`), test 136/136.
  - Người dùng chốt: câu kiểm tra map Việt Nam đổi "màu nước" → "tô phẳng" (style là tô phẳng 2 tông). Agy sửa `testSentence` trong `style-vietnam.json` ở việc tới.
  - Còn hở trong máy kiểm (giao Codex khi tiện): `paletteChroma` worst = 0 trên cả 2 trang, có thể không đo màu nào; `maxLightness` 0,94 không tự chặn Cầu Hàm Rồng cũ (0,813), cầu chỉ được hạ tay.
  - Việc tiếp theo: Agy hạ chói Cầu Rồng vàng + sửa `testSentence`; rồi Đợt 1. A23 (Phố Giấy) chờ 3 tham chiếu của người dùng.
- 2026-12-08 khuya: **S5c xong** (Agy `dae3596`, merge `0d7f023`). **U17 xong** (Codex `1d3e28a`, merge `cb0f866`, đã push): 40 ô, lô, sông, nét mực, `detectWebGL()`, demo `tools/art/board3d-demo.html` (33 lần vẽ, **chưa có địa danh**). Người dùng: "khung ổn, nhưng muốn chi tiết và đẹp giống sa bàn đầy đủ" → **U17b** (Codex): đưa đủ chi tiết của `board-ink.html` vào `src/render/three/*`, chạy sau A21. A21 (Agy) đang chạy.
- 2026-12-08 khuya: **A21 xong** (Agy `a201248`, chưa merge): 12 GLB tô lại, mặt vẽ mực, vòng chân, `design/lab/characters-ink.html`; máy kiểm đạt (127 lần vẽ, nhân vật ≤ 2 004 tam giác). Haiku xem ảnh → **A21b** (Agy, sau U17b): tách màu Anh Năm / Ông Lái Đò (cùng xanh dương) và Bé Tí / Chị Vườn Sen (cùng xanh lá); vui và nhảy khác nhau rõ hơn; giỏ, gậy của Cô Hai và Ông Lái Đò lơ lửng khi nhảy; nón hộp Bác Hải Đăng che đầu; nhãn tên đè đầu hàng dưới.
- 2026-12-08 khuya: **U17b** (Codex `883b178`, `bdd1f81`, chưa merge): máy kiểm đạt (284–286 lần vẽ, địa danh 1 286 tam giác, 0 lỗi console), ảnh `tools/art/fixtures/u17b-compare.png`. Haiku so ảnh: **chưa giống bản đầy đủ** → **U17c** (Codex, sau A21b): thiếu trời/mây, cây và đồ ven đường, gợn và bờ sông; bóng mềm chứ chưa 2 tông phẳng, nét mực mảnh; khung hình cắt mép trên/phải, góc dưới trái trống; khối xám lạc trên đường giữa dưới, khối trắng cao và ô đỏ nổi trên mặt ô. Bài học: máy kiểm đếm lần vẽ/tam giác/màu nhưng không bắt được "thiếu lớp cảnh" hay "sai kiểu bóng" → cần thêm phép đo (vd. `__styleReport()` liệt kê lớp cảnh bắt buộc, kiểm số bậc bóng).
- 2026-12-09: **A21b xong** (Agy `6566763`, `e05cfe6`): dáng nhảy/vui khác rõ, đạo cụ gắn tay, mũ Hải Đăng hết che mặt, nhãn hết đè; máy kiểm đạt. Còn: màu nhấn trùng lần 2 (đo ΔE_OK: Ông Đồ/Chị Vườn Sen 0,067; Bác Ba/Bé Lồng Đèn 0,078; Ông Đồ/Anh Năm 0,082) → **K12 auto**: Codex thêm `minAccentDeltaE` vào máy kiểm sau U17c; Agy **A21c**: mọi cặp ΔE_OK ≥ 0,10, cột Nhảy giãn ra, gậy Ông Lái Đò lúc nhảy. U17c (Codex) đang chạy.
- 2026-12-09: **U17c xong** (Codex `1061c09`, chưa merge): 278 lần vẽ, 8 lớp cảnh bắt buộc, ≤ 2 bậc bóng (`requiredLayers`, `maxShadingSteps` mới trong máy kiểm), ảnh `tools/art/fixtures/u17c-compare.png`, `u17c-390.png`. Haiku: đã có trời/mây, cây, sông, cầu, địa danh, khung đủ bàn. Còn (→ U17d nếu người dùng muốn): thiếu núi nền, đá ven sông, ít cây và đồ ven đường; bóng còn hơi mềm, ô ít nét mực; khối trắng cao góc dưới trái; điện thoại 390 px ô quá nhỏ (cần camera dọc/zoom theo lượt — K7). A21c (Agy) đang chạy.
- 2026-12-09: **người dùng cho merge U17c** (`codex/art-pipeline` → `dev`, test 136/136) và giao **U17d** (Codex, sau A21c): núi nền, đá ven sông, thêm cây và đồ ven đường, bóng cứng 2 tông, nét mực trên ô, bỏ khối trắng cao góc dưới trái; `style-vietnam.json` thêm `requiredLayers`/`maxShadingSteps` (Agy, việc tới). Zoom điện thoại để K7. **K9 phần 1** xong (`3a1dbf4`: `src/ui/gfx.js` `resolveGfx`, `createFpsGuard`, 6 test); phần ghép vào `main.js` làm cùng K7 khung (nạp three.js lười).
- 2026-12-09: **A21c xong** (Agy `a84d51a`, chưa merge): máy kiểm đạt (ΔE_OK nhỏ nhất 0,120). Haiku vẫn thấy 4 cặp vòng giống nhau (Ông Lái Đò/Anh Năm, Bác Ba/Bác Thợ Gốm, Cô Hai/Bác Hải Đăng, Bé Tí/Chị Vườn Sen: cùng sắc độ, chỉ khác độ sáng); gậy Ông Lái Đò lúc nhảy có thể còn lơ lửng (chưa chắc). **Người dùng chọn siết phép đo** (KAIZEN K12, lần 3): **U17e** (Codex, sau U17d): `sameHueDeg` 30 + `sameHueMinDeltaE` 0,20 trong `style_check`; **A21d** (Agy, sau U17e): chọn lại màu cho đạt, không đủ thì thêm hoa văn trên vòng (sọc, chấm); kiểm gậy Ông Lái Đò. U17d (Codex) đang chạy.
- 2026-12-09: **U17d xong** (Codex `53ae5ab`, `b0a4abd`, `2749dfe`, chưa merge; có `minAccentDeltaE`; 282 lần vẽ, test 142/142, render 32/32). Haiku: bóng 2 tông và khối trắng đạt; vẫn **thưa hơn lab** (núi nhỏ, ít đá, cây bằng nửa, thiếu biển/đèn/ghế, nét ô mảnh). Lần 3 → KAIZEN **K13**. **Người dùng chọn dùng chung code:** **U17f** (Codex, sau U17e): đưa các hàm dựng cảnh của `board-ink.html` (`design/lab/ink/*`) vào `src/render/three/` nguyên trạng, bản chính gọi chúng; `__styleReport()` đếm số vật mỗi lớp, `minLayerCounts` lấy từ lab. Sau đó Agy cho lab import từ `src/` (lab là vùng của Agy). U17e (Codex, luật cùng sắc độ) đang chạy; tiếp theo A21d (Agy).
- 2026-12-09: **U17e xong** (Codex `96bec8b`) nhưng luật cùng sắc độ không bắt được 4 cặp (ΔE của chúng 0,20–0,25). Claude đo: khoảng cách mặt phẳng a,b (bỏ độ sáng) của 4 cặp là 0,055–0,099 → **U17e2** (Codex, đang chạy): `minAccentAbDist` 0,10, cặp gần hơn phải khác `ringPattern` (plain/stripes/dots/ticks). Rồi **A21d** (Agy): gán hoa văn vòng chân, vẽ hoa văn, kiểm gậy Ông Lái Đò.
- 2026-12-09 ~23:40: **Codex hết lượt dùng tới 00:40 ngày 9/12**; U17e2 dở dang (`tools/art/style_check_core.mjs` sửa chưa commit trong `Monopoly-codex`, `resume: true` để làm tiếp). **A21d** (Agy) đã giao, dùng cùng quy ước `{hex, ringPattern}` và `minAccentAbDist` 0,10. Sau đó: U17e2 xong → U17f.
- 2026-12-09: **A21d xong** (Agy `7321736`, `c8de4aa`, `822459d`): máy kiểm đạt, nhưng Haiku thấy chấm/vạch nhoè ở cỡ bàn, Bé Tí/Chị Vườn Sen vẫn cùng xanh. **Người dùng chọn: vòng chân theo ghế** (4 màu người chơi cố định, khớp cờ chủ đất và thẻ người chơi); màu nhấn nhân vật chỉ trên quần áo. Bỏ `ringPattern`. KAIZEN K12 viết lại: yêu cầu sai từ đầu (mỗi ván ≤ 4 người). Việc: **U17e2** (Codex) máy kiểm chỉ đo `seatColors`, gộp 2 mảng `PLAYER_COLORS` lệch nhau trong `src/render` thành đọc màu ghế từ `view`; **A21e** (Agy) đặt 4 `seatColors` trong `palette-vietnam.json` (kiểm mù màu như A18), lab vòng chân theo ghế, bỏ hoa văn; Claude (K7/K10) dùng màu ghế cho cờ chủ đất trong `view.js` thay vì màu nhân vật.
- 2026-12-09: **U17e2 xong** (Codex `4909266`: `seatColors` + `minSeatAbDist`, một nguồn màu ghế `src/render/three/seatColors.js` đọc `view.players[seat].color`; test 142/142, render 34/34). **A21e xong** (Agy `62f234d`: ghế #C93A2B #22509E #EAB22C #44A182, a,b ≥ 0,29; Haiku: 4 vòng rõ, cả 3 kiểu mù màu vẫn tách được; chữ HUD góc phải trên của lab bị cắt, nhỏ). **Cả nhân vật A21–A21e chờ người dùng duyệt merge.** U17f (Codex) đang chạy.
- 2026-12-09: **U17f xong** (Codex `7f37e75`, `8ab77f7`: dùng code lab, `layerCounts` + `minLayerCounts`, 284 lần vẽ, test 142/142, render 35/35). Haiku vẫn thấy thưa (cây ~15, ít đá bờ, núi thành cụm xám lơ lửng), ngược với máy kiểm. Nghi ảnh so không công bằng (lab 11 ô cận cảnh, bản chính 40 ô) → **U17g** (Codex, đang chạy): `focus(i)`, ảnh so cùng khung, `layerCountsInView`, núi theo cỡ bàn 40 ô, `floatingObjects` = 0. Nếu cùng khung vẫn thưa thì đó là lỗi thật.
- 2026-12-09: **người dùng cho merge nhân vật**: `agy/assets` (A21–A21e) → `dev` `167cae4`, test 142/142. `codex/art-pipeline` (U17d–U17g) merge sau khi U17g xong và người dùng duyệt. Chưa push.
- 2026-12-09: **U17g xong** (Codex `2796cdb`, `348af50`): `focus(i|null)`; cùng khung hình bản chính **nhiều hơn** lab (cây 24/17, đá bờ 60/48) → "thưa" trước đó là do khung 40 ô, không phải thiếu vật. Núi kéo dài chạm đất, 0 vật nổi, 284 lần vẽ, test 142/142, render 37/37. Còn: lô đất ít rào trang trí hơn lab. Người dùng đang xem map qua server tạm 5190 (worktree tách ở scratchpad `preview`, commit `348af50`). `codex/art-pipeline` chờ người dùng duyệt merge.
- 2026-12-09: **người dùng cho merge** `codex/art-pipeline` (U17d–U17g) → `dev` `5c9ef57`; test 142/142, render 37/37. K12, K13 thành `auto`. Server 5173/5190 bị tắt do thiếu RAM (không tự bật lại). Người dùng: **dùng hết quota tuần này** → chạy liên tục: Agy A22 (lab import `src/` + Dải đất đủ 40 ô), Claude K7 khung + K9 phần 2, rồi Codex U18.
- 2026-12-09 ~23:30: **A22a + A22 xong** (Agy `da6ee76`, `a6f1244`, `a6922fe`, chưa merge): lab `board-ink.html` import `src/render/three/*` (xoá 5 bản sao), `style-vietnam.json` có `requiredLayers`/`maxShadingSteps`/`maxFloatingObjects`/`minLayerCounts`; 4 công trình góc GLB (209–448 tam giác), `palette-vietnam-16.png`, manifest `assets/3d/board-vietnam.json` (4 góc, 5 địa danh, Biển Đông, sông 2 + cầu nhỏ, rào tre 22 lô), preview `design/lab/board-vietnam.html`. `image.png` chưa theo dõi trong Monopoly-agy là file cũ của người dùng (2/12): không đụng. Haiku xem ảnh: toàn bàn liền mạch, gần xong. Lỗi: dây điện bay qua ô và sông; mép núi đè hàng ô trên trái; vài lô chạm mép đường; ảnh cạnh bị cắt trên/phải, HUD che nhãn ô 15/29/32; **390 px không đọc được** (bàn ~350 px, số ô nhoè, HUD 2 dòng, 55% dưới màn trống).

## KẾ HOẠCH PHIÊN SAU (viết 2026-12-09 khuya, người dùng yêu cầu)

### Đã đạt (tính tới `dev` `ef7ff6e` + nhánh Agy)
| Mảng | Kết quả | Trạng thái |
|---|---|---|
| Style | Nét mực + tô phẳng 2 tông, `style-vietnam.json` + `style_check` (OKLCH chroma/lightness, bậc bóng, lớp cảnh, mật độ trong khung, vật nổi, màu ghế) | trong `dev` |
| Sa bàn | `src/render/board3d.js` + `src/render/three/*` dùng chung code với lab; `focus(i)`, `pick`, `moveToken`, `setQuality`, `__styleReport()`; 284 lần vẽ | trong `dev` (U17–U17g) |
| Nhân vật | 12 GLB nét mực, dáng nhảy/vui, đạo cụ gắn tay; vòng chân 4 màu ghế (#C93A2B #22509E #EAB22C #44A182) | trong `dev` (A21–A21e) |
| Dải đất 40 ô | Góc GLB, 5 địa danh, manifest `board-vietnam.json`, preview | **nhánh `agy/assets`, chờ duyệt** (A22) |
| Đồ họa thấp | `src/ui/gfx.js` (`resolveGfx`, `gfxToggleLabel`, `createFpsGuard`) + 6 test | trong `dev` (K9 phần 1), **chưa gắn vào game** |
| Kaizen | K12, K13 thành `auto` | trong `dev` |

**Chưa có:** game thật vẫn dùng bàn CSS cũ; sa bàn 3D chỉ chạy trong lab/demo. Chưa push `dev` (`474d079`, `ef7ff6e`).

### Việc, theo thứ tự
1. ✅ 2026-12-09: người dùng duyệt, đã merge `agy/assets` → `dev` `07627b5`, test 142/142. ~~**Người dùng duyệt A22** (xem `design/lab/board-vietnam.html`; cần server, hỏi trước khi bật). Đồng ý → Claude merge `agy/assets` → `dev`, `bash scripts/check.sh`, push.~~ Còn: push.
2. ✅ 2026-12-09 A22b (Agy `57db198`) merge vào `dev` `b360d86`, test 147/147. Người dùng: còn vài lỗi hình học và sắp xếp, **sửa sau** (gộp U18: núi, lô 5/6/22, dây điện trong `props.js`, đề xuất ở `docs/agents/agy.md`). ~~A22b (Agy, nhỏ)~~ — sửa theo Haiku: dây điện không bay qua ô/sông (bỏ hoặc cắt theo `scenicLayout`); mép núi lùi khỏi hàng ô trên trái; lô 5–6 và lô chạm mép đường lùi vào; ảnh kiểm `a22-edge` đủ khung. Nhận: máy kiểm đạt, `floatingObjects` = 0, Haiku không thấy đè.
   - Phần trong `src/render/three/*` (núi, lô) là vùng Codex → gộp vào U18 hoặc U18a, Agy chỉ ghi đề xuất.
3. ✅ 2026-12-10 thử trình duyệt: `npm run e2e:3d` (`tests/e2e/gfx3d.mjs`) đạt ở 3d-1440, 3d-390, simple-1440 (canvas, drawCalls, bot chơi, 0 lỗi console, Đơn giản không tải three); `online.mjs` chạy `gfx=simple`, đạt. Haiku: sa bàn + nhân vật hiện đúng, không sót bàn CSS; số ô 390 px nhỏ (→ việc 5). Headless SwiftShader chỉ 2–4 hình/s: hình/s thật cần người dùng xem trên máy. Quân đi theo khung hình (máy chậm đi chậm). Server 5173 bật lại bằng `PYTHONUTF8=1 npm run dev` (serve.py lỗi in tiếng Việt trên cp1252). Trước đó: 🟡 2026-12-09 **code xong** (`32a7569`, test 147/147): `src/ui/board3dHost.js` + nối trong `main.js`, CSS `body.gfx-3d` trong `src/go.css`, cờ/thẻ theo màu ghế. Còn: bật server (hỏi người dùng) → chơi 1 ván 2 bot ở `?gfx=3d` và `?gfx=simple`, 0 lỗi console; e2e `?gfx=simple` không tải three; con dấu `fx.stamp` vẫn lấy vị trí ô CSS (lệch khi 3D, để Đợt 2). ~~**K7 khung + K9 phần 2 (Claude, `src/main.js`, `src/ui/*`, `src/style.css`)** — đưa sa bàn vào game thật:~~
   - a. `gfx = resolveGfx({ param: ?gfx, stored: localStorage GFX_KEY, webgl: detectWebGL() })`; chỉ khi `gfx === '3d'` và `app.layout === 'go'` mới `await import('./render/board3d.js')` (nạp lười, bản Đơn giản không tải three.js).
   - b. Canvas: một `<canvas id="board3d">` cố định ngoài `#root` (vì `render()` gán lại `root.innerHTML`); đặt chồng lên vị trí `.go-stage` mỗi lần `render()`; ẩn bàn CSS (`.go .board`) và lớp quân `pieces` khi 3D bật. Tạo board một lần mỗi ván, `dispose()` khi rời màn chơi.
   - c. Sau mỗi `render()` ở màn chơi: `board.update(viewFor3d(S))` — `{ owner, houses, players: S.players.map((p, i) => ({ pos: app.pos[i], color: SEAT_COLORS[i] })) }`. `SEAT_COLORS` đọc từ `assets/3d/palette-vietnam.json` `seatColors` (sửa fallback `PLAYER_COLORS` lệch trong `src/render/three/seatColors.js` = đề xuất cho Codex U18).
   - d. Đi quân: nhánh `walk`/`jump` trong vòng sự kiện (`main.js` ~301) gọi `board.moveToken(seat, path, done)` thay `pieces.walk` khi 3D.
   - e. Camera: `board.focus(app.pos[S.turn])` khi đổi lượt; màn hẹp (< 700 px) luôn focus, màn rộng `focus(null)` (cả bàn). Thay `applyZoom` khi 3D.
   - f. Chạm ô: `board.pick(x, y)` → mở thẻ ô như bấm `[data-tile]` hiện nay.
   - g. Nút "Đồ họa: 3D/Đơn giản" (`gfxToggleLabel`) trong ngăn kéo cạnh nút bố cục; lưu `GFX_KEY`; `createFpsGuard` gọi mỗi khung, báo 1 lần "Máy chậm, chuyển Đơn giản?" (toast, không dùng `confirm`).
   - h. Cờ chủ đất + chấm `own` trong `view.js` (dòng 217, 237) và thẻ người chơi dùng màu ghế thay `pieceColor(piece)`.
   - Test: `tests/gfx-wire.test.mjs` (hàm thuần `viewFor3d`, chọn chế độ); e2e: `?gfx=simple` không tải `three`, `?gfx=3d` có canvas + `__styleReport().drawCalls` > 0. Nhận: `bash scripts/check.sh` xanh, 0 lỗi console, chơi trọn 1 ván 2 bot ở cả 2 chế độ.
4. **U18 (Codex)** — sa bàn đọc `assets/3d/board-vietnam.json` (4 góc GLB, địa danh); cache GLB; instancing cho cây/đá/rào; AnimationMixer 4 nhân vật (đứng/đi/nhảy/vui theo sự kiện); sửa núi/lô đè ô (từ A22b); `PLAYER_COLORS` fallback = `seatColors`. Nhận: `style_check` đạt, lần vẽ ≤ 284, test + render xanh.
5. **Khung điện thoại 390 px (K7 + Codex)** — vấn đề lớn nhất còn lại: bàn vừa chiều ngang, camera dọc/zoom theo ô đang tới lượt (`focus`), nhãn ô to hơn, HUD không đè bàn, không để 55% màn trống. Đo: Haiku xem ảnh 390 px; thêm vào `style_check` một chỉ số "phần màn có bàn ≥ 60%" khi `focus` bật.
6. **Cổng 1**: người dùng chơi thử bản 3D trong game. Đạt → Đợt 2 (A24, A25, A23 + U20, K7 đủ, K8) và A26.

### Ghi chú vận hành
- Hub `.trim is not a function` = K3 (cần khởi động lại hub MCP), kiểm bằng `git log` của worker.
- Dev server 5173 đang tắt (thiếu RAM): hỏi người dùng trước khi bật. Mỗi phiên ≤ 80k token, `/clear` sau mỗi mốc.
- File lab đã vào `dev` qua merge; bản chép tạm cũ nằm ở scratchpad, không cần nữa.
- Câu hỏi còn treo: người dùng từng chạy `colab new` trong Monopoly-codex (lệnh không có), chưa rõ họ định làm gì.

## 1. Đang ở đâu

| Thứ | Trạng thái |
|---|---|
| Bản chính | **0.10.0**, PROTOCOL 7, SCHEMA 5 |
| Bàn hiện tại | Bố cục `go`: CSS 3D, sprite stack pixel. Nhà đè lên ô, nền rời rạc (`docs/ART_3D.md` mục 0) |
| A20 | Bố cục đúng: đường liền, ô, lô đất, sông, Cầu Rồng ở giữa. three.js 0.187.0 chép sẵn. **Giữ phần bố cục, bỏ phần lọc pixel và voxel** |
| Có sẵn cho style mới | 12 nhân vật 3D có xương: `assets/avatars/lab/*-rigged.glb` (688 KB tổng), từ đợt Mesh2Motion |
| Đổi hướng art | Trước: pixel + juice kiểu Balatro. Nay: **nét mực + tô phẳng** cho bàn cờ **và** giao diện màn chơi. Juice (nảy, nghiêng, rung) vẫn giữ, chỉ đổi hình |

## 2. Mục tiêu 0.11.0

> **Phạm vi chốt 2026-12-08 (người dùng): 0.11 = hoàn thiện map, cả 2 map lên sa bàn.** Giao diện vẽ tay (U19, A27, phần U19 của K10, mục Q1–Q5, Q7) chuyển sang **0.12**. Mỗi map đi đúng `docs/DESIGN_FORMULA.md`: câu kiểm tra + `style-<map>.json` trước, mẫu nhỏ, máy kiểm, rồi mới duyệt.

**Bàn cờ thành sa bàn 3D liền mạch, vẽ kiểu tô phẳng có nét mực:**
- ô nằm trên đường;
- nhà mọc trên lô đất cạnh ô;
- địa danh lớn ở giữa, đúng địa hình;
- nhân vật 3D rõ nét.

~~Giao diện màn chơi đổi sang kiểu giấy vẽ tay~~ → 0.12. Luật, online và bot giữ nguyên. Giao diện hiện tại chỉ chỉnh tối thiểu để đứng được cạnh sa bàn (nhãn ô U20).

**Xong khi (cổng phát hành):**
1. Cả 2 map và Xóm lạ (sương, hội làng, lệ làng) chạy trên sa bàn, online 3 máy.
2. **Style đúng mục S:** 2 tông sáng/bóng, nét mực trên mọi vật kể cả nhân vật, trời và cây vẽ mảng. Người dùng duyệt ở cổng 1.
3. **Hiệu năng:**
   - Laptop GPU tích hợp ≥ 50 hình/giây, điện thoại tầm trung ≥ 30.
   - ≤ 300 lần vẽ mỗi khung.
   - Tải lần đầu ≤ 3 MB, kể cả three.js và mô hình.
4. Không có WebGL, hoặc chọn "Đồ họa: Đơn giản": tự dùng bố cục cũ.
5. **Giao diện:** ở 1440 và 390 không tràn chữ, nhãn ô không che nhau. (2 font mới → 0.12.)
7. **Máy kiểm style** (`tools/art/style_check.mjs`) đạt trên cả 2 map.
6. `npm test`, test render và e2e xanh. Người dùng chơi thử trên `/next/` bằng 2 máy (có 1 điện thoại).

## 3. Vấn đề cần sửa

### Art

| # | Vấn đề | Hướng sửa | Việc |
|---|---|---|---|
| P1 | Nhân vật mờ (sprite 32 px bị vẽ nhỏ rồi phóng) | Dùng mô hình 3D, tô cùng shader, có nét mực. Hết sprite trên sa bàn | A21 |
| P2 | Lô đất trống là tấm be phẳng | Bãi cỏ, rào tre thấp. Có chủ thì cắm cờ. Xây thì lát gạch. Cầm cố thì cỏ úa kèm bảng gỗ | A24 |
| P3 | Biểu tượng trên ô to và rối | Ô là phiến đá có vạch màu quận và một biểu tượng vẽ mực nhỏ. Tên và giá là nhãn HTML | A26, U20 |
| P4 | Góc bàn trống | 4 góc thành công trình: cổng Xuất phát, đồn, đình hội làng, trạm gác | A22 |
| P5 | Điện thoại chật | Camera lại gần lượt đang chơi, chạm đúp để xem toàn bàn | K7 |
| P6 | Bản đồ giữa rời rạc | Địa hình thật, sông cắt đường, địa danh lớn ở giữa | A22, A23 |
| P7 | Voxel và lọc pixel không hợp style mới | Mô hình low-poly cộng shader tô phẳng và nét mực | S1, A22–A24 |

### Giao diện

| # | Vấn đề | Hướng sửa | Việc |
|---|---|---|---|
| Q1 | 3 kiểu chữ lẫn nhau | 1 font viết tay có dấu cho chữ, 1 font khối cho tiêu đề và số | U19 |
| Q2 | Ô xúc xắc trắng to che bàn | Xúc xắc 3D lăn trên sa bàn. Câu sự kiện là dải chữ ngắn | U19, K10 |
| Q3 | Hàng người chơi đè mép bàn | Thẻ người chơi khung giấy: dọc bên trái (máy tính), ngang trên cùng (điện thoại). Hũ quỹ ở đình giữa bàn | U19, A25 |
| Q4 | Tab ngăn kéo xuống dòng | Tab biểu tượng cộng chữ ngắn, số đặt trong huy hiệu | U19 |
| Q5 | Khay hành động rộng | Một nút chính to, nút phụ nhỏ cạnh bên | U19 |
| Q6 | Thẻ đất che bàn | Nhãn nhỏ trên ô (`tileScreen`). Thẻ đầy đủ trượt lên từ dưới | U20 |
| Q7 | Khung pixel 9 ô, VT323 không hợp style mới | Khung giấy trắng viền mực hơi méo, bóng đổ phẳng. Màu nhấn theo map | U19, A27 |
| Q8 | Màu quận khó phân biệt với người mù màu (A18) | Áp bộ màu người dùng chọn, kèm hoa văn | U19 (chờ người dùng) |

## 4. Quy tắc chung

1. **Style:** `docs/ART_3D.md` mục S. Bóng nhuộm màu, không dùng đen. Nét mực `#1B263B`. Màu theo `assets/3d/palette-<map>.json`.
2. **Thước đo:**
   - 1 ô = 1 đơn vị.
   - Người chơi cao 0,6. Nhà cấp 1 cao 0,6. Phố cao 1,3. Địa danh không quá 2,5.
   - Lô đất 1 × 0,9.
3. **Mô hình:**
   - Định dạng glTF/GLB, ≤ 1 500 tam giác cho nhà, ≤ 5 000 cho địa danh, ≤ 3 000 cho nhân vật.
   - Màu lấy từ texture bảng màu nhỏ dùng chung (một ảnh 16×16), không dùng texture lớn. Như vậy nhiều vật gộp chung một lần vẽ được.
4. **Hợp đồng `createBoard3D`:** `docs/ART_3D.md` mục 3.6, thêm:
   - `focus(i | null)`;
   - `setQuality('high'|'low')`;
   - `fx(name, i)` cho khói xây nhà, mây tan, xu bay.
5. **Không tự tính luật:** chỉ đọc `viewFor(S, seat)`.
6. **Không chép Messenger:** chỉ học kỹ thuật. Font, nhân vật, giao diện, logo, bảng màu đều là của mình.

## 5. Việc chi tiết

### Đợt 0 · Thử style (cổng duyệt trước khi làm thật)

**S1 · Bản thử style nét mực** (Agy, dựa trên A20)
- Thay lọc pixel bằng:
  - shader tô phẳng 2 tông có bóng nhuộm màu;
  - hậu kỳ nét mực (độ sâu + pháp tuyến, nét run nhẹ);
  - trời mảng màu với mây mép cọ.
- Thay voxel bằng mô hình thật:
  - 1 nhân vật từ `assets/avatars/lab/*-rigged.glb`, có hoạt ảnh đứng và nhảy;
  - 3 nhà low-poly (cấp 1, cấp 3, phố);
  - cây chùm;
  - Cầu Rồng low-poly (bản thô cũng được).
- Giữ nguyên bố cục A20: một cạnh 11 ô, sông, lô đất.
- Nộp:
  - `design/lab/board-ink.html` (lab A20 giữ nguyên để so);
  - ảnh `s1-{1440,390}-*.png`;
  - ảnh so ba cột: bàn cũ, A20 pixel, S1 nét mực;
  - ghi hình/giây và số lần vẽ.
- **Cổng 0 (người dùng):** đúng style chưa? Màu và độ dày nét cần chỉnh gì?

### Đợt 1

**Agy**
- **A21 · 12 nhân vật nét mực:**
  - Tô lại 12 GLB theo bảng màu, mỗi người một màu nhấn.
  - Mặt vẽ nét đơn giản.
  - Hoạt ảnh đứng, nhảy, vui, buồn (dùng khi mua đất, phá sản).
  - Vòng màu người chơi dưới chân.
  - Ảnh kiểm 12 nhân vật ở 2 cỡ.
- **A22 · Sa bàn Dải đất đủ 40 ô:**
  - Địa hình núi tây, biển đông, 2 sông có cầu nhỏ.
  - 4 góc là công trình, 22 lô đất.
  - 5 địa danh ở giữa (Hồ Gươm và Tháp Rùa, Cầu Rồng, Chợ Bến Thành, Cầu Cần Thơ, một tùy chọn). Đổi cờ và sáng đèn khi quận có chủ.
  - Đồ vật đời thường dọc đường (cột điện, quán nước, xe máy đỗ) cho có hồn, giữ ngân sách lần vẽ.
- **A26 · Biểu tượng ô vẽ mực:** ga, tiện ích, thuế, Vận mệnh, Cơ hội, hội làng, 4 góc. Dạng decal phẳng trên phiến đá.

**Codex**
- **U17 · Bộ vẽ sa bàn chính thức:**
  - `src/render/board3d.js` và `src/render/three/*` theo hợp đồng.
  - `vendor/three/` ở gốc repo.
  - Shader tô phẳng và nét mực thành module dùng chung (`src/render/three/ink.js`), có tham số bề dày nét, độ run, màu bóng.
  - Test các hàm thuần không cần WebGL (`tileScreen`, `pick`, bố cục).
  - `detectWebGL()`.
- **U18 · Tải mô hình và gộp lần vẽ:**
  - Bộ tải GLB có cache.
  - Gộp nhà cùng loại bằng instancing, chung texture bảng màu.
  - Hoạt ảnh xương cho nhân vật (AnimationMixer), 4 người chơi.
  - Đo số lần vẽ cho cả bàn.

**Claude**
- **K9 · Chọn đồ họa:**
  - "3D / Đơn giản" lưu trên máy.
  - Không có WebGL thì tự dùng bố cục cũ.
  - Dưới 25 hình/giây trong 5 giây thì gợi ý chuyển sang Đơn giản.
- **K7 (khung) · Ghép sa bàn vào game:** canvas nằm ngoài phần `render()` vẽ lại; `board.update(view)`; hàng đợi `show()` dùng `moveToken`.

**Cổng 1 (người dùng):** 12 nhân vật và Dải đất đủ 40 ô.

### Đợt 2

**Agy**
- **A24 · Lô đất và nhà:** đủ các trạng thái lô ở P2. Nhà ống mái ngói (Dải đất), nhà giấy gấp (Phố Giấy). Mọc lên có co giãn, khói vẽ mực.
- **A25 · Xóm lạ:** mây vẽ mảng che ô; mở ô thì mây tan. Ô hội làng có phướn. **Đình làng ở giữa bàn** với hũ quỹ 4 bậc.
- **A23 · Sa bàn Phố Giấy:** thành phố bên sông, bảng màu giấy ngà mực xanh đen. **Bước 1 (người dùng chốt 2026-12-08):** câu kiểm tra "Sa bàn có trông như một trang sổ ký hoạ phố phường bên sông, nét mực xanh đen trên giấy ngà, thoáng và dễ đọc không?"; cảm giác: ấm, hoài niệm (chiều muộn, mái ngói, đèn vàng, màu dịu hơn map Việt Nam). Còn thiếu 3 tham chiếu (mô tả bằng lời, không dùng ảnh của người khác). Trước khi làm: câu kiểm tra (người dùng chốt) + `assets/3d/style-classic.json`, mẫu nhỏ 1 cạnh 11 ô qua máy kiểm. Dùng lại sprite cắt lớp đã gộp (S4) cho địa danh.
- ~~**A27**~~ → 0.12 · **Bộ khung giao diện vẽ tay:** khung giấy viền mực méo (SVG), nút, tab, huy hiệu, con dấu ĐÚNG/SAI vẽ mực. Chọn 2 font có dấu tiếng Việt (giấy phép OFL), kèm ảnh kiểm mọi dấu.

**Codex**
- ~~**U19**~~ → 0.12 · **Giao diện quanh sa bàn:**
  - Lab `design/lab/hud.html` có 6 trạng thái: lượt mình, lượt người khác, mua đất, hội làng, trình làng, điện thoại dọc.
  - Sửa Q1–Q5, Q7–Q8. CSS mới trong `design/themes/hud.css`. Đề xuất đổi `view.js` ghi vào `docs/agents/codex.md`.
- **U20 · Nhãn và thẻ gắn trên ô:** nhãn bám `tileScreen(i)`, tự né mép. Thẻ đất trượt lên từ dưới.

**Claude**
- **K7 (đủ):** camera `focus` theo lượt. Con dấu, tiền, lệ làng gắn theo tọa độ ô.
- **K8 · Xóm lạ trên sa bàn:** sương, hội làng, lệ làng, đình và quỹ.

**Cổng 2 (người dùng):** Phố Giấy trên sa bàn, lô đất/nhà, Xóm lạ trên sa bàn, màu A18.

### Đợt 3

**Claude**
- **K10:** ghép U20 (nhãn ô, thẻ đất) vào `view.js` / `style.css`. Phần U19 → 0.12.
- **T3 · e2e bật WebGL:** ván thử, online 3 máy, Xóm lạ, chụp 1440 và 390. Kiểm máy khách không nhận thêm dữ liệu.
- **R11:** phát hành 0.11.0 sau khi người dùng chơi thử.

**Codex:** sửa theo góp ý.

**Cổng 3:** chơi thử trên `/next/` bằng 2 máy (có 1 điện thoại), đo hình/giây trên máy thật.

## 6. Thứ tự giao (call_agent chạy từng agent một)

1. Agy S1 → **Cổng 0**.
2. Codex U17 và Agy A21 xen kẽ.
3. Agy A22, A26.
4. Codex U18.
5. Claude K9 và K7 khung song song → **Cổng 1**.
6. Đợt 2 (A24, A25, A23 + U20, K7 đủ, K8), rồi đợt 3.

**Trước Đợt 1:** U21b + S5b (sửa cách đo màu), người dùng duyệt S5, merge 2 nhánh vào `dev`.

- Mỗi agent commit theo mốc nhỏ.
- Merge vào `dev` chỉ khi người dùng đồng ý.

## 7. Rủi ro

| Rủi ro | Cách giữ |
|---|---|
| Nét mực trông "máy móc", không ra vẽ tay | Nét run bằng nhiễu, dày mỏng theo khoảng cách, thêm nét tay cho vật lớn (vẽ vào texture). Duyệt ở cổng 0 trước khi làm thật |
| Mô hình địa danh khó làm | Bản thô low-poly trước, chi tiết sau. Style nhờ shader nên mô hình đơn giản vẫn đẹp |
| Điện thoại chậm vì hậu kỳ | `setQuality('low')`: tắt bóng, độ phân giải 0,75, nét mực chỉ theo độ sâu |
| Font viết tay thiếu dấu tiếng Việt | A27 kiểm đủ dấu trước khi chọn. Dự phòng: font có dấu đầy đủ, chỉnh nét bằng CSS |
| Việc quá lớn | Phố Giấy (A23) và giao diện ngoài màn chơi (trang đầu, sảnh) có thể để 0.11.x |
| Trông giống Messenger quá | Chủ đề Việt Nam, bảng màu riêng, font và giao diện riêng. Không dùng tài nguyên hay ảnh chụp của họ trong game |
