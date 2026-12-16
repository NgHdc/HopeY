# Nhật ký Codex

## 2026-12-16 · U25b
- Done: classic style report measures foliage and merged scenery grounding, tile footprints, terrain bounds and camera-visible counts; absent power lines report `null` and style check prints `notApplicable`. Conservative choice: keep the approved scene unchanged and read cloud/ripple counts from the builders.
- Files: `src/render/three/classic/{board,classicMetrics,classicFoliage,classicProps,classicRiver,classicSky}.js`, `tools/art/style_check_core.mjs`, `tests/render/{classic,style_check}.test.mjs`.
- Real values at 1440×900 and 390×844: 21 trees, 11 rocks, 12 bushes, 13 props, 4 hills, 4 clouds, 1 ripple, 38 bank stones and 40 outlines in view; 0 floating, overlap or terrain outside; power lines N/A. Style check passes both with 93 calls and 53,102 triangles; lifted tree/prop regressions fail, real scene passes; render 68/68, project 151/151.
- Next: Claude reviews and merges after user approval, then updates BOARD/inbox. Blockers: none; Git metadata write used the approved escalation (K14).

## 2026-12-16 · U25
- Done: ported all 11 A23b/A23c classic builders without behavior changes beyond import paths; `createBoard3D` selects the approved 40-tile classic scene, palette, and style while Vietnam stays on its existing path. Conservative choice: disable the shadow pass above two seats to keep six selected avatars within A23c's 60k-triangle budget.
- Files: `src/render/board3d.js`, `src/render/three/classic/*`, `tests/render/classic.test.mjs`, `tools/art/capture_u25.mjs`, `tools/art/out/u25-classic-{1440,390}.png` (105/43 KB).
- Checks: render 65/65, project 151/151; official classic `style_check` passes at 1440×900 and 390×844. Two seats: 53,102 triangles, 93 calls; six seats: 52,294 triangles, 95 calls. Headless Chrome/SwiftShader measured 3/5 FPS at 1440/390; these software-rendering values are not hardware FPS.
- Next: Agy should switch `design/lab/board-classic.html` imports to `src/render/three/classic/` so lab and official renderer share one code path (K13). Lead should open `supports3d` for classic in `src/ui/**` and review gameplay there.
- Blockers: none. Independent screenshot review found no tile clipping at 390; small icons and vertical blank space match the approved lab.

## 2026-12-10 · U18
- Done: manifest driven Vietnam board, cached GLB bytes, instanced fences, four seat AnimationMixers with walk and emote, corrected mountain/wire/lot placement and seat colors.
- Files: src/render/board3d.js, src/render/three/* (U18), tools/art/style_check_core.mjs, tests/render/*.test.mjs.
- Checks: style_check on demo/board-vietnam/board-ink passed (284 calls, tileOverlaps 0, console 0); render 38/38; npm 147/147; whole-board vision review found no overlap.
- Next: commit exact U18 files, then rebase local dev (now 7c14fc5); Claude may assess external font/PeerJS network errors in restricted real-game browser.
- Blocker: Git common metadata under Monopoly/.git is outside writable roots, so git add cannot create index.lock; sandbox escalation is unavailable. Kaizen proposal for Claude-owned KAIZEN.md: a generic `});` patch matched ink setup; use unique context and verify the exact hunk.

## 2026-11-27 · C1
- Đã đồng bộ `codex/art-pipeline` với `dev`, đọc skill và mã nguồn sprite stacking tại commit `0cce02e`.
- Đã đưa skill và giấy phép MIT vào `.agents/skills/sprite-stacking/`; ghi tham số tại `tools/art/THIRD_PARTY.md`.
- Kiểm chứng: `python -I tests/check.py` trong bản nguồn in `ok`; `tools/art/fixtures/car-views.png` cắt thành 36 lát và `car-check.png` đã được xem trực quan.
- Vướng: chưa có ba asset G1 từ Agy; C2 sẽ dùng fixture trong `tools/art/` để kiểm tra trước.

## 2026-11-27 · C2
- Đã viết `tools/art/build_stacks.py`: đọc JSON từng asset, ghép `parts` theo offset x/y/z, xuất dải PNG, check sheet, sheet 16 góc và manifest.
- Có `--only`, tham số đường dẫn để kiểm thử tách khỏi `assets/stacks/`; mô tả schema `parts` trong phần đầu script.
- `python -I tools/art/test_build_stacks.py` xanh với ba asset giả lập; hash của toàn bộ 10 file trùng nhau sau hai lần chạy và sau `--only`.
- Dựng lại sáu asset G1 trong `tools/art/g1-verify/`: manifest trùng, 12/12 dải PNG và sheet 16 góc trùng hash với bản Agy; không ghi vào vùng asset của Agy.
- Nhãn `tách lớp` đã hiển thị đủ dấu bằng Arial trên máy; font dự phòng dùng `tach lop`. Tiếp theo: C3.

## 2026-11-27 · C3
- Đã thêm `src/render/stack.js` với `loadStacks`, `bake`, `drawStack`, `frameFor`, `mountTurntable` và kiểm tra schema manifest.
- Style pixel tạo viền silhouette sau khi xếp lớp; style paper dùng bóng từng lát, lớp dưới tối dần và vân giấy lấy màu từ CSS tokens.
- `node --test tests/render/*.test.mjs`: 3/3 xanh; kiểm tra canvas và hai style trong lab ở C4.
- Đã xem ảnh mobile G1 của Agy và sửa tọa độ chân turntable để mô hình nằm giữa canvas theo toàn bộ khung bake.
- Tiếp theo: C4 kiểm tra lab. Vướng: trình duyệt tự động của phiên Codex vẫn không khả dụng.

## 2026-11-27 · C4
- Đã tạo `design/lab/stack.html`: lưới asset, turntable, chỉnh squash/spacing/scale, chuyển A/B, nền giấy/quận và mô phỏng ô 64px cùng thẻ đất.
- Lab đọc manifest G1 của Agy qua URL `manifest`; sau khi merge sẽ tự đọc `assets/stacks/manifest.json`. Mặc định mở Tháp Rùa kiểu A · Pixel theo lựa chọn của người dùng.
- Kiểm chứng HTTP 200 cho lab, renderer, manifest và PNG G1; đã xem ảnh chụp Agy: [desktop](../../assets/stacks/check/g1-lab-desktop.png), [mobile 390px](../../assets/stacks/check/g1-lab-mobile.png), [so sánh sau sửa mái](../../assets/stacks/check/g1-lab-compare.png).
- Tiếp theo: Claude merge và mở lab. Vướng: ảnh desktop/mobile trên được chụp trước bản sửa căn giữa C3; công cụ trình duyệt Codex không khả dụng để chụp lại.

## 2026-11-28 · U1
- Đã thêm `design/themes/vietnam.css`, `classic.css` và `README.md`; palette/họa tiết lấy từ A1, có bí danh biến để tương thích `view.js` hiện hành.
- Đã tạo `design/lab/theme.html`, dùng trực tiếp `homeHtml`, `lobbyHtml`, `gameHtml`, `endHtml` và `createGame`; có nút đổi hai map, bốn màn hình và iframe 390×844.
- Kiểm chứng HTTP 200 cho trang, view, rules và hai SVG hoa văn; gọi thử renderer Node cho đủ 8 kết hợp map/màn hình thành công.
- Vướng: không chụp được desktop/mobile vì CUA báo `native pipe unavailable`; trang sẵn sàng xem tại `/design/lab/theme.html`.

## 2026-11-28 · U3
- Đã tạo `design/themes/components.css` cho nút viên thuốc, thẻ, ô bàn cờ, cột người chơi, sảnh chọn quân và các khối màn hình.
- Màu sắc, bo góc, bóng và font lấy từ biến theme; nút có bóng cứng và trạng thái nhấn lún. Lab nạp CSS thành phần sau hai theme.
- Kiểm tra mã CSS và link lab; chưa kiểm tra trực quan 390px do CUA/native pipe không kết nối được.
- Tiếp theo: U2 avatar renderer và bộ chọn trong lab. Vướng: cần cập nhật trạng thái BOARD ngoài worktree.

## 2026-11-28 · U2
- Đã thêm `src/render/avatar.js`: tải manifest sáu nhân vật mỗi map, dựng portrait/token đồng bộ và giữ quân hình học khi JSON/ảnh không có; chỉ số ghế ngoài 0–5 được chuẩn hóa an toàn.
- Đã thêm `tests/render/avatar.test.mjs` cho manifest hợp lệ, JSON thiếu/sai và chỉ số ngoài miền; lab có bộ chọn sáu avatar, portrait ở ghế/cột người chơi và token trên bàn, lựa chọn đồng bộ sang khung 390px.
- Kiểm chứng: `node --test tests/*.test.mjs` (29/29), `node --test tests/render/*.test.mjs` (6/6), HTTP 200 cho lab và hai manifest avatar.
- Tiếp theo: cập nhật BOARD và nhắn Claude mở cổng duyệt 2. Vướng: chưa chụp được màn hình desktop/390px vì CUA/native pipe không khả dụng.

## 2026-11-28 · U0/U4
- Sửa nhật ký C1 để chỉ ghi skill tại `.agents/skills/sprite-stacking/`; không còn nhắc bản `.claude/skills/` đã xóa.
- Thêm lab `design/lab/fonts.html`, so sánh Pixelify Sans, Tiny5, Jersey 10, Silkscreen, VT323, Press Start 2P và Inter ở 12/16/24px bằng câu thử tiếng Việt.
- Chọn Tiny5 cho tiêu đề/tiền/nhãn ngắn, Inter cho nội dung dài; thêm `--px`, font, bóng pixel và góc vuông vào cả hai theme. Metadata Google Fonts xác nhận Tiny5/VT323 có subset Việt.
- Kiểm chứng: 29/29 test game, 6/6 test renderer, `node --check` cho script lab, HTTP 200 và `git diff --check`; chụp trực quan chưa làm được do CUA/native pipe lỗi. Tiếp theo: U3p.

## 2026-11-28 · U3p
- Viết lại `design/themes/components.css` theo UI kit A5: border-image 9 ô cho nút, thẻ, cột bên và ô bàn cờ; icon đặc biệt lấy từ `assets/ui/icons/`.
- Hai theme khai báo URL ảnh qua biến; nút lún theo `--px`, dùng Tiny5 và màu chữ theo nền, không có bo góc/blur/gradient. Sửa mẫu font trong `design/lab/fonts.html` để dấu nháy không cắt thuộc tính style.
- Lab theme nạp Tiny5/VT323, giữ khung điện thoại có chiều rộng nội dung 390px. Nền pixel A4p chưa có nên `--bg-tile` đang dùng hoa văn hiện tại.
- Kiểm chứng: 29/29 test game, 6/6 test renderer; chưa chụp 8 tổ hợp màn hình do CUA/native pipe lỗi. Tiếp theo: U2p.

## 2026-11-28 · U2p
- Đã thay `src/render/avatar.js` bằng `src/render/sprite.js` và `design/themes/sprite.css`: nạp JSON/sheet PNG, vẽ portrait hoặc sprite, chuyển idle/walk/happy/sad bằng CSS steps trên phần tử con.
- Lab `design/lab/theme.html` có chọn sáu portrait, sprite trên bàn/cột chơi, nút thử bốn trạng thái và nút đi năm ô qua góc bàn; sprite đi bộ 64px, quân thường 32px.
- Đổi theme sang nền pixel, minh họa bàn và bản đồ PNG mới của Agy; xóa renderer/test SVG cũ. Lab giữ fallback quân hình học khi thiếu sprite.
- Kiểm chứng: 29/29 test game, 5/5 test render, cả hai manifest HTTP trả sáu avatar, mã script hợp lệ. Trình duyệt tự động vẫn lỗi native pipe; Claude chụp khi duyệt. Tiếp theo: báo cổng duyệt 2.
## 2026-11-28 · U7
- Dành dải `.pieces` riêng giữa tên và giá trong `design/themes/components.css`, có cỡ riêng cho cạnh dọc, ngang và điện thoại.
- Thêm `design/lab/pieces.html`: bàn thật, chuyển 1–6 người vào ô cạnh ngang, cạnh dọc hoặc góc, xem ở 1440px và 390px.
- Kiểm chứng: test game và render xanh; chưa chụp màn hình tự động. Ở 390px, cần Claude thu nhỏ hoặc gom quân trong `src/ui/pieces.js` để sáu người không tràn ô.
- Tiếp theo: U6; không vướng file trong phạm vi Codex.
## 2026-11-29 · U6
- Thêm `design/lab/social.html` và `design/themes/social.css`: chat giới hạn 30 tin/80 ký tự, biểu cảm 10 nút với bong bóng 2 giây, mic tắt mặc định và giữ để nói.
- Lab có vòng sáng người đang nói trên bàn/danh sách, huy hiệu vai trò, trạng thái mạng, chế độ khán giả và bố cục 390px thu chat thành nút.
- Icon A7/A8 chưa có trong nhánh hiện tại nên dùng ký hiệu tạm; cần thay khi Agy bàn giao. Chưa chụp được ảnh tự động, Claude sẽ chụp khi duyệt.
- Tiếp theo: U9; không vướng file trong phạm vi Codex.
## 2026-11-29 · U9
- Thêm `design/lab/xomla.html` và `design/themes/xomla.css`: 40 ô sương, lật mở 520ms, địa danh bằng `drawStack`, ba lựa chọn đi và ô đích sáng.
- Lab có bảng uy tín vòng 5/12, đấu giá kín, bầu cua, đoán giá chợ với trạng thái chờ kín và màn lật kết quả; thêm màn chuyền máy, công tắc sảnh và bảng kết thúc.
- CSS đã tham chiếu bộ ảnh A9 trong `assets/xomla/` của Agy; cần merge ảnh vào dev để hiển thị. Chưa chụp được ảnh tự động vì cổng dev 5173 không chạy.
- Tiếp theo: tích hợp A7/A8/A9 sau khi ảnh được merge, báo Claude mở cổng duyệt 3; vướng: ảnh còn ở nhánh Agy.
## 2026-11-29 · ảnh A7/A8/A9 cho U6/U9
- Nối ảnh biểu cảm, bong bóng, trạng thái mạng, mic và huy hiệu A7/A8 vào `design/lab/social.html` và `design/themes/social.css`.
- Nối ảnh sương, chiếu bầu cua, sáu mặt, hột lăn và phong bì A9 vào `design/lab/xomla.html` và `design/themes/xomla.css`.
- Các URL sẽ hiện sau khi Claude merge nhánh `agy/assets` vào dev; chưa chụp được ảnh vì dev server 5173 không chạy.
- Tiếp theo: báo Claude mở cổng duyệt 3; vướng: chờ merge ảnh Agy để xem trực quan.
## 2026-12-01 · C7
- Merge G8 của Agy; thêm `src/render/objects.js`, CSS sprite baked và lab `design/lab/board3d.html` với 40 ô, nút xây nhà, góc nghiêng, đo FPS.
- Thêm `tests/render/objects.test.mjs`: ô trống, góc 16 khung, khách sạn, ga và tiện ích đều qua; lab đạt 60 FPS với 40 khối ở 1440×900 và 390×844.
- Ảnh kiểm tra: `design/lab/check/c7-wide.png`, `c7-mobile.png`. Tiếp theo: hoàn thiện L1 và kiểm tra e2e; chưa vướng.
## 2026-12-01 · L1
- Ghép `objectHtml` vào `.board-objs` đứng thẳng, cập nhật vị trí sau `camera()`; thu bàn desktop để dock không che cạnh dưới, chỉnh camera theo ô đang xem trên điện thoại.
- Hàng tiền gọn trong 390px; khi bật thẻ, camera đưa ô đang xem lên vùng trống. Đặt `go` làm bố cục mặc định, giữ nút “Bố cục cũ”.
- Ảnh: `design/lab/check/l1-wide.png`, `l1-mobile.png`; `npm test` (101) và render (9) xanh. E2E phần chơi thử qua, nhưng bản đầy đủ dừng khi tải thêm trang online (cả khi ép layout classic); nghi trang PeerJS ngoài mạng chặn khởi động.
- Tiếp theo: Claude duyệt ảnh và kiểm tra lại E2E khi CDN ổn định; không vướng phần code L1.
## 2026-12-02 · U12
- Thêm `design/lab/festival.html`, `festival.js`, `festival.css`: ba cửa sổ hội làng trên bàn go, trạng thái nộp kín, đếm ngược 30 giây và lật kết quả.
- Hàm thuần `festivalHtml(secret, me, ctx)` nhận cấu trúc `S.fest` hiện hành, chỉ hiện danh sách người đã chọn; không đọc `picks` kín.
- Dùng ảnh A9 đang có; ảnh mới A12 có thể thế vào khi Claude merge. Tiếp theo: U13; không vướng phần code.
- Ảnh kiểm tra 12 trạng thái ở `design/lab/check/u12-*.png` (1440 và 390, trước/sau lật cho mỗi trò); `npm.cmd test` và render xanh.

## 2026-12-02 · U13
- Thêm ogHtml(tile) trong src/render/objects.js và CSS mây theo cạnh bàn; HTML chỉ có số ô, không chứa tên, giá hoặc quận.
- Lab design/lab/board3d.html có nút mở ô ngẫu nhiên: mây tan 360 ms rồi vật thể 3D mọc; giảm chuyển động thì bỏ hoạt ảnh.
- Test bảo mật nội dung sương trong 	ests/render/objects.test.mjs; ảnh 1440/390 trước/sau ở design/lab/check/u13-*.png.
- Tiếp theo: Claude ghép API vào giao diện thật; không vướng phần Codex.

## 2026-12-02 · U14
- Thêm `src/render/ground.js`: canvas nửa độ phân giải vẽ 40 phiến liền vành, dither biên, lối đi, mặt đất theo loại ô; ô sương chỉ vẽ đất trung tính.
- Sửa `src/go.css` và đúng nhánh `tileHtml` khi `ctx.layout === 'go'` trong `src/ui/view.js`: ô trong suốt, bảng tên nhỏ, hàng rào quận, cờ chủ và ô chọn nổi.
- Lab `design/lab/board-slab.html` thử hai map và Xóm lạ; `tests/render/ground.test.mjs` kiểm tra loại đất và sương. `npm test` 112/112, render 14/14 xanh.
- Ảnh lab `design/lab/check/u14-*.png` cho hai map và trạng thái sương ở 1440/390; `tools/art/capture_u14.mjs` chờ canvas vẽ rồi chụp, đo 59–61 FPS. Tiếp theo Claude duyệt hình và ghép sprite A16 khi có.

## 2026-12-02 · U14b
- Dùng manifest A16 và sprite đất, chuyển tiếp, lối đi, mặt phiến trong src/render/ground.js; ảnh lỗi trở về nét vẽ cũ.
- Trả bản đồ giấy vào giữa bàn go qua src/go.css; cập nhật lab design/lab/board-slab.html và test render.
- Sáu ảnh design/lab/check/u14b-*.png ở 1440/390: Dải đất, Phố Giấy, Xóm lạ; FPS 58–60. npm.cmd test 112/112, render 15/15 xanh.
- Tiếp theo: Claude duyệt và merge; không vướng.

## 2026-12-04 · U10 phần còn lại
- Tạo `design/lab/juice.html` và `design/themes/juice.css`: thẻ đất/Vận mệnh nghiêng tối đa 8° theo chuột, nút `.btn` nảy 170 ms.
- Cảm ứng không nghiêng; `prefers-reduced-motion` tắt cả nghiêng và nảy. Không sửa file `src/`.
- Ảnh kiểm `design/lab/check/u10-1440.png`, `u10-390.png`; thử tương tác Chrome, `npm test` 113/113 và render 15/15 xanh.
- Tiếp theo: Claude duyệt lab và ghép khi phù hợp; không vướng.
## 2026-12-07 · U15
- Dựng `src/render/customs.js` từ `viewFor`: banner, sổ tay, trình làng ba bước, dấu kết quả, hũ quỹ và hương ước; test escape và điều kiện kín ở `tests/render/customs.test.mjs`.
- Lab `design/lab/customs.html` và `design/themes/customs.css` dùng chữ G11 của `agy/assets`; CSS đã trỏ tới art A19 để tự hiện sau merge, ảnh kiểm ở `design/lab/check/u15-{1440,390}-{dau,giua,trinh}.png`.
- Trình duyệt đo trang 390 px: `scrollWidth = clientWidth = 390` ở cả ba trạng thái; `npm test` 124/124 và render 18/18 xanh.
- Tiếp theo: Claude ghép sáu hàm vào `main.js`; khi HUD đổi quỹ, gọi `updateFund(el, amount)` sau render để đếm số. Chưa vướng; U16 chưa làm.

## 2026-12-07 · U15 cập nhật G12
- `src/render/customs.js` lấy mức phạt từ `XL_TUNE.claimFine` hoặc tham số; lời nhắc lấy từ `customsHelp`/`noClaim` và thay `{fine}`.
- Sổ tay lệ chưa lộ chỉ hiện `teaser`; `hint` của lệ đã lộ nằm trong Hương ước. Lab dùng bản chữ G12 từ nhánh Agy.
- `tests/render/customs.test.mjs` kiểm tra hint kín không xuất hiện và tiền phạt mặc định/ghi đè. Tiếp theo: U16; không vướng.

## 2026-12-07 · U16
- Chuyển hiệu ứng nghiêng/nảy vào `src/go.css` và bộ gắn/tháo `mountJuice(root)` trong `src/render/juice.js`; lab U10 nay nạp chính hai file này.
- K5: trong `goHtml`, gắn `data-juice-tilt` lên `.go-pop .card` do `deedHtml`/`eventCardHtml` tạo; gắn `data-juice-bounce` lên các `.go-dock .btn` hành động.
- K5 gọi `mountJuice(document.querySelector('.game.go'))` sau render và gọi hàm tháo trả về trước khi thay màn. Test render kiểm tra chuột, cảm ứng, giảm chuyển động và tháo listener.
- Lab và hai tài nguyên `src/` trả HTTP 200; `npm test` 124/124, render 19/19. Trình duyệt headless lỗi GPU nên chưa chụp lại ảnh U16.
- Tiếp theo: Claude ghép thuộc tính và vòng đời vào `goHtml`/`main.js`, kiểm tra hình trong trình duyệt.

## 2026-12-08 · U21
- Thêm `tools/art/style_check.mjs` dùng Edge CDP đọc `__styleReport()` và lỗi console từ nhiều lab; JSON kết quả gọn, exit 1 khi trượt.
- `tools/art/style_check_core.mjs` đo saturation, lệch hue, ngân sách draw call/tam giác và màu palette; bỏ hue khi một màu có saturation < 8%.
- `tests/render/style_check.test.mjs` tái hiện lỗi S4 đá chuyển xanh; render 23/23 và test dự án 130/130 xanh.
- Cổng 5173 không phản hồi nên chưa chạy checker trên lab S5; tiếp theo Claude kiểm tra sau khi đưa file S5 của Agy vào nhánh tích hợp.

## 2026-12-08 · U21b
- Thay giới hạn HSL bằng `maxChroma` OKLCH; thêm `maxLightness` và miễn trần sáng cho `accentIds` trong `tools/art/style_check_core.mjs`.
- Palette chỉ đo màu xuất hiện ở `sourceHex`; `tools/art/style_check.mjs` tìm palette theo thư mục style và cảnh báo một dòng cho `maxSaturation` cũ.
- `tests/render/style_check.test.mjs`: OKLCH, màu nhấn, palette và đường dẫn; `npm.cmd test` 136/136, render 26/26 xanh.
- Tiếp theo: Claude duyệt commit, Agy đặt ngưỡng S5b; không vướng. `bash scripts/check.sh` bị WSL từ chối quyền nên dùng `npm.cmd test`.

## 2026-12-08 · U17
- Done: official 40-tile board renderer, shared ink module, local three.js 0.187.0, five S5 landmark meshes, and demo; commits `5413079`, `ebd971a`, `4fd4f40`.
- Files: `src/render/board3d.js`, `src/render/three/*`, `vendor/three/*`, `tests/render/board3d.test.mjs`, `tools/art/board3d-demo.html`.
- Checks: 136 project tests and 29 render tests pass; source modules/vendor/manifest/palette total 928,456 bytes plus 14,147 bytes of landmark strips. `bash scripts/check.sh` is blocked by WSL access denial.
- Next: Claude opens demo on the correct worktree and measures WebGL draw calls/style at 1440/390 before K7 wiring. No contract change proposed; U18 replaces placeholder token meshes with rigged characters.

## 2026-12-08 · U17b
- Done: ported ink sky, instanced trees, roadside props, detailed river, low-poly bridges and houses, Dragon Bridge, and twelve rigged GLBs into the official 40-tile renderer with one shared ink module.
- Files: `src/render/board3d.js`, `src/render/three/*`, `tools/art/board3d-{demo,compare}.html`, `tools/art/capture_u17b.mjs`, `tools/art/fixtures/u17b-compare.png`.
- Checks: style checker on local files passes at 284–286 draw calls, 1,286 landmark triangles, 1,696 character triangles, 0 console errors; 29 render and 136 project tests pass. Fixture is 181 KB.
- Next: Claude reviews the fixed-camera two-column image; the 40-tile ring occupies more foreground than the eleven-tile lab. `bash scripts/check.sh` remains blocked by WSL access denial; `npm.cmd test` passed.

## 2026-12-08 · U17c
- Done: fitted the full board bounds in the default camera, removed stray outer bridge blocks, made cel lighting exactly two steps, and reported camera-visible scenery layers plus per-material shading steps.
- Files: `src/render/board3d.js`, `src/render/three/{ink,terrainInk}.js`, `tools/art/{style_check*,style.schema.json,capture_u17c.mjs,fixtures/u17c-*}`, `tests/render/style_check.test.mjs`.
- Checks: demo style passes with 8 required layers and max 2 shading steps; 278 draw calls, 1,286 landmark triangles, 1,696 character triangles, zero console errors; `npm.cmd test` 136/136. Captures: 232,347 B compare and 29,312 B mobile. `bash scripts/check.sh` blocked by WSL access denial.
- Proposal for Agy's `assets/3d/style-vietnam.json`: `"requiredLayers":["terrain","sky","clouds","trees","props","river","river-ripples","river-banks"]`, `"maxShadingSteps":2`; for Claude's `KAIZEN.md`: K12, checker passed while scenery/shading diverged because it measured only budget/color; now `layers` and `shadingSteps` checks, status `auto`.
- Next: Claude reviews the U17c captures. The lab's eleven-tile camera still clips its own image; the 390 px full-board view has small tiles. Real-device FPS and gameplay integration were not verified.

## 2026-12-08 · U17d
- Done: added a rear west mountain range, denser instanced river rocks and trees, more merged roadside props, hard two-tone shading, tile ink outlines, and removed duplicate white box houses. Commits `53ae5ab`, `b0a4abd`.
- Files: `src/render/board3d.js`, `src/render/three/{mountains,trees,props,tiles,terrainInk,ink}.js`, `tools/art/{style_check_core.mjs,capture_u17d.mjs,fixtures/u17d-*}`, `tests/render/style_check.test.mjs`.
- Checks: style checker passes 10 required layers and 2 shading steps at 282 calls and 0 console errors; `npm.cmd test` 142/142 and render tests 32/32 pass. Captures are 239,960 B (2880×900, two 1440×900 panels) and 29,985 B (390×844).
- Next: Claude reviews captures and merges when approved. The shared port 5173 served another worktree, so verification used a temporary server on 5181 and stopped it afterward; phone zoom remains K7.
## 2026-12-08 · U17e
- Done: added OKLCH same-hue accent checks across all `characterAccents`, with grey handling, compact pair reports and schema defaults.
- Files/checks: `tools/art/style_check_core.mjs`, `tools/art/style.schema.json`, `tests/render/style_check.test.mjs`; `npm test` 142/142, render 34/34 pass.
- Next: A21c's four named pairs measure ΔE 0.2005–0.2504, so default 0.20 passes them; regression uses 0.26 and Agy/Claude should choose the production threshold or a pattern rule.
## 2026-12-09 · U17e2
- Done: replaced 12-accent ring checks with four-seat OKLab distance rules; accents now produce soft warnings only. Rings, tiles and owner flags read `view.players[seat].color` with one shared fallback.
- Files/checks: `tools/art/style_check{_core.mjs,.mjs}`, schema, `src/render/{board3d.js,three/*}`, render tests; npm 142/142, render 34/34, demo style check passed on port 5181.
- Next: Agy adds `seatColors` to palette and the style JSON path; Claude passes the same four seat colors in the game view. No U17f work started.

## 2026-12-09 · U17f
- Done: restored lab tree, roadside and terrain/river builders in the official 40-tile scene; packed the lab tile decals into one 40-cell atlas, raised/thickened outlines, and added `layerCounts`/`minLayerCounts`.
- Lab → src map for Agy: `boardInk.js` → `board3d.js`; `inkShader.js` + `inkPass.js` → `three/ink.js`; `terrainInk.js`, `trees.js`, `props.js`, `sky.js`, `characters.js`, `houses.js`, `dragonBridge.js`, `glbLoader.js`, `stackMesh.js` → same names in `src/render/three/`; `stackScenery.js` → `three/landmarks.js`; lab `three/layout.js` → `three/scenicLayout.js`, with the 40-tile ring in `three/layout.js`/`three/tiles.js`.
- Checks/files: `tools/art/style-board3d-demo.json` uses lab scene counts (24 trees, 11 rocks, 10 bushes, 8 roadside props, 4 shader clouds, 56 bank stones); 284 calls/0 console errors, 142 project and 35 render tests pass; `fixtures/u17f-compare.png` and `u17f-390.png` under 400 KB. The lab source currently has no separate sign or bench builder; its lamps are part of the bridge/road builders.
- Next/proposals: Agy should import the mapped `src/` modules from `design/lab/board-ink.html` and add `minLayerCounts` from `tools/art/style-board3d-demo.json` to Agy-owned `assets/3d/style-vietnam.json`; Claude can mark K13 `auto` with `tests/render/style_check.test.mjs`. Full-board camera still makes the shared scenery small at 390 px (K7 zoom).

## 2026-12-09 · U17g
- Done: `focus(i|null)` now eases between the 40-tile overview and a camera frame calibrated to the lab's 10.6-unit edge view; pure `boardFrame` test covers the framing. The west/back mountain range is grounded, broader and two-tone; instance geometry checks `floatingObjects` against terrain or lot-pad height.
- Same 720×900 frame, lab → official `layerCountsInView`: trees 17→24, rocks 9→12, bushes 7→10, street props 8→8, grass tufts 21→22, river-bank stones 48→60. The lab counts are computed from its scene builders and fixed camera by `capture_u17g.mjs`; the official report also gives mountains 3 in view and 0 floating objects.
- Files: `src/render/board3d.js`, `src/render/three/{framing,mountains,trees,props,terrainInk}.js`, render tests, `tools/art/{capture_u17g.mjs,board3d-demo.html,board3d-compare.html,style_check_core.mjs,style-board3d-demo.json,fixtures/u17g-*.png}`. Checks: 284 whole/282 focus draw calls, 0 console errors, render 37/37, `npm.cmd test` 142/142, temporary port 5181 matched this worktree and was stopped.
- Next: Claude reviews the three fixtures. Visual review found matched scale and denser scenery; the official lots still show fewer decorative fences than the lab. Agy-owned lab and style JSON remain untouched; propose K13 `auto` via the in-view counts and floating check.

## 2026-12-14 · U18b
- Done: `board3d` passes the optional roster to the character builder and tracks every roster seat; existing character loading already isolates duplicate IDs and applies avatar rules by `cfg.id`.
- Files/checks: `src/render/board3d.js`, `tests/render/characters.test.mjs`; render 40/40 and project 147/147 passed. Next: Claude commits these changes for 0.11.0.

## 2026-12-14 · U22
- Done: `powerLineConflicts` caught 5 defects on the original Vietnam board, then 0 after replacing poles/wires with roadside stalls and bikes; `tileOverlaps` remains 0.
- Done: portrait `boardFrame` fits five complete tiles in the 90–644 px safe area; narrow tile numbers/labels grew, and `setPickable(indices|null)` draws outlined flat rings plus corner markers.
- Files: `src/render/{board3d.js,three/{boardVietnamManifest,footprints,framing,props,terrainInk,tiles}.js}`, `tools/art/{style_check_core,capture_u22}.mjs`, two `u22-*.png` screenshots, render tests.
- Checks: render 43/43, project 151/151, Vietnam style pass, 282 desktop/182 phone draw calls; port 5184 stopped. Visual review: labels 14/16 remain somewhat crowded on 390; the corner marker is still visually heavier than the ring. Next: queue runner commits; Claude reviews screenshots.

## 2026-12-14 · U23
- Done: shuffled tiles, decals, labels, lots and revealed special props follow `layout`; hidden identities share one fog scene tile, festivals get a flat banner, and clouds part in 400 ms or instantly with reduced motion. The normal board keeps its prior path.
- Conservative choice: hide position-bound central landmarks and manifest corners throughout Xóm lạ, since remapping them could disclose unseen identities; Claude can restore them when position-independent art is available.
- Checks: render 47/47, project 151/151, Vietnam style pass (normal 284, Xóm lạ 196 calls), screenshots `tools/art/u23-{1440,390}.png` (204/132 calls); port 5187 stopped after capture.
- Vision criticisms: repeated straight fog bands, dark/yellow sawtooth along the inner edge, exposed beige lot feet and a floating-cloud look; 390 focus shows one edge and HUD crowds the top. Next: A25 cloud art and Claude HUD review. Proposed BOARD row: `U23 | 3D Xóm lạ | codex | review | claude | render 47/47, npm 151/151, style pass`; BOARD is outside this task's explicit edit-only paths.

## 2026-12-15 · U24
- Done: six-seat roster, seat-colored instanced rings, camera-aligned 3×2 crowd placement with a compact count label, and optional A24 lot loader with states empty/owned/mortgaged/levels 1–5; missing assets retain legacy lots.
- Conservative choice: `lotManifest` stays opt-in until Agy's GLBs join this branch; no Agy assets were copied. The loader uses A24's UV palette and recolors `flag_cloth` from `view.players[seat].color`.
- Files: `src/render/board3d.js`, `src/render/three/{characters,houses,lotStates,lotsManifest}.js`, render tests, `tools/art/{board3d-demo.html,capture_u24.mjs,u24-1440.png,u24-390.png}`.
- Checks: render 53/53, project 151/151, Vietnam style pass, screenshots 288/286 draw calls. Vision criticism: six are countable at 1440; at 390 the count label is small and seems to float behind the group, individual figures remain hard to count, and figures touch tiles 1/39; cream edge only slightly helps dark purple. A24 visual integration awaits assets; Claude can enable the manifest after merge.


## 2026-12-15 · U22b
- Done: added failing 40-tile centre/corner viewport check (initially tile 0 at x≈924 on 390 px), then made portrait focus use whole-board framing and inset the river ends/caps.
- Conservative choice: portrait focus now preserves the entire board; this makes tile text and pieces small at 390 px, so a separate reading mode needs design review.
- Files: `src/render/{board3d.js,three/framing.js,three/terrainInk.js}`, `tests/render/{board3d,style_check}.test.mjs`, `tools/art/{style_check*.mjs,capture_u22.mjs,u22-1440.png,u22-390.png}`.
- Checks: render 56/56, project 151/151, Vietnam style pass at 390 and 1440 (0 projected points/meshes outside, 272 calls); captures 280 calls, 120/37 KB. Vision: all 40 tiles visible and blue strip gone; phone board/text remain small, large sky/bottom gaps, HUD covers sky, repeated empty lots, angular left mountains, straight river segment. No blockers; port 5184 stopped.

## 2026-12-15 · U23b
- Done: added a geometry check that failed on the old two-layer fog (20 fills for 10 hidden tiles), then made one low inked cloud per hidden tile; plan bounds stay within each tile +5%, cover it, and total fill area stays within hidden tile area for 10/20/36 hidden tiles.
- Conservative choice: keep the reveal as a 400 ms contraction of the same cloud; do not change camera/HUD outside render ownership. The demo now opens 20 alternating tiles for `u23-{1440,390}.png`.
- Files: `src/render/three/fog.js`, `tests/render/board3d.test.mjs`, `tools/art/{board3d-demo.html,capture_u23.mjs,u23-1440.png,u23-390.png}`. Checks: render 57/57, project 151/151, Vietnam style pass at 1440/390, captures 212 draw calls; PNGs 361/104 KB.
- Vision criticisms: cloud edges now fit tiles but still resemble white scalloped slabs rather than soft clouds; at 390 the board fills only the upper half, tile numbers are hard to read, and a large blank area remains below. Next: A25 cloud art and Claude camera/HUD review; queue runner commits this task.
## 2026-12-15 · U24b
- Done: red-first 2–6 figure footprint check; tile-contained formations, no count sprite; real A24 manifest loads by default with file test. Six-player shadows are disabled to stay below 300 draw calls.
- Files: `src/render/board3d.js`, `src/render/three/{characters,houses}.js`, `tests/render/{characters,lotStates}.test.mjs`, `tools/art/{board3d-demo.html,capture_u24.mjs,u24-1440.png,u24-390.png}`.
- Checks: render 63/63, project 151/151, Vietnam style pass at 1440/390; final captures 170/204 calls, 123/37 KB, A24 loaded. Conservative limit: 390×844 overview frustum 51.60 makes a six-player figure 0.60×0.70×cos(44°)×844/51.60 = 4.94 px, so 14 px requires a closer camera or separate reading view outside render ownership.
- Vision criticisms: at 1440 heads and foot rings remain tightly packed beside the corner gate; at 390 figures cannot be counted or identified, tile text is hard to read, and large sky/ground gaps remain. Next: lead to review mobile framing/HUD; no blocker to this render patch.
