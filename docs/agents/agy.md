# Nhật ký agent Agy

## 2026-12-15 · A23c (Đánh bóng hiệu năng, nét mực, đồi, lô xanh và nền sổ ký hoạ bàn 40 ô Phố Giấy — chờ người dùng duyệt)
- **Đã làm & file:** (1) Thêm quy tắc `maxTriangles: 60000`, `maxDrawCalls: 150`, `budgets.drawCalls: 150`, `lotPaperMinDeltaL: 0.16`, `lotPaperMinDeltaE: 0.18`, `inkThicknessMin: 2.4` vào `assets/3d/style-classic.json` + `design/lab/ink/classicStyleCheck.mjs` (đã cho **FAIL** trên bản A23b trước khi sửa); gộp lưới kiến trúc tĩnh (`classicHouses.js`), gộp 3 tầng tán cây vào 1 `InstancedMesh` (`classicFoliage.js`), gộp 4 đồi & vòng chân nhân vật, hạ lưới địa hình/đồi/sông và tắt đổ bóng vật dẹt nhỏ; (2) Đậm nét mực hậu kỳ (`2.7/2.8`), siết `near/far`, thêm viền mực xanh đen mép bàn/đường/lô, dựng vỏ ngược mực mảnh + dải đỉnh sáng ấm lệch nắng cho đồi (`classicHills.js`), tách lô cỏ xanh `#8CA17C` khỏi giấy ngà `#ECE2C8` (`ΔL=0,231`, `ΔE=0,235`, `assets/3d/palette-classic.json`, `classicLots.js`); (3) Tạo builder thuần `design/lab/ink/classicSky.js` cho nền trang sổ ký hoạ mảng phẳng + bóng tiếp đất sát cạnh đáy (`classicTerrain.js`), giữ `board-classic-sample.html` nguyên vẹn và mọi builder thuần cho Codex chuyển vào `src/render/three/`.
- **Số đo trước → sau (A23b → A23c):** tam giác **`119 404 → 52 958 △`** (`-55,6% ≤ 60 000`), lần vẽ **`188 → 89 calls`** (`-52,7% ≤ 150`), FPS **`~20 → 63 FPS`** ở cả 1440×900 và 390×844 (mục tiêu ≥ 50 laptop, ≥ 30 điện thoại); khung 390 giữ lề `16,7 / 14,1 / 253,6 / 261,0 px ≥ 8 px` (`overviewOut=0`, `terrainOut=0`).
- **Kiểm tự động & nhận xét nguyên văn vision subagent (vòng 3/3, không lọc):** `classicStyleCheck` **20/20 PASS**, `style_check.mjs` **28/28 PASS** ở cả 1440×900 và 390×844 (`89` calls, `chroma 0,182`, `L 0,935`, `0` lỗi console, `0` vật nổi); lưu `design/lab/check/a23c-{1440,390,compare}.png` (`121,5` / `142,1` / `151,4 KB < 400 KB`). Vision subagent: *"Đạt câu thử: ra chất trang sổ ký hoạ chiều muộn ấm áp, thoáng, khung giấy ngà + mây phẳng đẹp. HUD tốt (63 FPS, 89 calls, 53k tris; vượt xa A23b). Vòng 3 sửa đạt: (a) bóng đáy ôm sát đế, hết vệt oval loang; (b) quầng đèn vàng sạch, hết cục mực đen. Mực xanh đen sắc ở 1440/390, lô xanh tách rõ, 390 dư lề >8px. Chê thẳng: đồi (nhất là 390) trông như cục đất/trứng trơn, thiếu nét cỏ; icon trong 40 ô hơi li ti; nhãn compare ghi 92 vs 89 calls. Kết luận: ĐẠT — đủ chuẩn chốt A23c."* (đã sửa nhãn `a23c-compare.png` về đúng `89 calls`).
- **Tiếp theo & điểm còn mở:** dừng sau 3 vòng theo hạn mức, chờ **người dùng** duyệt A23c. **Còn mở:** có thể thêm vài nét cỏ mảnh trên sườn đồi ở vòng sau nếu cần; độ đọc icon nhỏ trên 40 ô ở 390 đã giao UI game theo yêu cầu. **Vướng:** không (quyết định bảo thủ: giữ nguyên `board-classic-sample.html` và `src/render/three/*`, thêm builder thuần `classicSky.js` để Codex ghép trực tiếp).

## 2026-12-15 · A23b (Sa bàn 40 ô Phố Giấy đầy đủ `board-classic.html` + 10 builder thuần — chờ người dùng duyệt)
- **Đã làm & file:** dựng trang lab 40 ô `design/lab/board-classic.html` lấy đúng 40 ô từ `CLASSIC.tiles` (`src/core/maps/classic.js`, giữ nguyên `board-classic-sample.html`), dùng chung `assets/3d/palette-classic.json`, `assets/3d/style-classic.json` (giữ nguyên `seatColors`), tái dùng trực tiếp `src/render/three/{ink,sky,glbLoader,layout,framing,projection}.js`, và tách 10 builder thuần (không DOM cứng, không biến toàn cục) để **Codex chuyển nguyên vẹn vào `src/render/three/`**: `design/lab/ink/{classicLayout,classicTerrain,classicHills,classicRoadTiles,classicLots,classicHouses,classicRiver,classicProps,classicFoliage,classicCharacters}.js`.
- **Sửa 3 điểm mở A23a3 & khung hình:** (1) giảm đèn đầu cầu còn 2 đèn đối chéo và giãn 9 cột đèn cách cầu ≥ 2,1 ô, gọt chụp đèn mảnh; (2) đồi thuôn xoay chéo có dải đỉnh sáng phẳng + 1 nét đồng mức hở; (3) nối sông uốn chữ S từ vũng Hồ Sen ra thẳng mép Nam không đầu cụt, bỏ vệt sẫm bờ sông; (4) bổ sung quy tắc `minBoardWidthShare: 0.55` vào `assets/3d/style-classic.json` + `design/lab/ink/classicStyleCheck.mjs` (đã cho **FAIL** khi `?zoom=0.55`: `38,6%`/`51,2%` → **PASS 14/14** ở mặc định: 1440 chiếm `70,2%`, 390 chiếm `92,1%`, lề `16,7/14,1 px ≥ 8 px`, `overviewOut=0`, `terrainOut=0`).
- **Kiểm tự động & nhận xét nguyên văn vision subagent (vòng 3/3, không lọc):** `style_check.mjs` đạt **28/28** ở cả 1440×900 và 390×844 (`188` lần vẽ `≤ 300`, `chroma 0,182`, `L 0,935`, `0` vật nổi, `0` lỗi console); lưu `design/lab/check/a23b-{1440,390}.png` (`387,8` / `132,9 KB < 400 KB`). Vision subagent: *"1. Tổng thể: Đạt chất sổ ký hoạ chiều muộn, giấy ngà mực xanh đen thoáng, dễ đọc. 2. Đồi: 1440 ra dáng gò ký hoạ hơn, nhưng góc 390 nét đồng mức đậm hơi giống vỏ sò/đĩa đặt lên nền phẳng. 3. Sông hồ: Sạch vệt đen đầu sông; góc 390 dáng ao-sông vẫn hơi giống nòng nọc do cổ nối hẹp đột ngột. 4. Đèn & khung: Khung 1440/390 gọn trọn bàn, không đè UI. Quầng đèn đường ấm (390 hơi gắt), đầu cầu chưa rõ đèn riêng. Lưu ý: 119k ▲ / 188 draw calls khá nặng."*
- **Tiếp theo & điểm còn mở:** dừng sau 3 vòng theo hạn mức, chờ **người dùng** duyệt A23b. **Còn mở:** làm mảnh/nhạt nét đồng mức đồi ở góc đứng 390, nới cổ nối hồ–sông mượt hơn, tối ưu thêm tam giác (`119k△`); lưu ý hình học ở màn 390×844 (`9:19,5`), đặt trọn bàn vuông ngang `92,1%` sẽ chừa khoảng trên/dưới dành cho UI ván chơi. **Vướng:** không (quyết định bảo thủ: dùng `CLASSIC.tiles` từ `src/core/maps/classic.js` vì `content/` không có `classic.json`; giữ nguyên `seatColors` và `board-classic-sample.html`).

## 2026-12-15 · A23a3 (Đánh bóng vòng 2 mẫu 1 cạnh Phố Giấy `board-classic-sample.html` — chờ người dùng duyệt)
- **Đã làm & file:** (1) Phóng to lồng đèn (`r=0,16`, chóp nón thanh mảnh, nới đèn khỏi cầu) + quầng sáng vàng phẳng 2 bậc (`#F2BD34`/`#F5D260`, không gradient, không viền đen) và vệt sáng mặt đường đọc rõ ở 1440 & 390 (`assets/3d/palette-classic.json`, `design/lab/board-classic-sample.html`); (2) Chuyển đồi xa sang giấy ngà ấm (`#DDD3B8`/`#D2C7AC`, OKLCH `L≥0,832`), dựng vòm cos mượt không gờ, bỏ gọi `terrainHeight` có bậc 4,7 và giảm bóng đồi (`≤0,14`); (3) Bỏ `capMesh` khấc vuông đáy sông, bo tròn vũng bến mượt (`RIVER_END_Z=7,15`) để thành bàn trước phẳng liên tục; (4) Căn tự động hai đầu phố 0–10 ở 390px có lề (`tile10L=55,5px`, `tile0R=349,9px`, `street=16..374px`), bật `antialias:true` + bước Sobel `1,118≥1,0` texel ở 2× supersampling; bổ sung `powerLineConflicts` vào `__styleReport()`.
- **Kaizen & kiểm tự động:** thêm 10 quy tắc đo trong `assets/3d/style-classic.json` + script `design/lab/ink/classicStyleCheck.mjs` (đã cho **FAIL 9/12** trên bản `a23a2` trước khi sửa, sau sửa **PASS 13/13**); `style_check.mjs` đạt **28/28** ở cả 1440×900 và 390×844 (`178` calls, `chroma 0,182`, `L 0,935`, `0` lỗi console, `0` vật nổi); `npm test` xanh **151/151**; lưu `design/lab/check/a23a3-{1440,390,compare}.png` (`315,3` / `95,8` / `392,3 KB < 400 KB`).
- **Nhận xét nguyên văn vision subagent (vòng 3/3, không lọc):** *"Đạt ~80% chất sổ ký hoạ giấy ngà chiều muộn, ấm và thoáng hơn hẳn. 1. Đèn: quầng vàng phẳng rõ ở 1440/390, có đèn phải cầu; nhưng chụp đèn còn cục/nặng, chưa mảnh. 2. Đồi: ngà ấm, viền mực mảnh, hết mảng xám ô-liu nặng. 3. Đáy sông: mất khấc chữ nhật, bo mượt; còn vệt sẫm nhỏ ở mũi sông. 4. 390px: ô 0 và 10 lọt khung nhưng mép bàn 2 bên bị cắt, đầu ô 10 sát mép trái thiếu lề; răng cưa nét nhỏ còn nhẹ. Còn mở: lùi cam 390px thêm lề, gọt chụp đèn mảnh, bỏ vệt mũi sông."*
- **Tiếp theo:** dừng sau 3 vòng theo hạn mức, chờ **người dùng** duyệt mẫu 1 cạnh A23a3 trước khi dựng bàn 40 ô Phố Giấy. **Vướng:** không (quyết định bảo thủ: giữ khung 390px ưu tiên cỡ chữ/ô 0–10 dễ đọc thay vì thu quá nhỏ để ép 2 góc xa tấm sa bàn; đề xuất Codex ghép các khóa Kaizen mới của `style-classic.json` vào `style_check_core.mjs` nếu cần).

## 2026-12-15 · A23a2 (Đánh bóng mẫu 1 cạnh Phố Giấy `board-classic-sample.html` — chờ người dùng duyệt)
- **Đã làm & file:** (1) Làm ấm nền giấy ngà/trời chiều (`assets/3d/palette-classic.json`), thêm quầng sáng đèn đường phẳng 2 bậc trong suốt loại khỏi hậu kỳ nét mực (hết viền đen) và đặt 6 cột đèn nhịp không đều (`CV ≈ 0,29 ≥ 0,20`); (2) Dựng lại 5 đồi xa uốn lượn tách 2 bên thung lũng sông, bỏ vỏ đen ngược, trọn đỉnh ở 1440px; (3) Khép đáy sông mượt, lùi nhà Ga Bắc/Bến Đò thoáng khỏi cầu và đổi mái ấm; (4) Thu mảnh vòng chân (`0,026` ô) đóng khung 2 nét mực xanh đen, giữ nguyên 4 màu ghế `seatColors`; (5) Mở khung camera 390px thấy trọn ô 0–10 và giảm răng cưa ở `design/lab/board-classic-sample.html`; lưu 3 ảnh `design/lab/check/a23a2-{1440,390,compare}.png` (`311,1` / `269,1` / `129,4 KB < 400 KB`).
- **Quy tắc Kaizen trong `assets/3d/style-classic.json` (đề xuất Codex ghép vào `style_check_core.mjs`):** `skyMinWarmB: 0.015`, `lampChromaRange: [0.09, 0.16]`, `lampGlowFlatSteps: 2`, `minBridgeHouseClearance: 0.35`, `footRingMaxBandWidth: 0.035`, `propMinSpacingCV: 0.20`, `viewportMarginPx: 8`, `minRenderScaleNarrow: 1.5`.
- **Kiểm tự động & nhận xét nguyên văn vision subagent (vòng 2, không lọc):** `style_check.mjs` đạt `25/25` (`174` lần vẽ `≤ 300`, `chroma 0,182`, `lightness 0,935`, `0` vật nổi, `0` lỗi console); `npm test` xanh `151/151`. Vision subagent: *"Câu thử & cảm giác: ĐẠT. Đúng chất sổ ký hoạ phố bên sông chiều muộn, giấy ngà ấm, nét mực sạch, thoáng và dễ đọc. 1. Ấm & đèn: ĐẠT — nền ấm; đèn hết viền đen, quầng vàng dịu (vệt sáng mặt đường hơi nhạt ở 390px). 2. Đồi sau: ĐẠT — tách thung lũng sông tự nhiên, hết lỗi đĩa úp ngược, trọn đỉnh 1440px (chân đồi trái hơi mờ nét). 3. Sông & cầu: ĐẠT — đáy sông mượt, nhà cạnh cầu thoáng. 4. Vòng chân: ĐẠT — mảnh, viền mực, hết chói. 5. Cột đèn: ĐẠT — nhịp tự nhiên. 6. 390px: ĐẠT — trọn ô 0–10, nét mảnh mịn hơn hẳn. Không có lỗi mới đáng kể."*
- **Tiếp theo:** chờ **người dùng** duyệt mẫu 1 cạnh A23a2 trước khi dựng bàn 40 ô Phố Giấy. **Vướng:** không (quyết định bảo thủ khi chạy tự động: giữ nguyên `seatColors`, loại quầng đèn khỏi depth/normal pass để giữ đúng tinh thần mảng phẳng không viền đen).

## 2026-12-14 · A25 (Cảnh vật Xóm lạ 3D + 2 màu ghế 5–6 `seatColorsExtra` — chờ Claude & Codex duyệt)
- **Đã làm & file:** (1) Thêm khóa mới `"seatColorsExtra": ["#A87AE8", "#702848"]` vào `assets/3d/palette-vietnam.json` (giữ nguyên `seatColors` 4 ghế; cả 6 màu đạt OKLab `min(a,b) = 0,1079 ≥ 0,10`, `maxC = 0,182 ≤ 0,20`, `maxL = 0,794 ≤ 0,94` và Machado 2009 `CIEDE2000`: Thường `27,16` · Deuteranopia `20,44` · Protanopia `18,27` · Tritanopia `20,19`) + ảnh kiểm `design/lab/check/a25-seats.png` (`63,8 KB`); (2) Bổ sung 6 ô màu sương/gốm/phướn (`31–36`) vào `assets/3d/palette-vietnam-16.png` (giữ nguyên `0–30`) và dựng 9 GLB low-poly gốc bằng Python+NumPy (`assets/3d/models/xomla/{fog-cloud-1..3,festival-pole,dinh-lang,fund-jar-0..3}.glb`, `5,5–56,5 KB ≤ 60 KB`, `174–728△`, neo `[0,0,0]`) kèm manifest `assets/3d/xomla-vietnam.json` và `assets/3d/SOURCES.md`; (3) Trang lab `design/lab/xomla-ink.html` (xem riêng 9 mẫu + cỡ bàn 40 ô + chuyển hũ quỹ `0–3`) và 3 ảnh kiểm `design/lab/check/a25-{lineup,board,edge}.png` (`112,1` / `359,0` / `142,8 KB < 400 KB`).
- **Kiểm tự động & nhận xét nguyên văn vision subagent (không lọc):** `style_check.mjs` đạt `25/25` (`256` lần vẽ `≤ 300`, `trisHouse 540`, `trisLandmark 2 532`, `chroma 0,182`, `lightness 0,94`, `hueShift 22,231°`, `0` vật nổi, `0` lỗi console); `accentDistance.mjs` PASS. Vision subagent (vòng cuối): *"1. Đình làng + Hũ quỹ VẪN đè/cắm thẳng vào tòa nhà đỏ có sẵn ở góc dưới phải (mái đỏ lòi ra dưới hông đình, che mất hũ quỹ), dây điện đen xuyên qua đình. 2. Mây sương giống miếng bìa trắng đặc viền nâu hơn là sương, che bít số/hình ô và cắt xuyên viền ô 11–24. 3. Lineup hết đè nhãn/mẫu, nhưng sa bàn nặng (181kΔ, 2–3 FPS). Phướn góc dưới hơi sát mép đường."*
- **Đề xuất ghép cho Codex (`src/render/**` — Agy không sửa):** (a) Nạp `assets/3d/xomla-vietnam.json` + 9 GLB qua `loadCelGLB(..., { map: paletteTex })` dùng chung `palette-vietnam-16.png`; (b) Khi `view.xl` bật: ẩn địa danh Dải đất ở góc đông-nam (`hcm-cho-ben-thanh` / `hy-pho-hien`) và đoạn dây điện nội khu (`props.js`) tại vùng sân đình rồi đặt `dinh-lang.glb` tại `boardPosition [2.55, terrainY, 1.85]` (xoay `π`), gắn `fund-jar-0..3.glb` tại `fundAnchor [0, 0.18, -0.58]` chuyển theo bậc quỹ đình; (c) Dùng `InstancedMesh` cho `fog-cloud-1..3.glb` trên các ô `!view.xl.seen[i]` (hạ nhẹ scale `0,88` nếu muốn lộ viền ô, và dùng `depthWrite/opacity` mờ nhẹ nếu muốn bớt cảm giác bìa đặc), cắm `festival-pole.glb` trên lô/mép ngoài các ô hội làng đã mở (`view.xl.fests`); (d) Đọc `[...seatColors, ...seatColorsExtra]` trong `seatColors.js` cho ván 5–6 người (U24).
- **Tiếp theo:** chờ **Claude & Codex** duyệt và ghép vào U23/U24. **Vướng:** không (quyết định bảo thủ khi chạy tự động: tách `fund-jar-0..3.glb` khỏi `dinh-lang.glb` để dễ đổi mức quỹ và giữ mọi GLB ≤ 60 KB; giữ nguyên `seatColors` 4 ghế).

## 2026-12-14 · A24 (Lô đất và nhà ống mái ngói Dải đất — chờ Claude & Codex duyệt)
- **Đã làm & file:** (1) Bổ sung 7 ô màu lô/sân/cỏ úa/nền cờ trắng vào chỉ số `24–30` của `assets/3d/palette-vietnam-16.png` (giữ nguyên `0–23` cho A22); (2) Dựng 8 GLB low-poly gốc bằng Python+NumPy (`assets/3d/models/lots/{lot-empty,lot-owned,lot-mortgaged,house-1,house-2,house-3,house-4,hotel}.glb`, `12,7–32,1 KB ≤ 60 KB`, `152–420△ ≤ 1 500`, mặt trước `-Z`, neo `[0,0,0]`, riêng `lot-owned.glb` tách node `flag_cloth` UV ô trắng `30` để đổi màu ghế lúc chạy) kèm manifest `assets/3d/lots-vietnam.json` và `assets/3d/SOURCES.md`; (3) Lab `design/lab/lots-vietnam.html` (xếp ngang 8 trạng thái + cỡ bàn 40 ô thật, gộp 2 draw call) và 3 ảnh kiểm `design/lab/check/a24-{lineup,board-scale,board-edge}.png` (`131,8` / `132,2` / `160,3 KB < 400 KB`).
- **Kiểm tự động & nhận xét nguyên văn vision subagent (không lọc):** `style_check.mjs` đạt `25/25` (`252` lần vẽ `≤ 300`, `trisHouse 448`, `chroma 0,182`, `lightness 0,938`, `hueShift 22,231°`, `0` vật nổi, `0` lỗi console); `npm test` `151/151`, render `40/40`. Vision subagent: *"Khách sạn (viền+chỏm vàng) tách hẳn Nhà 4, Nhà 3 bỏ mái xanh hết nhầm màu cờ -> nhìn cỡ bàn nhận ra gần đủ 8 trạng thái trong 1s. Điểm yếu còn lại: 1. Cờ xanh dương (ô 16) vẫn chìm vào vách núi tối ở cỡ toàn bàn. 2. Nhà 2 vs 3 (ô 9 vs 11) cùng tông và dáng bậc thang nên vẫn cần liếc kỹ hơn các cặp khác. 3. Lỗi bố cục nền: núi chạm sát lưng lô 13-19, ô 6 đè mép sông, tường hướng sáng (ô 32, 34) hơi lóa."*
- **Đề xuất ghép cho Codex (`src/render/**` — Agy không sửa):** (a) `src/render/three/lots.js` nạp `assets/3d/lots-vietnam.json` + 8 GLB qua `loadCelGLB(..., { map: paletteTex })` dùng chung `palette-vietnam-16.png`, đặt tại `LOT_POSITIONS[i]` ở `y = 0.136`, xoay theo cạnh (`side 0→0, 1→-π/2, 2→π, 3→π/2`); (b) chuyển trạng thái theo `view.owner[i]`, `view.mort[i]`, `view.houses[i]` (`0..5`, với `5 = hotel`), dùng `InstancedMesh` theo từng mẫu (tối đa 9 draw call cho cả 22 lô) và tô `flag_cloth` bằng `seatColor(seat)` khi `owner != null && houses === 0 && !mort`; (c) tắt `ink-houses-layer` và `manifest-lot-fences` khi lớp lô A24 bật, đồng thời lùi chân núi Tây ở `mountains.js` để cờ xanh ô 16 tách nền rõ hơn.
- **Tiếp theo:** chờ **Claude & Codex** duyệt và ghép vào U24. **Vướng:** không (quyết định bảo thủ khi chạy tự động: giữ nguyên 0–23 của `palette-vietnam-16.png`, đặt `flag_cloth` chỉ trên `lot-owned.glb` với UV trắng ô 30).

## 2026-12-14 · A23a (Style data + mẫu 1 cạnh 11 ô Phố Giấy — chờ người dùng & Claude duyệt)
- **Đã làm & file:** (1) Đề xuất 3 tham chiếu bằng lời bên dưới; (2) `assets/3d/palette-classic.json` + `assets/3d/style-classic.json` (cùng schema Việt Nam, `seatColors` y hệt, `maxChroma: 0.185` dịu hơn `0.20`, `maxLightness: 0.94`, `shadowTint: #6E7F94`); (3) mẫu 1 cạnh 11 ô `design/lab/board-classic-sample.html` (4 nhà mái ngói, sông + cầu nhỏ + thuyền đò, 6 đèn đường vàng, 2 nhân vật `chu-do` & `be-den-long`, tái dùng `ink.js`, `sky.js`, `glbLoader.js`, `scenicLayout.js` từ `src/render/three/*`); (4) `style_check.mjs` đạt 25/25 (`158` lần vẽ, `0` lỗi console, `chroma 0,182`, `lightness 0,932`, `0` vật nổi), ảnh `design/lab/check/a23a-1440.png` (`346,8 KB`) & `a23a-390.png` (`128,2 KB`).
- **Đề xuất Codex (`src/render/three/*` — đang gắn cứng Việt Nam, Agy không sửa):** truyền `palette` và `tiles` làm tham số cho `sky.js` (`buildInkSky(palette)`), `terrainInk.js`, `houses.js`, `trees.js`, `props.js`, `mountains.js`, `scenicLayout.js` (hiện đều import cứng `PALETTE_INK` và `EDGE_TILES` Dải đất).
- **Nhận xét nguyên văn từ vision subagent (không lọc):** *"Đạt ý ký hoạ giấy ngà, nét mực, tô 2 tông & bóng lạnh dịu, dễ đọc. Chưa đạt: Đèn vàng quá mờ, nền hơi xám lạnh, thiếu ấm chiều muộn; Đồi sau thô, mảng xám thiếu nét, 2 nét sườn đồi đứt cụt; Sông có vệt răng cưa, mép đáy gãy, nhà mái xanh sát cầu hơi lạc; Vòng chân 2 token (đỏ/xanh) chói, cột đèn lặp đều; Lỗi khung: 390 cắt cụt 2 đầu phố (ô 0, 10) và răng cưa nặng, 1440 cắt nhẹ đỉnh đồi."*
- **Tiếp theo:** chờ **người dùng** duyệt 3 tham chiếu + mẫu 1 cạnh trước khi làm bản 40 ô Phố Giấy. **Vướng:** không.
- **Đề xuất 3 tham chiếu (chỉ bằng lời, không dùng ảnh của người khác) cho người dùng duyệt:**
  1. **Sổ ký hoạ phố cổ ven sông (Urban Sketching mực xanh đen trên giấy ngà):** *Chủ thể:* dãy nhà mái ngói thấp, bờ kè đá, cầu nhỏ bắc qua sông, bến thuyền và đèn đường mới lên. *Ánh sáng:* nắng chiều muộn xiên thấp, tường vôi bắt sáng vàng ngà, bóng đổ dài nhuộm xanh lam-xám dịu. *Nét:* mực xanh đen (`#1B263B`) hơi run ở viền ngoài, mảnh hơn ở xa, chừa khoảng giấy thoáng. *Vì sao:* khớp trực tiếp câu kiểm tra "trang sổ ký hoạ phố phường bên sông", thoáng và dễ đọc.
  2. **Tranh minh hoạ kiến trúc ligne claire (nét sạch, tô phẳng) phố nhỏ lúc chạng vạng:** *Chủ thể:* đường lát đá ngà, phố nghề/bến sông, đèn đường vàng ấm làm điểm nhấn nhỏ, hàng cây tán thưa. *Ánh sáng:* tô phẳng 2 bậc sáng–bóng rõ ranh giới, sắc độ dịu hơn hẳn bản Dải đất. *Nét:* viền mực liên tục tách bạch đường – ô – lô nhà – sông để không rối khi thu nhỏ. *Vì sao:* giữ đúng kỹ thuật mục S (tô phẳng 2 tông + nét mực), tránh loang màu.
  3. **Sa bàn giấy bìa ngà thủ công dưới nắng xế chiều tà:** *Chủ thể:* nền giấy ngà ấm, nhà mái ngói gốm trầm, rào gỗ thấp, cầu nhỏ và bờ sông cắt gọn. *Ánh sáng:* nắng chiều ấm mật ong nhạt, bóng đổ gọn có sắc lạnh dịu tạo không khí hoài niệm. *Nét:* nhấn cạnh khối bằng nét mực mảnh theo cùng thước đo (1 ô = 1, người/nhà cấp 1 = 0,6). *Vì sao:* nối tinh thần "Phố Giấy" ấm áp, hoài niệm với bố cục rõ ràng để chơi cờ.

## 2026-12-14 · A28 (Ảnh bìa phát hành 0.11.0 — chờ Claude duyệt)
- **Đã làm & file:** tạo ảnh bìa 16:9 gốc theo style nét mực tô phẳng (`docs/ART_3D.md` mục S) bằng Nano Banana và nén Pillow vào `assets/release/cover-0.11.0.jpg` (`1344×756`, `< 400 KB`), kèm nguồn + prompt đầy đủ trong `assets/release/SOURCES.md` (không gắn vào game, giữ nguyên `image.png`).
- **Tiếp theo:** chờ **Claude** duyệt và merge A28. **Vướng:** không.

## 2026-12-09 · A22b (Sửa 4 điểm duyệt A22 trong vùng Agy + đề xuất Codex U18 — chờ Claude duyệt)
- **Đã làm:** (1) Bỏ hẳn `powerPoles` (`[]`) trong `assets/3d/board-vietnam.json` để dây điện Bắc/Đông không cắt qua sông hay chạy sát mép ô; (2) Kéo `seaEast.xMin` từ `7.05 → 7.32` (`shoreWidth: 0.24`, chỉnh neo bãi cát trong `design/lab/ink/boardVietnamManifest.js`) để dãy lô Đông `31–39` (`x ≤ 7.09`) tách sạch khỏi mép biển; (3) Chuyển thanh HUD ở `design/lab/board-vietnam.html` xuống đáy gọn (`.hud-bottom`) và chụp lại `design/lab/check/a22-{edge,whole}.png` (`1440×900`, `115,4 KB < 400 KB`) trọn bàn 40 ô không bị cắt 4 phía, không che nhãn ô `15/29/32`.
- **File & kiểm thử:** `assets/3d/board-vietnam.json`, `design/lab/ink/boardVietnamManifest.js`, `design/lab/board-vietnam.html`, `design/lab/check/a22-{edge,whole}.png`; `style_check.mjs` xanh (`pass:true`, `284` calls, `floatingObjects: 0`, `0` lỗi console, `hueShift 22,231°`, `chroma 0,182`, `lightness 0,938`); subagent soi ảnh xác nhận 0 lỗi cắt khung / 0 che HUD / sạch vùng Agy; `npm test` `142/142`, render `37/37` xanh.
- **Đề xuất Codex U18 (`src/render/three/*` — ngoài vùng Agy, chưa sửa):**
  - `src/render/three/props.js` (`addUtilityPoles`): bỏ dây vượt sông `pairs[1]` (`x=-1.95..1.85`, `poleZ=2.41`) hoặc bỏ hàng cột điện nội khu để dây không bay chéo qua sông/cầu/ô `13–14 → 37–38`.
  - `src/render/three/mountains.js` (`buildInkMountains`): kéo đỉnh núi Tây từ `x = -6.98` ra `x ≤ -7.75` và thu gọn vạt `midX`/`midZ` (`0.78 → 0.30..0.40`) để chân núi dừng tại `x ≤ -7.20`, `z ≤ -7.20`, không đè lô ngoài `12–19` và góc `19–20`.
  - `src/render/three/layout.js` + `lots.js` (`LOT_POSITIONS`): dời lô vào trong hoặc nới/bỏ pad cho ô phi-đất `5` và dời lô `6`, `22` (cùng các lô chạm mép đường/sông) khỏi lòng sông.
- **Tiếp theo:** chờ **Claude** duyệt và merge A22b. **Vướng:** không.

## 2026-12-09 · A22a + A22 (board-ink dùng chung `src/render/three/` + Sa bàn Dải đất 40 ô — chờ Claude duyệt)
- **Đã làm:** (A22a, `da6ee76`) chuyển `design/lab/board-ink.html` sang import `createBoard3D`/`inkTileColor` từ `src/render/board3d.js` & `src/render/three/ink.js`, xoá 5 bản sao thừa trong `design/lab/ink/` (`boardInk`, `dragonBridge`, `houses`, `sky`, `stackScenery`), thêm `requiredLayers`/`maxShadingSteps`/`maxFloatingObjects: 0`/`minLayerCounts` vào `assets/3d/style-vietnam.json`. (A22) sinh `assets/3d/palette-vietnam-16.png` (193 B) + 4 công trình góc GLB (`corner-{xuat-phat,don,dinh,tram-gac}.glb`, 209–448△ ≤ 1 500△), manifest `assets/3d/board-vietnam.json` (4 góc, 5 địa danh giữa bàn gồm Hồ Gươm + Tháp Rùa, Cầu Rồng, Chợ Bến Thành, Cầu Cần Thơ, Chùa Thiên Mụ kèm quận sáng đèn, Biển Đông gọn trong khung đế, sông thứ 2 + cầu nhỏ cạnh Tây, rào tre 22 lô đất và đồ ven đường) và trang preview `design/lab/board-vietnam.html` + `design/lab/ink/boardVietnamManifest.js` dùng `createBoard3D` (không sửa `src/render/**`).
- **File & kiểm thử:** `assets/3d/{style-vietnam.json,board-vietnam.json,palette-vietnam-16.png,SOURCES.md,models/corner-*.glb}`, `design/lab/{board-ink.html,board-vietnam.html,ink/boardVietnamManifest.js}`, `design/lab/check/a22-{whole,edge,390}.png` (`114,9` / `166,8` / `34,3 KB < 400 KB`). `style_check.mjs` xanh 3/3 (`board-vietnam`, `board-ink`, `board3d-demo`: `284` calls toàn bàn / `282` focus, `0` lỗi console, `0` vật nổi, đủ `minLayerCounts`, `hueShift 22,23°`, `chroma 0,182`, `lightness 0,938`); `npm test` `142/142`, render `37/37` xanh.
- **Tiếp theo & đề xuất U18:** chờ **Claude** duyệt A22a + A22; **Codex U18** nạp thẳng `assets/3d/board-vietnam.json` (có thể tái dùng cách gộp 4 góc GLB chung texture 16×16 và 4 địa danh S4 từ `boardVietnamManifest.js`, đồng thời lưu ý 2 điểm nhỏ trong `src/render/three/*` mà subagent soi ảnh thấy: ô lô 5–6 hơi đè miệng sông và rìa núi trái gần ô 13–14). **Vướng:** không.

## 2026-12-09 · A21e (4 màu ghế cố định `seatColors` cho vòng chân, bỏ `ringPattern` — chờ Claude duyệt)
- **Đã làm:** thêm `"seatColors": ["#C93A2B", "#22509E", "#EAB22C", "#44A182"]` vào `assets/3d/palette-vietnam.json` (cải thiện bản fallback bị sụp tritanopia `CIEDE2000 = 5,90` giữa `#467FA6`–`#3E7F64` lên `≥ 20,44` ở cả 3 kiểu mù màu Machado 2009: Thường `38,35` · Deuteranopia `20,44` · Protanopia `22,31` · Tritanopia `24,77`; OKLab `min_ab = 0,1537 ≥ 0,10`, `min_ΔE = 0,2299 ≥ 0,10`, `maxC = 0,1823 ≤ 0,20`, `maxL = 0,7944 ≤ 0,94`); cập nhật `assets/3d/style-vietnam.json` (`seatColors: "seatColors"`, `minSeatAbDist: 0.10`, bỏ `minAccentAbDist` và mọi `ringPattern`); sửa `design/lab/ink/characters.js` & `design/lab/characters-ink.html` vẽ vòng chân trơn theo màu ghế (gallery 12 nhân vật lặp ghế 0–3, thêm chế độ `?seat=` 4 nhân vật đứng cạnh nhau); cập nhật `design/lab/ink/accentDistance.mjs` kiểm cứng 4 màu ghế và chỉ cảnh báo mềm 12 màu nhấn quần áo.
- **File & kiểm thử:** `assets/3d/{palette-vietnam,style-vietnam}.json`, `design/lab/ink/{characters.js,accentDistance.mjs}`, `design/lab/characters-ink.html`, `design/lab/check/a21e-seats.png` (`1080×810`, `72,5 KB < 400 KB`); `accentDistance.mjs` PASS; `style_check.mjs` (server tạm, xác nhận K8) xanh 3/3 (`?seat=` 47 calls, `board-ink` 256 calls, 0 lỗi); subagent soi ảnh PASS; `npm test` xanh `142/142`.
- **Tiếp theo:** chờ **Claude** duyệt và merge A21e (kèm lưu ý nếu muốn đồng bộ fallback màu ghế `#C93A2B #22509E #EAB22C #44A182` vào `src/`). **Vướng:** không.

## 2026-12-09 · A21d (Hoa văn vòng chân cho cặp màu nhấn OKLab a,b < 0,10 + kiểm mái chèo Ông Lái Đò — chờ Claude duyệt)
- **Đã làm:** thêm `minAccentAbDist: 0.10` vào `assets/3d/style-vietnam.json`; đổi 12 màu `inkStyle.characterAccents` trong `assets/3d/palette-vietnam.json` sang `{ hex, ringPattern }` (`plain`/`stripes`/`dots`/`ticks`, đặt `plain` cho 3 màu trầm nhất và `ticks` vươn ra mặt đá sáng cho màu trầm còn lại để tránh tối-trên-tối); cập nhật `design/lab/ink/accentDistance.mjs` kiểm cả `minAccentDeltaE` lẫn `minAccentAbDist`; vẽ hoa văn nét mực `#1B263B` tô phẳng 2 tông trong `design/lab/ink/characters.js` (gộp 1 geometry/vòng, giữ `characters-ink` 145 ≤ 150 lần vẽ) và thêm chế độ `?view=rings` trong `design/lab/characters-ink.html`; kiểm tra xương & ảnh `Jump` của `chu-do-rigged.glb` (mái chèo gắn 100% `lowerarm_r`, nằm chặt trong tay phải, không lơ lửng).
- **File & kiểm thử:** `assets/3d/{palette-vietnam,style-vietnam}.json`, `design/lab/ink/{accentDistance.mjs,characters.js}`, `design/lab/characters-ink.html`, `design/lab/check/a21d-{board-scale,rings}.png` (`75,4` / `55,5 KB < 400 KB`); `accentDistance.mjs` PASS (9 cặp ab < 0,10, 0 trùng hoa văn, ΔE ≥ 0,1200); `style_check.mjs` xanh 2/2 (`characters-ink` 145 calls, `board-ink` 262 calls, 0 lỗi); subagent soi ảnh đạt; `npm test` xanh `142/142`.
- **Tiếp theo:** chờ **Claude** duyệt A21d. **Vướng:** không.

## 2026-12-08 · A21c (Đạt OKLab ΔE ≥ 0,10 mọi cặp màu nhấn, nới cột Nhảy, căn lại mái chèo Ông Lái Đò — chờ Claude duyệt)
- **Đã làm:** chọn lại 12 màu nhấn so le bậc sáng đạt `minAccentDeltaE = 0,1200 ≥ 0,10` (mọi 66 cặp, `maxC = 0,1823 ≤ 0,20`, `maxL = 0,8343 ≤ 0,94`); thêm `minAccentDeltaE: 0.10` vào `assets/3d/style-vietnam.json` và script kiểm `design/lab/ink/accentDistance.mjs`; tô lại 12 GLB + vòng chân; căn giữa mái chèo `chu-do-rigged.glb` vào đúng lòng bàn tay phải (`-0,032, 0, +0,012`); tăng `pCellZ` (`2,55 → 3,45`) và góc camera chế độ `?view=poses` ở `characters-ink.html`.
- **File & kiểm thử:** `assets/3d/{style-vietnam,palette-vietnam}.json`, 11 GLB `assets/avatars/lab/*-rigged.glb`, `design/lab/ink/{characters.js,accentDistance.mjs}`, `design/lab/characters-ink.html`, `design/lab/check/a21c-{board-scale,poses}.png` (`89,2` / `84,8 KB < 400 KB`); `accentDistance.mjs` PASS; `style_check.mjs` xanh 2/2 (`characters-ink`: 127 calls, `board-ink`: 256 calls, chroma `0,182`, L `0,938`, 0 lỗi); subagent soi ảnh đạt; `npm test` xanh `136/136`.
- **Tiếp theo:** chờ **Claude** duyệt A21c (và Codex ghép `minAccentDeltaE` vào `style_check`). **Vướng:** không.

## 2026-12-08 · A21b (Sửa 5 điểm duyệt A21 — chờ Claude duyệt)
- **Đã làm:** tách rõ 12 màu nhấn OKLCH cách sắc độ `≥ 26,5°` (max `C=0,182 ≤ 0,20`, `L=0,748 ≤ 0,94`): `hai-dang` `#8C284B` (3,4°), `non-la` `#C93A2B` (29,8°), `tho-gom` `#C87228` (56,5°), `xich-lo` `#CFA026` (85,6°), `be-den-long` `#AAB836` (115,5°), `tha-dieu` `#4E9C4A` (142,8°), `co-vuon` `#1F7A66` (174,4°), `ong-do` `#257F91` (214,1°), `ngu-dan` `#3885C4` (246,6°), `chu-do` `#4B549C` (275,7°), `co-hoa` `#7F52A8` (306,4°), `ao-dai` `#AD479B` (335,0°); tách biệt hẳn `Happy_Wave` (đứng tại chỗ, lắc người, giơ 2 tay chữ V) vs `Jump` (bật cao có squash/stretch, co gối, vung tay); gắn quang gánh `non-la` vào `lowerarm_l/r` và mái chèo `chu-do` vào `lowerarm_r`; thu gọn & nâng mũ hộp `hai-dang` lộ rõ mặt; tăng khe hàng và thêm chế độ `?view=poses` ở `characters-ink.html`.
- **File & kiểm thử:** 12 GLB `assets/avatars/lab/*-rigged.glb`, `assets/3d/palette-vietnam.json`, `design/lab/ink/characters.js`, `design/lab/characters-ink.html`, `design/lab/check/a21b-{board-scale,closeup,poses}.png` (`86,7–118,6 KB < 400 KB`); `style_check.mjs` xanh 2/2 (`characters-ink`: 127 calls, `board-ink`: 256 calls, chroma `0,182`, lightness `0,938`, 0 lỗi); subagent soi ảnh đạt 5/5; `npm test` xanh `136/136`.
- **Tiếp theo:** chờ **Claude** duyệt A21b. **Vướng:** không.

## 2026-12-08 · A21 (12 nhân vật nét mực Đợt 1 — chờ Claude duyệt)
- **Đã làm:** tô lại đủ 12 GLB có xương (`assets/avatars/lab/*-rigged.glb`) sang bảng màu dịu Việt Nam (`assets/3d/palette-vietnam.json` mục `inkStyle.characterAccents`, lưu linear RGB chuẩn glTF 2.0), mỗi nhân vật đúng **1 màu nhấn riêng biệt**; vẽ thêm mặt nét mực `#1B263B` (mắt đậm, mày mảnh, miệng cười cong) đọc rõ ở cỡ bàn cờ; chỉnh góc nón/mũ/khăn/râu (`non-la`, `chu-do`, `co-vuon`, `xich-lo`, `ngu-dan`, `ong-do`) và gắn cố định diều `tha-dieu` vào vai; giữ đủ 4 hoạt ảnh `Idle`/`Jump`/`Happy_Wave`/`Sad` và vòng màu người chơi dưới chân (`design/lab/ink/characters.js`).
- **File:** `assets/avatars/lab/*-rigged.glb` (12 file), `assets/3d/palette-vietnam.json`, `assets/avatars/SOURCES.md`, `design/lab/ink/characters.js`, `design/lab/characters-ink.html`, `design/lab/check/a21-{closeup,board-scale,happy,sad,jump}.png` (`95,5–130,6 KB < 400 KB`).
- **Số đo & kiểm thử:** dung lượng 12 GLB `664,0 KB → 701,9 KB` (`+37,9 KB`); tam giác lớn nhất `1 748△` (`co-hoa`, gồm vòng chân `2 004△ ≤ 3 000`); `style_check.mjs` xanh 2/2 (`characters-ink.html`: `127` lần vẽ, `board-ink.html`: `241` lần vẽ; `chroma 0,182 ≤ 0,20`, `lightness 0,938 ≤ 0,94`, `hueShift 17,679° ≤ 25°`, `0` lỗi console); subagent soi ảnh đạt; `npm test` xanh `136/136`.
- **Tiếp theo:** chờ **Claude** duyệt A21 (rồi sang A22/A26 khi được giao). **Vướng:** không.

## 2026-12-08 · S5c (Hạ chói Cầu Rồng vàng + đổi `testSentence` sang "tô phẳng" — chờ Claude duyệt)
- **Đã làm & file:** hạ sáng/độ đậm vàng Cầu Rồng trong `design/lab/ink/dragonBridge.js` (`#EAB22C/#F5CA52` → `#C99A3E/#D8B058`, OKLCH `L≈0.71/0.77`, `C≈0.12`, lệch sắc `≤ 4°`, `threshold: 0.16`, đèn lồng `#D8C37A`); đổi `testSentence` sang "tranh tô phẳng vẽ nét mực tay" trong `assets/3d/style-vietnam.json` và `docs/ART_3D.md` mục S; chụp `design/lab/check/s5c-1440.png` (`139,6 KB < 400 KB`).
- **Số đo & tiếp theo:** `style_check.mjs` xanh 2/2 (`board-ink`: 256 calls, hueShift `17.679°`, chroma `0.182`, lightness `0.93`, 0 lỗi; `stack-gallery-ink`: 159 calls, hueShift `24.923°`, chroma `0.182`, lightness `0.938`, 0 lỗi); `npm test` 136/136 xanh. Chờ **Claude** duyệt; **vướng:** không.

## 2026-12-08 · S5b (Ngưỡng OKLCH trong `style-vietnam.json`, hạ sáng Cầu Hàm Rồng, lan can không lặp đều — chờ Claude duyệt)
- **Đã làm:** cập nhật `assets/3d/style-vietnam.json` (`paletteFile: "palette-vietnam.json"`, bỏ `maxSaturation`, đặt `maxChroma: 0.2`, `maxLightness: 0.94`, `accentIds` 3 quân người chơi, ghi giải thích từng ngưỡng trong `notes` và `docs/ART_3D.md` mục S kèm dòng `"lan can không lặp đều như máy"`); sửa `boardInk.js` bỏ màu nhân `#FFFFFF` mặc định trên ô có texture; hạ sáng Cầu Hàm Rồng (`L` từ `0.813 → 0.727`, thép sáng trung tính không ám xanh, lệch sắc `≤ 12.3°`); làm lan can Cầu Hàm Rồng, Cầu Rồng và cầu đường nhỏ gom cụm lệch nhịp.
- **File:** `assets/3d/style-vietnam.json`, `docs/ART_3D.md`, `design/lab/ink/{boardInk,stackMesh,dragonBridge,terrainInk}.js`, `design/lab/check/{s5b-compare,s5b-1440}.png`.
- **Số đo:** `style_check.mjs` xanh 2/2 (`board-ink`: `pass:true`, 256 calls, chroma `0.182`, lightness `0.93`, hueShift `17.679°`, 0 lỗi; `stack-gallery-ink`: `pass:true`, 159 calls, chroma `0.182`, lightness `0.938`, hueShift `24.923°`, 0 lỗi); `s5b-compare.png` 300,8 KB, `s5b-1440.png` 159,2 KB; `npm test` xanh 136/136.
- **Tiếp theo:** chờ **Claude** duyệt S5b (lưu ý: `th-cau-ham-rong` S5 đo `0.813` thấp hơn tường kem `#EFE7D8` `0.930` / đá `#EFEAE0` `0.938` nên trần toàn cục đặt `0.94` và hạ riêng Cầu Hàm Rồng xuống `≤ 0.727`). **Vướng:** không.

## 2026-12-08 · S5 (Vòng thử công thức thiết kế + sửa 3 lỗi S4 — chờ Claude duyệt)
- **Đã làm:** tạo `assets/3d/style-vietnam.json` (đủ khóa đo được + 4 câu `feelChecklist`) và chuyển thông số đo ra khỏi `docs/ART_3D.md` mục S; gắn `window.__styleReport()` đúng hợp đồng vào `board-ink.html` và `stack-gallery-ink.html`; sửa 3 lỗi S4 (Thành Nhà Hồ giữ đá xám-vàng đất lệch sắc ≤ 17,7°; Cầu Hàm Rồng sáng hơn trong bảng màu với 2 nhịp vòm parabol mượt 900△; bỏ lát đế nước vuông dưới Hòn Trống Mái – Sầm Sơn).
- **File:** `assets/3d/style-vietnam.json`, `assets/3d/palette-vietnam.json`, `docs/ART_3D.md`, `design/lab/ink/{stackMesh,stackScenery,boardInk,inkShader,dragonBridge,characters}.js`, `design/lab/{board-ink,stack-gallery-ink}.html`, `design/lab/check/{s5-compare,s5-1440-canh}.png`.
- **Số đo:** `board-ink.html` 262 lần vẽ (≤300), `maxSat` 0,891 (≤0,9), `maxHueShift` 17,7° (≤25°), 0 lỗi console; `stack-gallery-ink.html` 159 lần vẽ, 38/38 mẫu `maxHueShift` 24,9°, 0 vi phạm; `npm test` xanh 136/136.
- **Tiếp theo:** chờ **Claude** duyệt S5 và **Codex** dựng `tools/art/style_check.mjs` (U21). **Vướng:** không.

## 2026-12-08 · S4 (Bỏ sọc cắt lớp bằng gộp lát IoU + chỉ dùng low-poly cho nhà & Cầu Rồng — 0.11 Đợt 0, chờ duyệt)
- Đã `git fetch && git rebase origin/dev`, không sửa `src/`, không thêm npm/CDN, giữ nguyên `image.png` (không commit). Commit theo 4 mốc nhỏ (`7426564`, `00d3058`, `3c950f0`, mốc 4 ảnh kiểm & số đo):
  - **Mốc 1 · `design/lab/ink/stackMesh.js`:** nâng cấp bộ dựng giấy cắt lớp để gộp các lát liền nhau có đường viền gần giống nhau theo chỉ số **IoU mặt nạ** (`iouThreshold = 0.85`, chỉnh được) thành khối đùn cao liền duy nhất; mặt bên tô **một màu duy nhất** (màu chiếm nhiều pixel nhất trong bảng màu dịu của nhóm lát), nắp trên tô theo màu lát trên cùng (`lEnd`); làm trơn pháp tuyến mặt bên ở góc cong nhẹ (`dot > 0.72`) và giữ pháp tuyến cứng ở góc vuông thật để Sobel pháp tuyến không vẽ vạch thừa giữa các lát; tự khống chế ngân sách **`≤ 1 500` tam giác/mẫu** (hỗ trợ `computeBefore` đo số tam giác trước/sau gộp và `legacyS3` để chụp so sánh).
  - **Mốc 2 · `design/lab/stack-gallery-ink.html`:** cập nhật thư viện 38 mẫu hiển thị rõ **số tam giác trước→sau gộp** trên từng nhãn và thanh tổng hợp; đạt **38/38 mẫu `≤ 1 500` tam giác** (không mẫu nào vượt ngưỡng).
  - **Mốc 3 · `design/lab/ink/houses.js`, `stackScenery.js`, `boardInk.js`, `board-ink.html`:** nhà trên lô (`house-1..4`, `hotel`) và Cầu Rồng chỉ dùng bản **low-poly**; bỏ bản cắt lớp của nhà và Cầu Rồng khỏi sa bàn; bỏ công tắc **"Cảnh: Sprite cũ / Low-poly"** và `?scenery=compare`, giữ 1 cảnh thống nhất (5 địa danh cắt lớp đã gộp + nhà & Cầu Rồng low-poly).
  - **Mốc 4 · Số đo & 4 ảnh kiểm trong `design/lab/check/`:**
    - **Gallery (`stack-gallery-ink.html`, `s4-gallery.png`):** **38/38 mẫu**, mẫu nhiều tam giác nhất **`1 412` tam giác** (`dn-cau-rong-pixel`, giảm từ max S3 `1 508`; `ct-cau-can-tho` `1 364` ≤ `1 500`), tổng tam giác 38 mẫu giảm **`22 868 → 18 708`** (`-18,2%`), `0` lỗi console.
    - **5 địa danh trên bàn (`≤ 1 500` tam giác, cao `0,73–1,07` ô):**
      - Ô 1 · `hy-lang-nom`: `944 → 1 068△` (`0,73` ô)
      - Ô 3 · `hy-pho-hien-chua-chuong`: `460 → 452△` (`1,07` ô)
      - Ô 6 · `th-cau-ham-rong`: `1 120 → 1 288△` (`0,92` ô)
      - Ô 8 · `th-sam-son-hon-trong-mai`: `668 → 424△` (`0,96` ô)
      - Ô 9 · `th-thanh-nha-ho`: **`924 → 180△`** (`13 → 4` khối liền, `0,92` ô)
    - **Sa bàn (`board-ink.html`, `s4-1440-canh.png`, `s4-390-canh.png`, `s4-compare.png`):** **`262` lần vẽ/khung** (`≤ 300`, `111 634` tam giác), `pick(tile3) === 3`, `0` lỗi console.
- **Kiểm thử:** `npm test` xanh **130/130**.
- Việc tiếp theo: chờ **người dùng & Claude** duyệt S4. Đang vướng: không.

| Thư viện 38 mẫu đã gộp lát (`s4-gallery.png`) | So sánh cận cảnh S3 (trái) vs S4 (phải) (`s4-compare.png`) |
|---|---|
| ![S4 gallery 38 mẫu](../../design/lab/check/s4-gallery.png) | ![S4 compare S3 vs S4](../../design/lab/check/s4-compare.png) |

## 2026-12-07 · S3 (Tận dụng 38 mô hình sprite stack cũ dạng giấy cắt lớp + nét mực — Đợt 12, chờ duyệt)
- Không sửa `src/`, không thêm npm/CDN, giữ nguyên `image.png`. Commit đủ 4 mốc (`eb259c0`, `9bac8d7`, `66edf78`, mốc 4 ảnh kiểm & tinh chỉnh):
  - **Mốc 1 · `design/lab/ink/stackMesh.js`:** đọc dải lát `assets/stacks/out/<id>.png` (`w`, `h`, `count`, `spacing`), nhóm 1–3 lát thành tấm giấy đùn dày; trích đường bao điểm ảnh bằng Marching Squares + làm trơn Laplacian nhẹ + giản lược Ramer-Douglas-Peucker (không ra khối lập phương); ánh xạ màu gần nhất (khoảng cách redmean) về bảng màu dịu `assets/3d/palette-vietnam.json`; tô bằng shader tô phẳng `createCelMaterial` + nét mực `inkPass.js` chung; gộp mỗi mẫu thành đúng **1 Mesh / 1 lần vẽ** có cache và tự động khống chế `≤ 4 000` tam giác.
  - **Mốc 2 · `design/lab/stack-gallery-ink.html`:** xếp lưới 8×5 đủ **38/38 mẫu** trong `assets/stacks/manifest.json` trên bệ giấy (`InstancedMesh`), kèm nút xoay, công tắc nét mực/nhãn và số tam giác từng mẫu.
  - **Mốc 3 · `design/lab/ink/stackScenery.js`, `houses.js`, `boardInk.js`, `board-ink.html`:**
    - Đặt đủ **5 địa danh** các ô `tile 1, 3, 6, 8, 9` phía trong bàn gần ô của nó, hợp địa hình, cao `0,73–1,26` ô (`≤ 2,5` ô), không đè đường hay lô: Làng Nôm (ô 1, đồng bằng đông), Phố Hiến – Chùa Chuông (ô 3, bãi cỏ đông), Cầu Hàm Rồng (ô 6, bắc ngang sông), Sầm Sơn – Hòn Trống Mái (ô 8, mép nước bờ tây), Thành Nhà Hồ (ô 9, trên sườn đồi tây-bắc).
    - Đặt **Cầu Rồng cắt lớp** (`dn-cau-rong-pixel`, cao `1,26` ô, `1 260` tam giác) bắc ngang sông ngay cạnh Cầu Rồng low-poly S1 để người dùng chọn.
    - Hỗ trợ nhà giấy cắt lớp **`house-1..4` và `hotel`** trên 5 lô `[1, 3, 6, 8, 9]`, có công tắc **"Cảnh: Sprite cũ / Low-poly"** (và `?scenery=compare` đặt từng cặp nhà cắt lớp cạnh nhà low-poly ngay trên lô).
  - **Mốc 4 · Số đo & 4 ảnh kiểm trong `design/lab/check/`:**
    - **Gallery (`stack-gallery-ink.html`, `s3-gallery.png`):** **38/38 mẫu**, mẫu nhiều tam giác nhất **`1 508` tam giác** (`dn-cau-rong-paper`, `≤ 4 000`), tổng `22 868` tam giác, **`159` lần vẽ**, `0` lỗi console.
    - **Sa bàn (`board-ink.html`, `s3-1440-canh.png`, `s3-390-canh.png`, `s3-compare.png`):** chế độ sprite cũ **`262` lần vẽ/khung** (`< 300`, `118 582` tam giác), chế độ low-poly **`247` lần vẽ/khung** (`101 398` tam giác), `0` lỗi console.
- **Kiểm thử:** `npm test` xanh **130/130**.
- Việc tiếp theo: chờ **Claude & người dùng** xem 4 ảnh kiểm và duyệt S3. Đang vướng: không.

| Thư viện 38 mẫu giấy cắt lớp (`s3-gallery.png`) | So sánh Low-poly (S2) vs Giấy cắt lớp (S3) (`s3-compare.png`) |
|---|---|
| ![S3 gallery 38 mẫu](../../design/lab/check/s3-gallery.png) | ![S3 compare](../../design/lab/check/s3-compare.png) |

## 2026-12-07 · S2 (Hoàn thiện style nét mực vẽ tay trên `board-ink.html` — 0.11 Đợt 0 vòng 2, chờ duyệt)
- Đã `git fetch && git rebase origin/dev` (`c6b032a`, giữ nguyên `image.png`), sửa thẳng các file S1 trong `design/lab/board-ink.html`, `design/lab/ink/*.js`, `assets/3d/palette-vietnam.json` (không sửa `src/`, không thêm npm, không CDN).
- **6 commit theo từng mục + tinh chỉnh sau khi tự soi ảnh kiểm:**
  - **Mục 1 (`9b9a0b7` + chỉnh chính xác lưới nón lá theo tọa độ đỉnh `non-la-rigged.glb`):** thu nhỏ nón lá Cô Hai còn `0,46×` (`r = 0,29`, rộng `≤ 1,3×` vai) và ngả ra sau gáy `~25°` để góc camera `44°` nhìn rõ mặt, mắt, má hồng; chuẩn hóa chiều cao `~0,60` ô (hơi cao hơn mái hiên nhà cấp 1); vòng màu người chơi mỏng sát mặt ô (`0,014`); thêm 2 nhân vật từ `assets/avatars/lab/*-rigged.glb` (**Bác Ba** `xich-lo-rigged.glb` và **Minh Thư** `ao-dai-rigged.glb`), tự xếp lệch nếu đứng chung ô.
  - **Mục 2 (`939c37e`):** hậu kỳ nét mực vẽ tay (`inkPass.js`): viền ngoài `~2 px` (depth Sobel theo CSS px), nếp bên trong `~1 px` (normal Sobel mảnh hơn), vật ở xa nét mảnh dần (`distFactor` `0,52..1,12`), nhiễu run tĩnh theo tọa độ màn hình biên độ `~1 px` (tuyệt đối không nhấp nháy); thêm 2 thanh trượt **Dày** (`0.8–3.2`) và **Run** (`0–2.0`) trong `board-ink.html` (kèm tham số URL `thick`, `wobble`).
  - **Mục 3 (`cff37fc`):** trời 3 dải màu phẳng cắt bậc cứng (`sky.js`), mây mảng màu phẳng 2 tông (mảng sáng + bóng lạnh) vẽ bằng vệt cọ ngang có mép răng cưa cắt ngưỡng cứng (bỏ hẳn mây tròn phồng).
  - **Mục 4 (`b51e619`):** bảng màu dịu gouache/màu nước trong `assets/3d/palette-vietnam.json` và `inkShader.js`: trời ngọc lam nhạt (`#8AC4C8`/`#B3DADC`/`#DCEBE7`), cỏ xanh xám (`#96AC8E`/`#7E977D`), đất son (`#966852`), đường be xám (`#D4C9B8`), ngói đỏ gạch trầm (`#AE5242`); giữ điểm nhấn đậm cho vàng rồng (`#EAB22C`) và màu người chơi (`#C93A2B`, `#D99B1E`, `#B84274`).
  - **Mục 5 (`72d95b3`):** sông bỏ hoàn toàn các ô trắng vuông (`terrainInk.js`), thay bằng gợn nét cong ngắn vẽ mực và vệt sáng dài mảnh trôi chậm dọc dòng chảy; thêm dải bờ bùn (`#8E7962`) và chuỗi đá cuội viền 2 bên bờ sông (`InstancedMesh`, `+1` lần vẽ).
  - **Mục 6 (`4e17bfc`):** thêm `design/lab/ink/props.js` gồm 4 cột điện có dây võng, 2 quán nước vỉa hè (ô dù, bàn trà, ghế nhựa con), 2 xe máy đỗ sát lề (gộp lưới bằng `mergeGroupToCelMesh`) và bụi cỏ vẽ chùm 3 lá ở mép các lô đất (`InstancedMesh`).
- **Số đo hiệu năng (Edge headless + SwiftShader phần mềm, `0` lỗi console, `pick(tile3) === 3` trên mọi ảnh):**
  - `1440×900` (`thuong`, `nha`, `nhanvat`): **2–3 FPS** *(SwiftShader)* · **172–238 lần vẽ/khung** (`< 300`, `95 442–99 718` tam giác).
  - `390×844` (`thuong`, `nha`, `nhanvat`): **5–6 FPS** *(SwiftShader)* · **148–234 lần vẽ/khung** (`< 300`, `94 846–99 546` tam giác).
- **8 ảnh kiểm trong `design/lab/check/`:** `s2-1440-thuong.png`, `s2-1440-nha.png`, `s2-1440-nhanvat.png`, `s2-390-thuong.png`, `s2-390-nha.png`, `s2-390-nhanvat.png`, `s2-compare.png` (S1 cạnh S2) và `s2-palette.png` (dải màu mẫu từ `palette-vietnam.json`).
- **Kiểm thử:** `npm test` xanh **130/130** (`0` fail).
- Việc tiếp theo: chờ **Claude & người dùng** xem ảnh so S1/S2 và duyệt S2 trước khi chuyển sang Đợt 1 (`A21`/`A22`). Đang vướng: không.

| So sánh S1 (trái) vs S2 (phải) | Bảng màu dịu S2 (`palette-vietnam.json`) |
|---|---|
| ![S2 so sánh S1 và S2](../../design/lab/check/s2-compare.png) | ![S2 bảng màu dịu](../../design/lab/check/s2-palette.png) |

## 2026-12-07 · S1 (Bản thử style nét mực + tô phẳng 2 bậc — 0.11 Đợt 0, chờ người dùng duyệt Cổng 0)
- Đã `git fetch && git rebase origin/dev` (giữ nguyên `image.png` chưa commit), đọc kỹ `docs/NEXT_RELEASE.md` (mục 4, 5·S1) và `docs/ART_3D.md` (mục S). Giữ nguyên lab A20 để so; không sửa `src/`, không npm, không CDN lúc chạy.
- **5 commit theo từng mốc:**
  - **Mốc 1 (`6084b72`):** cập nhật `assets/3d/palette-vietnam.json` (bổ sung mục `inkStyle`: sáng `#FFF8E8`, bóng lạnh `#637E9C`, nét mực `#1B263B`, trời ngọc lam nhạt, xanh xô thơm, ngói đỏ gạch), dựng shader tô phẳng 2 bậc bóng nhuộm màu lạnh (`design/lab/ink/inkShader.js`), hậu kỳ nét mực Sobel độ sâu + pháp tuyến ở độ phân giải thật có nhiễu run tay (`inkPass.js`), địa hình/đường/11 ô vẽ mực/sông/khung lô rào tre (`terrainInk.js`), khung hợp đồng `createBoard3D` đủ `focus`/`setQuality`/`fx` (`boardInk.js`) và trang lab `design/lab/board-ink.html`.
  - **Mốc 2 (`3bc2796`):** trời mảng màu 3 bậc với mây mép cọ răng cưa + bóng mây lạnh (`sky.js`), cây chùm 3 tán low-poly có vân lá vẽ tay procedural + đá & bụi cỏ `InstancedMesh` (`trees.js`).
  - **Mốc 3 (`a7bf575`):** bộ nạp GLB 2.0 cục bộ không phụ thuộc CDN (`glbLoader.js`) và nhân vật 3D Cô Hai (`characters.js` từ `assets/avatars/lab/non-la-rigged.glb`, 16 khớp xương, cao ~0,68 ô, vòng màu người chơi dưới chân, hoạt ảnh `Idle` & `Jump` + squash & stretch khi nhảy).
  - **Mốc 4 (`8947153`):** 3 mẫu nhà low-poly Việt Nam (`houses.js`: cấp 1 mái ngói đỏ, cấp 3 cụm nhà ống 2 tầng ban công, phố 3 tầng mái giật cấp + đèn lồng; kèm công trình ô đặc biệt & cờ chủ) và Cầu Rồng Đà Nẵng low-poly (`dragonBridge.js`: thân rồng vàng uốn sóng, vây sống lưng, dây treo, đầu rồng hướng Đông, đèn/cờ đổi màu theo chủ ô), cập nhật `assets/3d/SOURCES.md`.
  - **Mốc 5 (tối ưu lần vẽ, sửa macro cel shader, ảnh kiểm & số đo):** bổ sung `#define RE_Direct`/`RE_IndirectDiffuse` cho `onBeforeCompile` của `MeshToonMaterial` trên three.js 0.187, gộp lưới tĩnh nhà & Cầu Rồng (`mergeGroupToCelMesh`) giảm số lần vẽ từ `361–486` xuống **`168–210` lần vẽ/khung** (`< 300`), chuyển `PCFShadowMap` xóa sạch cảnh báo console.
- **Số đo hiệu năng (đo bằng Edge headless + phần mềm WebGL SwiftShader `--use-angle=swiftshader --enable-unsafe-swiftshader`):**
  - `1440×900` (`s1-1440-thuong`, `nha`, `nhanvat`): **2–3 FPS** *(SwiftShader phần mềm)* · **178–210 lần vẽ/khung** (`77 030–78 898` tam giác, `pick(tile3) === 3`, 0 lỗi console).
  - `390×844` (`s1-390-thuong`, `nha`, `nhanvat`): **5–6 FPS** *(SwiftShader phần mềm)* · **168–206 lần vẽ/khung** (`76 842–78 726` tam giác).
  - **Dung lượng tải đầu (không tính three.js):** **~209,9 KB** (HTML/JS + `palette-vietnam.json` + `non-la-rigged.glb` 61,4 KB). *Lưu ý:* số FPS trên do SwiftShader dựng CPU phần mềm; đề nghị người dùng mở trực tiếp `design/lab/board-ink.html` trên máy thật để xem độ mượt GPU thực tế và duyệt Cổng 0 (style, bảng màu, độ dày/độ run nét mực).
- **7 ảnh kiểm trong `design/lab/check/`:** `s1-1440-thuong.png`, `s1-1440-nha.png`, `s1-1440-nhanvat.png`, `s1-390-thuong.png`, `s1-390-nha.png`, `s1-390-nhanvat.png`, và `s1-compare.png` (ba cột: bàn cũ 0.10 / A20 pixel / S1 nét mực).
- **Kiểm thử:** `npm test` xanh **130/130** (`0` fail).
- Việc tiếp theo: chờ **người dùng** duyệt **Cổng 0** (`S1`) trước khi sang Đợt 1 (`A21` 12 nhân vật nét mực, `A22` sa bàn 40 ô). Đang vướng: không.

| So sánh 3 cột: Bàn cũ / A20 pixel / S1 nét mực | Cận cảnh nhân vật 3D Cô Hai (1440px) |
|---|---|
| ![S1 so sánh 3 cột](../../design/lab/check/s1-compare.png) | ![S1 cận cảnh nhân vật](../../design/lab/check/s1-1440-nhanvat.png) |

## 2026-12-07 · A20 (Bản thử sa bàn three.js có lọc pixel — Đợt 11, chờ người dùng duyệt hướng B)
- Đã `git fetch && git rebase origin/dev` (giữ nguyên `image.png` chưa commit), đọc kỹ `docs/ART_3D.md` và dựng hoàn chỉnh bản thử sa bàn 3D theo đúng 5 mốc (không sửa `src/**`, không npm, không CDN lúc chạy):
  - **Mốc 1 (`5dd8108`):** chép cục bộ `three@0.187.0` (`design/lab/vendor/three/three.module.js`, `three.core.js`, `LICENSE` MIT, `VERSION.txt`), dựng địa hình heightmap liền khối (`terrain.js`), đường liền mạch và 11 ô phiến đá thấp (`tiles.js`, chỉ có màu quận + số ô + biểu tượng nhỏ, không chữ trên 3D), theo đúng hợp đồng `createBoard3D(canvas, { map })` (`update`, `tileScreen`, `pick`, `moveToken`, `dispose`).
  - **Mốc 2 (`658cc7e`):** tách lớp lô đất mép ngoài đường (`lots.js`) và bộ dựng voxel có loại mặt ẩn (`voxel.js`) từ `assets/stacks/out/house-1..4.png` & `hotel.png` (cấp 1–4 thêm nhà trong lô, cấp phố là 1 khối lớn, không vượt biên lô; kèm `assets/3d/palette-vietnam.json`, `models.json`, `SOURCES.md`).
  - **Mốc 3 (`0f8fab1`):** dòng sông uốn lượn có sóng bọt + 2 thuyền gỗ (`river.js`), cầu nhỏ trên đường giữa ô 5–6, Cầu Rồng voxel dựng trực tiếp từ 25 lát ngang `assets/stacks/out/dn-cau-rong-pixel.png` bắc ngang sông phía trong bàn (đầu rồng hướng Đông, cờ/đèn đổi màu theo chủ ô), và cảnh quan cây/đá `InstancedMesh` (`scenery.js`).
  - **Mốc 4 (`2e0d131`):** bộ lọc pixel kiểu t3ssel8r (`pixelPass.js`, render target ÷3 trên máy tính / ÷2 trên điện thoại, phóng to `NearestFilter`, toon 3 bậc bảng màu A1, viền mực 1px `#1B263B` từ depth + normal), công tắc lọc pixel & bóng đổ PCF 1024, camera trực giao cố định ~46° xoay 4 hướng + zoom, 3 quân cờ pixel (Cô Hai, Bác Ba, Minh Thư) nhảy từng ô có squash & stretch (`tokens.js`), nhãn HTML tên/giá qua `tileScreen(i)`.
  - **Mốc 5 (tối ưu draw calls, ảnh kiểm & số đo):** gộp đế ô, nền lô, bó vỉa, cọc rào bằng `InstancedMesh` và tắt vẽ lại shadow map ở lượt normal pass, giảm từ `653` xuống **`252–289` lần vẽ/khung** (`< 300`).
- **Số đo hiệu năng (đo bằng Edge headless + phần mềm WebGL SwiftShader `--use-angle=swiftshader --enable-unsafe-swiftshader`):**
  - `1440×900` bật lọc pixel (`480×300`, ÷3): **4–6 FPS** *(SwiftShader phần mềm)* · **268–289 lần vẽ/khung** (`pick(tile3) === 3`).
  - `1440×900` tắt lọc pixel (`1440×900`): **2–3 FPS** *(SwiftShader phần mềm)* · **181 lần vẽ/khung**.
  - `390×844` bật lọc pixel (`195×422`, ÷2): **8–9 FPS** *(SwiftShader phần mềm)* · **252–277 lần vẽ/khung**.
  - **Dung lượng tải đầu (không tính three.js):** **~143,7 KB** (`< 1,5 MB`: HTML/JS ~107 KB + `assets/3d/*.json` 2,4 KB + 6 PNG lát cắt voxel 14,1 KB + 3 sprite sheet nhân vật 22,8 KB). *Lưu ý:* số FPS trên do CPU SwiftShader dựng phần mềm nên thấp; đề nghị người dùng mở trực tiếp `design/lab/board-three.html` qua server dev trên máy thật để đánh giá độ mượt GPU thực tế.
- **8 ảnh kiểm trong `design/lab/check/`:** `a20-1440-thuong.png`, `a20-1440-nha.png`, `a20-1440-camera.png`, `a20-1440-mo.png`, `a20-390-thuong.png`, `a20-390-nha.png`, `a20-390-camera.png`, `a20-compare.png`.
- **Kiểm thử:** `npm test` xanh **130/130** (`0` fail).
- Việc tiếp theo: chờ **người dùng** xem ảnh & mở thử lab để chốt đi tiếp hướng B (A21/U17/K7) hay quay về A. Đang vướng: không.

| So sánh bàn hiện tại vs bản thử A20 (lọc pixel) | Góc xoay camera (2/4) |
|---|---|
| ![A20 so sánh bàn hiện tại vs three.js](../../design/lab/check/a20-compare.png) | ![A20 camera xoay](../../design/lab/check/a20-1440-camera.png) |

| Máy tính 1440px · Bật lọc pixel (÷3) | Máy tính 1440px · Tắt lọc pixel |
|---|---|
| ![A20 1440 lọc pixel](../../design/lab/check/a20-1440-nha.png) | ![A20 1440 tắt lọc](../../design/lab/check/a20-1440-mo.png) |

## 2026-12-07 · G12 (Hướng dẫn lệ làng + `noClaim` + `teaser` 8 lệ trong `content/xomla.json` — chờ Claude duyệt)
- Đã `git fetch && git rebase dev` (lên `64f49a0`, giữ nguyên `image.png` chưa commit) và cập nhật `content/xomla.json`:
  - Thêm `customsHelp` (5 đoạn, `177–188 ≤ 200` ký tự): lệ là gì (3 lệ, 19 điều kiện), sổ tay (`✓/✗/?`), trình làng (1 lần/lượt, sai nộp `{fine}` vào quỹ, đúng ẵm nửa quỹ + 2 uy tín + thành chủ lệ), mẹo giữ bí mật vs trình sớm, và ghi chú "chủ phòng biết hết" (I.9).
  - Thêm `noClaim` (3 khóa `turn`, `claimed`, `money` dùng `{fine}` khi thiếu tiền phạt) và đổi số `50` cứng trong `claim.wrong` sang `{fine}` để khớp mức phạt mới `80` (`XL_TUNE.claimFine`).
  - Giữ nguyên `hint` của 8 lệ (dùng sau khi lệ đã trình làng) và thêm `teaser` cho từng lệ (`64–72 ≤ 80` ký tự), chỉ gợi không khí tên lệ, không nhắc sự kiện hay điều kiện.
- Kiểm thử xanh: JSON hợp lệ, `npm test` 124/124, `node --test tests/render/*.test.mjs` 15/15. Việc tiếp theo: chờ **Claude duyệt** và merge A19 + G12. Đang vướng: không.

## 2026-12-07 · A19 (Art lệ làng cho bản 0.10.0 — 18 PNG trong `assets/xomla/customs/`, chờ Claude duyệt)
- Đã `git fetch && git rebase dev` (`ba3bf55`) và giữ nguyên `image.png` chưa commit theo yêu cầu.
- Đã vẽ trọn bộ **18 file PNG pixel** trong `assets/xomla/customs/` (bảng màu A1, viền ngoài 1px `--ink` `#1B263B`, hướng sáng trên–trái, nền trong suốt, không khử răng cưa, mọi file `283 B – 1,85 KB < 4 KB`), commit ngay sau từng nhóm:
  - **Nhóm 1 (`f8c2bc5`):** hũ quỹ đình 4 bậc `fund-0..3.png` (`32×32`, rỗng → vài đồng → lưng → đầy tràn, giữ nguyên thân hũ cố định) + xu xoay 4 khung `fund-coin.png` (`32×8`).
  - **Nhóm 2 (`9df4b5d`):** sổ tay bìa giấy dó `notebook.png` (`32×32`), tờ hương ước cuộn `charter.png` (`96×64`, vùng chữ an toàn `72×40` tại `x=12..83, y=12..51` phẳng sáng), và banner ứng nghiệm `banner.png` (`192×32`, chừa khung trái `32×32` đón icon, cùng họ sơn son thếp vàng với `banner-final.png`).
  - **Nhóm 3 (`912a6d0` + chỉnh khe dấu):** 2 con dấu động 4 khung (to → đập → nảy → nằm yên): `stamp-ok.png` (`384×40`, dấu đỏ `"TRÌNH LÀNG ĐÚNG"`, đã nới khe dọc 2px giữa `TRÌNH` và dấu sắc `Ú` sau khi tự soi ảnh kiểm) và `stamp-wrong.png` (`256×40`, dấu xám `"SAI"`, cùng nhịp).
  - **Nhóm 4 (`028bc19`):** 8 icon lệ `32×32` theo ý tên lệ, **không gợi điều kiện**: `si_dien` (gương soi cổ), `khao_lang` (mâm cỗ làng), `toi_lua_tat_den` (đèn dầu), `dat_lanh_chim_dau` (chim đậu cành hoa), `bao_phuong` (chiêng/cồng phường), `trau_cham` (chú trâu nước), `phep_vua` (ấn vua vàng tua đỏ), `to_truong` (sổ tổ trưởng sao vàng).
- Đã xuất ảnh kiểm tra phóng ×4 `assets/xomla/check/a19.png` (46,8 KB), cập nhật `assets/xomla/SOURCES.md` và `assets/xomla/README.md`. Kiểm thử xanh: `npm test` 124/124, `node --test tests/render/*.test.mjs` 15/15.
- Việc tiếp theo: chờ **Claude duyệt** A19 (và làm **G12** ở phiên sau theo kế hoạch). Đang vướng: không.

![A19 art lệ làng phóng x4](../../assets/xomla/check/a19.png)

## 2026-12-04 · A18 (Kiểm màu 8 quận × 2 map cho 3 kiểu mù màu — chuẩn bị 0.10.0, chờ Claude duyệt)
- Đã rebase `agy/assets` lên `dev` (`5f5d5d1`), chỉ đọc màu quận từ `src/core/maps/vietnam.js`, `src/core/maps/classic.js`, `design/themes/vietnam.css`, `design/themes/classic.css`, `src/style.css` (không sửa `src/`, `design/tokens.css` hay `tools/art/`).
- **Phương pháp:** chạy script mô phỏng bằng `python -I` (Pillow + NumPy trong scratch) dùng ma trận **Machado, Oliveira & Fernandes (2009)** mức 100% trên không gian **Linear RGB** (IEC 61966-2-1) cho 3 kiểu `deuteranopia`, `protanopia`, `tritanopia`, và đo khoảng cách màu cặp theo **CIEDE2000** (đã tự kiểm khớp chuẩn Sharma et al. 2005).
- **Ảnh kiểm đã xuất:**
  - `assets/check/a18-colorblind-vietnam.png` (1140×772, 116,7 KB) — 4 hàng (Thường + 3 kiểu mù màu) × 8 ô quận + hàng dải 22 ô bàn cờ kèm hoa văn `.d1`–`.d8`.
  - `assets/check/a18-colorblind-classic.png` (1140×772, 126,7 KB) — cùng cấu trúc cho Phố Giấy.
- **Kết quả các cặp có `ΔE < 10` hiện tại:**
  - **Map `vietnam` (Dải đất):**
    - *Thường (1 cặp):* `d1` Hưng Yên (`#945228`) ↔ `d3` Cần Thơ (`#B84C10`) = **8,25**.
    - *Deuteranopia (6 cặp, min 4,92):* `d2` Thanh Hóa ↔ `d4` Huế (**4,92**), `d4` Huế ↔ `d8` Hà Nội (**4,93**), `d1` Hưng Yên ↔ `d5` Hải Phòng (**5,20**), `d3` Cần Thơ ↔ `d5` Hải Phòng (**6,37**), `d1` Hưng Yên ↔ `d3` Cần Thơ (**7,58**), `d2` Thanh Hóa ↔ `d8` Hà Nội (**9,73**).
    - *Protanopia (3 cặp, min 1,90):* `d4` Huế ↔ `d8` Hà Nội (**1,90**, gần như trùng màu), `d1` Hưng Yên ↔ `d3` Cần Thơ (**5,44**), `d1` Hưng Yên ↔ `d5` Hải Phòng (**8,61**).
    - *Tritanopia (3 cặp, min 3,51):* `d3` Cần Thơ ↔ `d5` Hải Phòng (**3,51**), `d1` Hưng Yên ↔ `d3` Cần Thơ (**7,93**), `d2` Thanh Hóa ↔ `d7` TP. Hồ Chí Minh (**8,26**).
  - **Map `classic` (Phố Giấy):**
    - *Thường (1 cặp):* `d1` Ngõ Đất (`#945832`) ↔ `d4` Phố Nghề (`#B85210`) = **8,92**.
    - *Deuteranopia (7 cặp, min 4,66):* `d1` Ngõ Đất ↔ `d5` Phố Cổ (**4,66**), `d4` Phố Nghề ↔ `d5` Phố Cổ (**4,89**), `d1` Ngõ Đất ↔ `d7` Vườn Xanh (**6,17**), `d1` Ngõ Đất ↔ `d4` Phố Nghề (**8,56**), `d2` Bến Sông ↔ `d8` Cảng Biển (**8,67**), `d3` Chợ Hoa ↔ `d7` Vườn Xanh (**9,47**), `d5` Phố Cổ ↔ `d7` Vườn Xanh (**9,56**).
    - *Protanopia (4 cặp, min 4,80):* `d1` Ngõ Đất ↔ `d5` Phố Cổ (**4,80**), `d1` Ngõ Đất ↔ `d4` Phố Nghề (**7,21**), `d1` Ngõ Đất ↔ `d7` Vườn Xanh (**7,30**), `d4` Phố Nghề ↔ `d7` Vườn Xanh (**9,32**).
    - *Tritanopia (6 cặp, min 4,47):* `d4` Phố Nghề ↔ `d5` Phố Cổ (**4,47**), `d3` Chợ Hoa ↔ `d4` Phố Nghề (**4,60**), `d3` Chợ Hoa ↔ `d5` Phố Cổ (**7,04**), `d1` Ngõ Đất ↔ `d4` Phố Nghề (**8,31**), `d1` Ngõ Đất ↔ `d3` Chợ Hoa (**8,92**), `d2` Bến Sông ↔ `d7` Vườn Xanh (**9,73**).
- **Nhận xét & đề xuất màu thay (CHƯA áp dụng — giữ tông bảng A1, chờ Claude/người dùng quyết cho 0.10.0):**
  - *Nguyên nhân gốc:* 7/8 quận hiện đều nằm gọn trong dải độ sáng trung bình tối (`L* ≈ 35–48`) để cùng dùng chữ `#FFFFFF`; khi mất 1 trục sắc độ, các quận cùng độ sáng sụp vào nhau. Hoa văn `.d1`–`.d8` trong `src/style.css` hỗ trợ phân biệt khá tốt trên dải ô lớn, nhưng ở chấm/nhãn màu trơn hoặc nhìn nhanh vẫn dễ lẫn.
  - *Đề xuất giãn bậc sáng giữ đúng sắc độ A1* (2 đậm + 3 trung bình dùng `#FFFFFF`, 3 sáng dùng `var(--ink)` giống `--on-d6`; **0 cặp `ΔE < 10`** ở cả 4 chế độ thị giác và **100% đạt WCAG AA ≥ 5,15:1**):

  | Quận | Dải đất (`vietnam`) hiện tại → đề xuất | Chữ / AA | Phố Giấy (`classic`) hiện tại → đề xuất | Chữ / AA |
  |---|---|---|---|---|
  | `d1` | Hưng Yên `#945228` → **`#522814`** | `#FFF` · 12,56:1 | Ngõ Đất `#945832` → **`#4E2614`** | `#FFF` · 13,03:1 |
  | `d2` | Thanh Hóa `#1D73B2` → **`#54B4EB`** | `--ink` · 7,31:1 | Bến Sông `#1E74BA` → **`#54B4EB`** | `--ink` · 6,56:1 |
  | `d3` | Cần Thơ `#B84C10` → **`#ED7E1A`** | `--ink` · 6,10:1 | Chợ Hoa `#BD3E6D` → **`#A62E82`** | `#FFF` · 6,30:1 |
  | `d4` | Huế `#7F38AD` → **`#9E42C2`** | `#FFF` · 5,23:1 | Phố Nghề `#B85210` → **`#EC7C18`** | `--ink` · 5,38:1 |
  | `d5` | Hải Phòng **`#C72E3E`** *(giữ nguyên)* | `#FFF` · 5,40:1 | Phố Cổ **`#C73236`** *(giữ nguyên)* | `#FFF` · 5,33:1 |
  | `d6` | Đà Nẵng `#F0B016` → **`#F7D232`** | `--ink` · 11,42:1 | Đồi Nắng `#F0B41C` → **`#F7D436`** | `--ink` · 10,40:1 |
  | `d7` | TP. Hồ Chí Minh **`#157B52`** *(giữ nguyên)* | `#FFF` · 5,27:1 | Vườn Xanh `#1B7D44` → **`#127D52`** | `#FFF` · 5,15:1 |
  | `d8` | Hà Nội `#22509E` → **`#142C66`** | `#FFF` · 13,28:1 | Cảng Biển `#24579E` → **`#142C66`** | `#FFF` · 13,28:1 |

  - *ΔE nhỏ nhất sau đề xuất:* **`vietnam`** = Thường `25,64` · Deuteranopia `12,37` · Protanopia `10,58` · Tritanopia `16,70` (0 cặp `< 10`); **`classic`** = Thường `25,09` · Deuteranopia `13,31` · Protanopia `10,51` · Tritanopia `12,48` (0 cặp `< 10`). Nếu áp dụng ở 0.10.0, cần thêm `--on-d2: var(--ink)` và `--on-d3` (`vietnam`) / `--on-d4` (`classic`) tương tự `--on-d6`.
- Việc tiếp theo: chờ **Claude / người dùng** duyệt báo cáo A18 và chốt phương án màu cho 0.10.0. Đang vướng: không.

| Kiểm màu mù màu · Dải đất (`vietnam`) | Kiểm màu mù màu · Phố Giấy (`classic`) |
|---|---|
| ![A18 kiểm màu mù màu Dải đất](../../assets/check/a18-colorblind-vietnam.png) | ![A18 kiểm màu mù màu Phố Giấy](../../assets/check/a18-colorblind-classic.png) |

## 2026-12-04 · A17 Phố Giấy phần 2/2 (3 nhân vật cuối: `be-den-long`, `co-vuon`, `hai-dang` — đủ 6/6 Phố Giấy, chờ Claude duyệt)
- Đã rebase sạch `agy/assets` lên `dev` (`e923648`), sao lưu nguyên bản vẽ tay cũ của 3 nhân vật vào `assets/avatars/hand/classic/` (`be-den-long*`, `co-vuon*`, `hai-dang*`), rồi hoàn tất đúng quy trình A17 phần 1/2 (bảng màu A1 Phố Giấy, viền 1px `--ink` `#1B263B`, khớp đủ 25 khung trong `assets/avatars/classic/avatars.json`):
  - **Mô hình 3D & bản thô (`assets/avatars/lab/`):** dựng `*-mesh.glb` (A-pose), `*-rigged.glb` (16 khớp Human Rig Mesh2Motion + 6 clip `Idle`, `Walk`, `Happy_Wave`, `Sad`, `Jump`, `Win_Cheer`), chạy `python -I tools/art/glb_to_sprite.py ... --palette classic` xuất `be-den-long-3d.png`, `co-vuon-3d.png`, `hai-dang-3d.png`.
  - **Sửa tay 25 khung `32×32` + chân dung `48×48` (`assets/avatars/classic/`):**
    - `be-den-long` (**Bé Lồng Đèn**, `#F0B41C`): 2 búi tóc tròn dây buộc đỏ, áo vàng nắng viền đỏ, tay xách đèn lồng đỏ phát sáng (`be-den-long.png` 6,98 KB; `be-den-long-portrait.png` 740 B).
    - `co-vuon` (**Chị Vườn Sen**, `#1B7D44`): mũ vải xanh lá + mầm lá non đỉnh mũ, kính tròn thanh mảnh, áo sáng + yếm xanh lá 2 khuy vàng, tay cầm chậu mầm sen hồng (`co-vuon.png` 7,62 KB; `co-vuon-portrait.png` 967 B).
    - `hai-dang` (**Bác Hải Đăng**, `#C73236`): mũ thủy thủ trắng dáng thấp viền đỏ sao vàng, râu bạc gọn, áo sọc đỏ–trắng, tay xách đèn hiệu biển sáng vàng (`hai-dang.png` 7,75 KB; `hai-dang-portrait.png` 769 B).
  - Đã kiểm tra trực quan và tinh chỉnh vòng 2 (hạ chiều cao mũ thủy thủ `hai-dang`, nâng thoáng vành mũ `co-vuon` cho rõ kính ở `idle`/`sad`, rút gọn tay cầm đạo cụ để đèn lồng/chậu sen/đèn biển gọn đẹp ở mọi khung và hiện rõ trên chân dung `48×48`, biên đỉnh `min_y ≥ 1`), xuất ảnh so sánh `assets/avatars/check/a17-classic-2.png` và cập nhật `assets/avatars/SOURCES.md`.
- Việc tiếp theo: chờ **Claude duyệt** và merge A17 Phố Giấy phần 2/2 (hoàn tất trọn bộ 12/12 nhân vật A17 nếu Dải đất đã xong đủ 6/6). Đang vướng: không.

![A17 Phố Giấy phần 2/2 so sánh vẽ tay cũ vs 3D + sửa tay](../../assets/avatars/check/a17-classic-2.png)

## 2026-12-03 · A17 Phố Giấy phần 1/2 (3 nhân vật đầu: `chu-do`, `co-hoa`, `tho-gom` từ 3D Mesh2Motion → 32×32 → sửa tay — chờ Claude duyệt)
- Đã rebase sạch `agy/assets` lên `dev` (`bbe75d9`), sao lưu nguyên bản vẽ tay cũ của 3 nhân vật vào `assets/avatars/hand/classic/` (`chu-do*`, `co-hoa*`, `tho-gom*`), rồi dựng trọn quy trình A17 cho 3 nhân vật Phố Giấy đầu (đúng bảng màu A1 Phố Giấy, viền 1px `--ink` `#1B263B`, khớp 25 khung trong `assets/avatars/classic/avatars.json`):
  - **Mô hình 3D & bản thô (`assets/avatars/lab/`):** dựng `*-mesh.glb` (A-pose), `*-rigged.glb` (16 khớp Human Rig Mesh2Motion + 6 clip `Idle`, `Walk`, `Happy_Wave`, `Sad`, `Jump`, `Win_Cheer`), chạy `python -I tools/art/glb_to_sprite.py ... --palette classic` xuất `chu-do-3d.png`, `co-hoa-3d.png`, `tho-gom-3d.png`.
  - **Sửa tay 25 khung `32×32` + chân dung `48×48` (`assets/avatars/classic/`):**
    - `chu-do` (**Ông Lái Đò**, `#1E74BA`): mũ rơm đai đỏ cam, râu ngắn xám, áo bà ba xanh sông + khăn cổ trắng, mái chèo gỗ sau vai (`chu-do.png` 8,36 KB; `chu-do-portrait.png` 1,16 KB).
    - `co-hoa` (**Chị Hoa**, `#BD3E6D`): tóc 2 búi cài hoa trắng nhụy vàng, váy hồng phấn + cổ trắng & khuy vàng, bó hoa tươi cầm tay (`co-hoa.png` 7,06 KB; `co-hoa-portrait.png` 904 B).
    - `tho-gom` (**Bác Thợ Gốm**, `#C7461E`): khăn trắng 3 chấm cam buộc trán, áo cam đất nung + tạp dề nâu viền kem, bình gốm miệng vàng (`tho-gom.png` 8,05 KB; `tho-gom-portrait.png` 926 B).
  - Đã kiểm tra trực quan từng khung (dọn sạch vệt mắt 3D trên chân dung, khóa biên đỉnh `jump[1]` không chạm mép `y=0`, căn mắt `sad` & hoa tóc `co-hoa` khi `walk`), xuất ảnh so sánh `assets/avatars/check/a17-classic-1.png` và cập nhật `assets/avatars/SOURCES.md`.
- Việc tiếp theo: chờ **Claude duyệt** phần 1/2 Phố Giấy (`chu-do`, `co-hoa`, `tho-gom`), rồi làm tiếp phần 2/2 gồm 3 nhân vật Phố Giấy cuối (`be-den-long`, `co-vuon`, `hai-dang`). Đang vướng: không.

![A17 Phố Giấy phần 1/2 so sánh vẽ tay cũ vs 3D + sửa tay](../../assets/avatars/check/a17-classic-1.png)

## 2026-12-02 · A17 bước đầu (1 nhân vật Dải đất trọn vẹn: Cô Hai `non-la` từ 3D Mesh2Motion → 32×32 → sửa tay — chờ Claude duyệt)
- Đã rebase sạch `agy/assets` lên `dev` (`d330b5e`), sao lưu bản vẽ tay gốc vào `assets/avatars/hand/vietnam/` (`non-la.png`, `non-la-portrait.png`), rồi hoàn thiện trọn quy trình A17 cho nhân vật Dải đất đầu tiên **Cô Hai (`non-la`)**:
  - Nâng cấp lưới 3D chibi trong `assets/avatars/lab/non-la-mesh.glb` (28,9 KB) & `non-la-rigged.glb` (62,9 KB, 16 khớp Human Rig Mesh2Motion + 6 clip `Idle`, `Walk`, `Happy_Wave`, `Sad`, `Jump`, `Win_Cheer`): mở rộng tỷ lệ đầu chibi, gắn trọn quang gánh tre + 2 thúng trái cây vàng/xanh lên `spine_02`, chỉnh đầu `Walk` hướng camera 3/4, giảm góc cúi `Sad` để vành nón không che mắt và mở rộng góc tay `Win_Cheer` khỏi vành nón.
  - Chạy `python -I tools/art/glb_to_sprite.py` ra bản thô `32×32` (`assets/avatars/lab/non-la-3d.png`), sau đó **sửa tay cả 25 khung `32×32`** (`assets/avatars/vietnam/non-la.png`, `192×192`, 8,36 KB, 24 màu thuần A1): khóa mắt/miệng/má hồng không lệch 1px giữa các khung, tách rõ miệng khỏi quai nón dưới cằm, chuốt 3 tông nón lá/áo bà ba/tạp dề kem/quang gánh, viền 1px `--ink`, bóng chân co nhỏ khi bật nhảy, thêm hiệu ứng chớp mắt (`idle`), lấp lánh (`happy`), giọt mồ hôi (`sad`), bụi đáp (`jump`), sao & pháo giấy (`win`).
  - Dựng mới chân dung bán thân `48×48` từ chính mô hình 3D + sửa tay (`assets/avatars/vietnam/non-la-portrait.png`, 942 B, 19 màu thuần A1, cùng khung badge đỏ son với 5 nhân vật Dải đất còn lại) và xuất ảnh so sánh ×4 `assets/avatars/check/a17-vietnam.png` (Vẽ tay cũ vs 3D thô vs A17 3D + sửa tay + chân dung).
- Việc tiếp theo: dừng lại chờ **Claude duyệt** mẫu Cô Hai (`non-la`) trước khi dựng tiếp 11 nhân vật còn lại (5 Dải đất + 6 Phố Giấy). Đang vướng: không.

![A17 bước đầu so sánh Cô Hai cũ vs 3D + sửa tay](../../assets/avatars/check/a17-vietnam.png)

## 2026-12-02 · A16 (Bộ mặt đất autotile + chuyển tiếp + lối đi + mặt trước phiến cho 2 map — chờ duyệt)
- Đã rebase sạch `agy/assets` lên `dev` (`cf5c448`), đọc chuẩn U14 (`src/render/ground.js` trên nhánh Codex) rồi dựng trọn bộ **41 PNG pixel** (`215 B – 2,36 KB/file`) trong `assets/ground/` cho cả 2 vùng đất **`vietnam`** (Dải đất) và **`classic`** (Phố Giấy), đúng bảng màu A1 (`design/themes/palettes.md`), hướng sáng trên–trái, không khử răng cưa:
  - **11 kiểu đất `16×16` × 3 biến thể liền mạch (`48×16`) mỗi map:** `grass-1`, `grass-2`, `grass-3` (3 sắc cỏ theo nhóm quận), `rice` (ruộng lúa / đồi chè), `stone` (đá lát), `brick` (sân gạch), `courtyard` (sân đình / sân hội), `sand` (cát), `water` (mặt nước dịch pha 3 khung), `plaza` (quảng trường góc), `fog` (đất trong sương khớp U14/Xóm lạ).
  - **Chuyển tiếp mượt:** 3 sheet 16 mảnh (`64×64`, lưới `4×4`: 4 cạnh + 4 góc trong + 4 góc ngoài + 4 tổ hợp) cho `trans-path.png` (lối đi ↔ mọi đất), `trans-grass-stone.png` (cỏ ↔ đá lát), `trans-grass-water.png` (cỏ ↔ mặt nước); cộng thêm mặt nạ xoay 90° dùng chung `assets/ground/trans-edge-mask.png` (`48×16`: `edge-N`, `inner-NE`, `outer-NE`) để chuyển tiếp mượt giữa **mọi cặp đất bất kỳ** bằng `destination-in`.
  - **Lối đi đất nện (`path.png`, `128×16` = 8 mảnh):** thẳng ngang/dọc (`0, 1`), 4 góc rẽ (`turn-ne/se/sw/nw` cho ô `10, 20, 30, 0`), và 2 biến thể đá bước (`6, 7`).
  - **Mặt trước phiến `16×10`:** `slab-outer.png`, `slab-outer-stone.png`, `slab-inner.png`, `slab-inner-stone.png` (mỗi file `48×10`, 3 biến thể) và `slab-corners.png` (`32×10`, 2 đầu mút trái/phải vành ngoài).
- Đã viết `assets/ground/manifest.json` (kèm gợi ý `boardPresets` cho đủ 40 ô mỗi map và `groundKindFallback` khớp `GROUND_KINDS`), `assets/ground/README.md`, `assets/ground/SOURCES.md` và xuất 5 ảnh kiểm tra phóng ×4 (`assets/ground/check/a16-vietnam-tiles.png`, `a16-classic-tiles.png`, `a16-transitions.png`, `a16-board-vietnam.png`, `a16-board-classic.png`). Đã kiểm tra trực quan, chỉnh mượt lại `rice`, `fog` và tim đường `path.png` không lặp khi nối dài.
- Việc tiếp theo: chờ Claude duyệt A16 và Codex nạp vào `src/render/ground.js` (U14); sau đó làm **A17** (Đợt 9: 12 nhân vật Mesh2Motion + sửa tay, bắt đầu với 1 nhân vật Dải đất). Đang vướng: không.

| Vành bàn 40 ô ghép thử · Dải đất (×4) | Vành bàn 40 ô ghép thử · Phố Giấy (×4) |
|---|---|
| ![A16 bàn Dải đất](../../assets/ground/check/a16-board-vietnam.png) | ![A16 bàn Phố Giấy](../../assets/ground/check/a16-board-classic.png) |

| Bộ tile Dải đất (×4) | Kiểm tra chuyển tiếp (×4) |
|---|---|
| ![A16 tiles Dải đất](../../assets/ground/check/a16-vietnam-tiles.png) | ![A16 chuyển tiếp](../../assets/ground/check/a16-transitions.png) |

## 2026-12-02 · A15 (Thử nghiệm Mesh2Motion → Sprite pixel 32×32 cho Cô Hai `non-la` — chờ duyệt)
- **Đã dựng quy trình 3D → Pixel không thêm dependency ngoài Pillow + NumPy (không ghi đè sprite cũ, toàn bộ file thử ở `assets/avatars/lab/`):**
  - `tools/art/make_chibi_glb.py`: dựng nhân vật low-poly chibi **Cô Hai** (`non-la`, 540 đỉnh / 944 tam giác, màu A1) xuất 2 file glTF 2.0: `assets/avatars/lab/non-la-mesh.glb` (19,7 KB, A-pose thả thẳng vào `app.mesh2motion.org`) và `assets/avatars/lab/non-la-rigged.glb` (46,6 KB, 16 khớp tên chuẩn Mesh2Motion Human Rig + 6 clip `Idle`, `Walk`, `Happy_Wave`, `Sad`, `Jump`, `Win_Cheer`). *(Ghi chú minh bạch: máy không cài Blender và agent chạy headless không bấm trực tiếp UI web `app.mesh2motion.org`, nên khung xương & keyframe được dựng chuẩn khớp Mesh2Motion bằng script; người dùng có thể nạp `non-la-mesh.glb` lên `app.mesh2motion.org`, tải `.glb` về rồi chạy thẳng `glb_to_sprite.py`.)*
  - `tools/art/glb_to_sprite.py`: đọc trực tiếp bất kỳ `.glb` có `skins` + `animations` (kể cả file xuất từ Mesh2Motion / Blender), tính skinning tuyến tính, rasterize trực giao cel-shading 3 bậc, thu về `32×32`, giảm màu về bảng màu A1, viền 1px `--ink` → xuất sheet `192×192` (`assets/avatars/lab/non-la-3d.png`, 5,06 KB) khớp cấu trúc 6 hàng của `avatars.json`.
- **Đánh giá & so sánh (`assets/avatars/check/a15-mesh2motion-vs-hand.png`, ×4):**
  - **Thời gian:** dựng 1 lưới chibi 3D + căn rig Mesh2Motion + chỉnh góc máy & sửa tay sub-pixel mất **~45–90 phút/nhân vật** (còn khi đã có rig mẫu thì render lại 25 khung chỉ mất ~5 giây). So với vẽ/dựng pixel 2D trực tiếp (`~30–45 phút/nhân vật`), 3D tốn công khởi tạo hơn cho 1 góc nhìn nhưng nhanh hơn nhiều nếu cần nhiều góc xoay.
  - **Nét pixel có cần sửa tay không:** **Có, bắt buộc phải sửa tay ở cỡ `32×32`.** Ở `96×96` dáng đi (`Walk`), nhảy (`Jump`) và vẫy tay (`Happy_Wave`/`Win`) mượt và tự nhiên rõ rệt; nhưng khi thu xuống `32×32`, chi tiết 1–2px như mắt/má dễ bị dịch hoặc mất một bên khi quay người (`walk` khung 0–1), cánh tay giơ cao dính vào vành nón (`win` khung 4), khi cúi đầu (`sad`) vành nón lá rộng che khuất mặt, và các đạo cụ đặc trưng (quang gánh, tà áo dài, diều, xích lô) không đi theo rig người chuẩn.
  - **Đề xuất cho 12 nhân vật:** **Không nên chuyển cả 12 nhân vật hiện tại (`32×32`) sang Mesh2Motion** — sprite vẽ tay hiện tại rõ mặt, sắc nét, có đạo cụ đặc trưng và đồng bộ hơn hẳn trên bàn cờ. **Nên giữ `tools/art/glb_to_sprite.py`** làm công cụ dựng dáng tham khảo (*rotoscope*) hoặc dùng nếu sau này nâng nhân vật lên **48×48–64×64** hay làm **quân cờ 4–8 hướng xoay** trên bàn 3D.
- Việc tiếp theo: chờ Claude/người dùng duyệt A13, A14, A15 (Đợt 7 của Agy đã xong đủ). Đang vướng: không.

![A15 so sánh vẽ tay vs 3D Mesh2Motion phóng x4](../../assets/avatars/check/a15-mesh2motion-vs-hand.png)

## 2026-12-02 · A14 (Sprite công trường & cải tạo + 5 khối nhà 3D đã cải tạo — chờ duyệt)
- Đã vẽ trọn bộ 7 dải hoạt ảnh pixel công trường & cải tạo trong `assets/ui/fx/build/` (bảng màu A1/A10, viền 1px `--ink`, mọi PNG `390 B – 2,16 KB < 8 KB`): `scaffold.png` (`128×48`, 4 khung giàn giáo tre dựng lên + cờ đỏ), `hammer.png` (`64×16`, 4 khung búa gõ), `sparks.png` (`64×16`, 4 khung tia lửa), `dust-big.png` (`288×24`, 6 khung bụi lớn), `paint.png` (`120×24`, 5 khung chổi sơn quét), `shine.png` (`64×16`, 4 khung lấp lánh "nhà mới"), `crane.png` (`288×64`, 6 khung cần cẩu thả khối).
- Đã dựng và bake16 5 khối 3D nhà đã cải tạo trong `assets/stacks/` (`house-1-renovated`…`house-4-renovated`, `hotel-renovated`, cùng kích thước G8, thêm sơn vàng kem mới, biển hiệu đỏ–vàng, hoa giấy/hoa cúc, đèn lồng; mọi `*.16.png` `7,2–15,4 KB < 60 KB`), cập nhật `assets/stacks/manifest.json` (`"kind": "house", "level": 1..5, "renovated": true`), `assets/ui/fx/README.md`, `assets/ui/SOURCES.md`, `assets/stacks/SOURCES.md` và ảnh kiểm tra `assets/ui/fx/check/a14-build-fx.png`, `a14-houses-renovated.png`.
- **Đề xuất gửi Codex / Claude (không tự sửa `src/render/objects.js`):** hiện `objects.js:19` nạp `houses.set(entry.level, entry)` mà chưa phân biệt `entry.renovated`. Agy đã tạm xếp 5 mục `*-renovated` trước 5 mục gốc trong `manifest.json` để `tests/render/objects.test.mjs` vẫn xanh; khi ghép X7 cải tạo nhà, cần tách `renovatedHouses` theo `entry.renovated === true`.
- Việc tiếp theo: làm **A15** (thử nghiệm Mesh2Motion cho 1 nhân vật Dải đất → `tools/art/glb_to_sprite.py` → so sánh với vẽ tay). Đang vướng: không.

| Sprite công trường & cải tạo (×4) | So sánh nhà gốc vs đã cải tạo |
|---|---|
| ![A14 sprite công trường](../../assets/ui/fx/check/a14-build-fx.png) | ![A14 nhà đã cải tạo](../../assets/ui/fx/check/a14-houses-renovated.png) |

## 2026-12-02 · A13 (Huy hiệu uy tín 5 bậc, 4 danh hiệu cuối ván, banner vòng cuối — chờ duyệt)
- Đã hoàn tất trọn bộ art pixel A13 trong `assets/xomla/` (bảng màu A1, viền 1px `--ink`, mọi PNG `386 B – 1,09 KB < 8 KB`):
  - 5 huy hiệu uy tín `32×32`: `assets/xomla/badges/rep-1.png` … `rep-5.png`.
  - 4 danh hiệu cuối ván `32×32` khớp `content/xomla.json`: `assets/xomla/titles/landlord.png`, `detective.png`, `gambler.png`, `trapper.png`.
  - Banner vòng cuối `192×32` (`≤ 200 px` ở `×1`): `assets/xomla/banner-final.png` ("VÒNG 12 — VÒNG CUỐI").
- Đã cập nhật `assets/xomla/README.md`, `assets/xomla/SOURCES.md` và ảnh kiểm tra phóng ×4 `assets/xomla/check/a13-badges-titles.png`; `node --test tests/*.test.mjs` xanh (101/101).
- Việc tiếp theo: `git rebase dev`, sau đó làm **A14** (sprite công trường + bản đã cải tạo nhà 1–4 & khách sạn) rồi **A15** (thử Mesh2Motion). Đang vướng: không.

![A13 huy hiệu uy tín, danh hiệu và banner vòng cuối](../../assets/xomla/check/a13-badges-titles.png)

## 2026-12-01 · G8 (Trọn bộ khối 3D pixel cho bàn Dải đất + nhà cấp 1–4 + khách sạn + ga/tiện ích — chờ duyệt)
- Đã dựng đủ toàn bộ **21 khối 3D sprite stacking** mới theo `assets/stacks/STYLE.md` (`python -I tools/art/build_stacks.py --only <id> --bake16`), mọi file trong `assets/stacks/out/` đều ≤ 23,5 KB (< 60 KB), đáy vừa 1 ô, chiều cao ≤ 2× đáy, cập nhật `assets/stacks/manifest.json` và ghi nguồn đầy đủ vào `assets/stacks/SOURCES.md`:
  - **Phần 1 (`house-1`..`house-4`, `hotel`)**: 4 cấp nhà ống Việt Nam cao dần (mái ngói đỏ, cửa chớp xanh, mái hiên sọc, ban công cây xanh) và khách sạn nhiều tầng có biển chữ **H** vàng nền đỏ son (`"kind": "house"`, `"level": 1..5`), ảnh kiểm tra `assets/stacks/check/g8-houses.png`.
  - **Phần 2 (`station`, `util-power`, `util-water`)**: Ga tàu Đông Dương kèm đoàn tàu Thống Nhất (`"kind": "station"`, `"tiles": [5, 15, 25, 35]`), Trạm Điện lực có tháp cao thế (`"kind": "util"`, `"tile": 12`), Nhà máy Nước sạch có thủy đài tròn & bể lọc (`"kind": "util"`, `"tile": 28`), ảnh kiểm tra `assets/stacks/check/g8-infra.png`.
  - **Phần 3 (13 địa danh còn thiếu → đủ 22/22 ô đất map `vietnam`)**: `ct-ben-ninh-kieu` (13), `ct-cho-noi-cai-rang` (14), `hue-cau-truong-tien` (16), `hue-chua-thien-mu` (18), `hue-dai-noi-ngo-mon` (19), `hp-do-son-cat-ba` (21), `hp-cang-hai-phong` (23), `hp-nha-hat-lon` (24), `dn-ngu-hanh-son` (26), `dn-cau-vang` (29), `hcm-nha-tho-duc-ba` (31), `hcm-landmark-81` (34), `hn-van-mieu` (37) — đều gắn `"tile"` trong `manifest.json`; ảnh kiểm tra `assets/stacks/check/g8-landmarks-a.png`, `g8-landmarks-b.png` và toàn cảnh bàn cờ `g8-board.png`.
- Việc tiếp theo: chờ Claude/người dùng duyệt và merge G8 để Codex (C7) và Claude (L1) dùng trên bàn cờ 2.5D. Đang vướng: không.

| Nhà 1–4 & Khách sạn | Ga tàu, Điện lực, Nước sạch |
|---|---|
| ![G8 nhà và khách sạn](../../assets/stacks/check/g8-houses.png) | ![G8 ga và tiện ích](../../assets/stacks/check/g8-infra.png) |

![G8 toàn bộ bàn cờ Dải đất 3D pixel](../../assets/stacks/check/g8-board.png)

## 2026-12-01 · A11 (13 icon ô 32×32 3 tông + hoạt ảnh `jump`, `win` cho 12 nhân vật — chờ duyệt)
- Đã vẽ lại 13 icon ô & công trình ở kích thước gốc `32×32` (3 tông sáng–giữa–tối, thống nhất hướng sáng trên trái, viền 1px `--ink`, mọi file 276–558 B, giữ nguyên tên file cũ) trong `assets/ui/icons/`: `start`, `jail`, `go-jail`, `park`, `station`, `util-power`, `util-water`, `tax`, `card-v`, `card-q`, `card-h`, `house`, `hotel`; kèm ảnh so sánh trước/sau `assets/ui/check/a11-icons-before-after.png`.
- Đã mở rộng cả 12 sprite sheet nhân vật (6 Dải đất `assets/avatars/vietnam/*.png` + 6 Phố Giấy `assets/avatars/classic/*.png`) từ `128×128` (4×4) lên `192×192` (6×6 ô `32×32`, mỗi file 3,8–4,8 KB), giữ nguyên 4 hàng đầu và thêm hàng 4 `jump` (`[4, 4, 10]`, nhảy lấy đà → bật cao → rơi → đáp kèm bụi) + hàng 5 `win` (`[5, 6, 8]`, ăn mừng nhảy liên hoàn kèm sao vàng & pháo giấy); cập nhật `avatars.json`, `SOURCES.md`, ảnh kiểm tra `assets/avatars/check/a11-vietnam-jump-win.png` và `a11-classic-jump-win.png`.
- **Đề xuất bắt buộc gửi Codex / Claude (không tự sửa `src/render/`):** dòng 32 của `src/render/sprite.js` hiện đang cố định `--sheet-width:${item.frame * 4 * scale}px;--sheet-height:${item.frame * 4 * scale}px`. Khi merge A11 (sheet `192×192` = 6×6 ô 32×32), cần sửa `sprite.js` tự tính `cols = Math.max(4, ...Object.values(item.anims).map(a => a[1]))` và `rows = Math.max(4, ...Object.values(item.anims).map(a => a[0] + 1))` để `background-size` luôn khớp kích thước sheet thực tế.
- Việc tiếp theo: chờ duyệt A10 và A11 (Đợt 4 của Agy đã xong đủ). Đang vướng: không.

![A11 so sánh 13 icon ô 32x32](../../assets/ui/check/a11-icons-before-after.png)

| Hoạt ảnh `jump` & `win` Dải đất | Hoạt ảnh `jump` & `win` Phố Giấy |
|---|---|
| ![A11 Vietnam jump/win](../../assets/avatars/check/a11-vietnam-jump-win.png) | ![A11 Classic jump/win](../../assets/avatars/check/a11-classic-jump-win.png) |

## 2026-12-01 · A10 (Sprite hiệu ứng pixel trong `assets/ui/fx/` — chờ duyệt)
- Đã vẽ trọn bộ 14 file PNG hiệu ứng pixel (bảng màu A1, viền 1px `--ink`, mọi file 225 B – 2,28 KB, không khử răng cưa, nền trong suốt) trong `assets/ui/fx/`:
  - 4 dải hoạt ảnh: `dice-roll.png` (96×16, 6 khung 16×16, 15 fps), `coin-spin.png` (72×12, 6 khung 12×12, 12 fps), `sparkle.png` (32×8, 4 khung 8×8, 12 fps), `dust.png` (64×8, 4 khung 16×8, 12 fps).
  - 5 con dấu tiếng Việt có dấu sắc nét, viền đỏ son, hơi nghiêng bậc thang pixel: `stamp-bought.png` ("ĐÃ MUA"), `stamp-transfer.png` ("SANG TÊN"), `stamp-bankrupt.png` ("PHÁ SẢN"), `stamp-double.png` ("ĐÔI!"), `stamp-monopoly.png` ("MUA ĐỦ KHU!").
  - 3 mặt sau thẻ 96×128: `card-back-vanmenh.png` (Vận mệnh), `card-back-cauhoi.png` (Câu hỏi), `card-back-hangxom.png` (Hàng xóm).
  - 2 khung 9 ô hàng người đang tới lượt 24×24 (`slice 6 6 8 6 fill`): `frame-active.png` (Dải đất) và `frame-active-classic.png` (Phố Giấy).
- Đã viết `assets/ui/fx/README.md`, cập nhật `assets/ui/README.md`, `assets/ui/SOURCES.md` và xuất ảnh kiểm tra phóng ×4 `assets/ui/check/a10-fx.png`. Đã nhắn Claude và Codex (cho U10).
- Việc tiếp theo: làm **A11** (vẽ lại icon ô 32×32 3 tông sáng–giữa–tối cùng hướng sáng trên trái + thêm hoạt ảnh `jump` và `win` cho nhân vật). Đang vướng: không.

![A10 sprite hiệu ứng pixel](../../assets/ui/check/a10-fx.png)

## 2026-11-28 · G3a (6 địa danh đợt 1 kiểu A · Pixel — chờ duyệt, dừng chờ Cổng duyệt 3)
- Đã dựng đủ 6 địa danh đợt 1 theo đúng `assets/stacks/STYLE.md` (kiểu A · Pixel, `spacing=1.0`, `squash=0.75`), chạy `python -I tools/art/build_stacks.py --only <id> --bake16`, kiểm tra trực quan cả 6 check sheet 4 góc + tách lớp và sửa triệt để gầm cầu & vòm rỗng của Cầu Hàm Rồng và Cầu Cần Thơ:
  - Ô 1 · `hy-lang-nom` (Làng Nôm, 21 lát `32×44`, 3 parts)
  - Ô 3 · `hy-pho-hien-chua-chuong` (Phố Hiến – Chùa Chuông, 26 lát `36×32`, 2 parts)
  - Ô 6 · `th-cau-ham-rong` (Cầu Hàm Rồng, 23 lát `18×52`, 5 parts, vòm & gầm rỗng)
  - Ô 8 · `th-sam-son-hon-trong-mai` (Sầm Sơn – Hòn Trống Mái, 26 lát `36×38`, 3 parts)
  - Ô 9 · `th-thanh-nha-ho` (Thành Nhà Hồ, 25 lát `44×28`, 2 parts, 3 vòm cổng rỗng xuyên suốt)
  - Ô 11 · `ct-cau-can-tho` (Cầu Cần Thơ, 31 lát `18×56`, 5 parts, tháp chữ A + dây văng + gầm rỗng có ghe gỗ)
- Đã thêm trường `"tile"` vào `assets/stacks/manifest.json` (ô 1, 3, 6, 8, 9, 11 và 3 địa danh pixel G1: 27, 32, 39), ghi nguồn vào `assets/stacks/SOURCES.md`; mọi dải lát cắt và `.16.png` đều < 23 KB (< 60 KB), mọi ảnh gốc < 5 KB (< 400 KB).
- Việc tiếp theo: dừng tại đây chờ **Cổng duyệt 3** (D3). Đang vướng: không.

| Làng Nôm (ô 1) | Phố Hiến – Chùa Chuông (ô 3) |
|---|---|
| ![Làng Nôm](../../assets/stacks/check/hy-lang-nom.png) | ![Chùa Chuông](../../assets/stacks/check/hy-pho-hien-chua-chuong.png) |
| Cầu Hàm Rồng (ô 6) | Sầm Sơn – Hòn Trống Mái (ô 8) |
| ![Cầu Hàm Rồng](../../assets/stacks/check/th-cau-ham-rong.png) | ![Hòn Trống Mái](../../assets/stacks/check/th-sam-son-hon-trong-mai.png) |
| Thành Nhà Hồ (ô 9) | Cầu Cần Thơ (ô 11) |
| ![Thành Nhà Hồ](../../assets/stacks/check/th-thanh-nha-ho.png) | ![Cầu Cần Thơ](../../assets/stacks/check/ct-cau-can-tho.png) |

## 2026-11-28 · G7 (Nội dung chữ chế độ Xóm lạ — chờ duyệt)
- Đã viết `content/xomla.json` cùng giọng văn nhẹ nhàng, giàu hình ảnh như `content/vietnam.json` (G6):
  - `festivals` (3 trò: `auction` Đấu giá kín, `baucua` Bầu cua, `market` Đoán giá chợ): mỗi trò có câu mở đầu (`intro`) và 3 câu kết quả (`win`/`lose`/`draw`).
  - `reveals`: 12 câu mở ô ngẫu nhiên khi sương tan.
  - `titles`: 4 danh hiệu cuối ván (`landlord` Địa chủ, `detective` Thám tử, `gambler` Liều ăn nhiều, `trapper` Kẻ gài bẫy).
  - `customs`: 8 mẫu lệ trong `docs/XOM_LA.md` mục C2 kèm câu gợi ý không lộ điều kiện.
- Việc tiếp theo: làm **G3a** (6 địa danh đợt 1 theo `assets/stacks/STYLE.md`), rồi dừng chờ Cổng duyệt 3. Đang vướng: không.

## 2026-11-28 · A7 (10 biểu cảm pixel 16×16 + khung bong bóng 9 ô — chờ duyệt)
- Đã vẽ 10 biểu cảm pixel 16×16 trong `assets/ui/emotes/` (`wave`, `smile`, `laugh`, `sad`, `angry`, `heart`, `wow`, `expensive`, `thanks`, `sleep`, mỗi file 267–349 B) và danh sách `assets/ui/emotes/emotes.json` (`id`, `name`, `file`).
- Đã vẽ khung bong bóng chat 9 ô có đuôi chỉ xuống cho 2 vùng đất: `assets/ui/bubble.png` & `bubble-classic.png` (24×28), kèm đuôi rời `bubble-tail.png` & `bubble-tail-classic.png` (9×6) để dùng khi bong bóng chữ rộng không bị kéo dẹt đuôi.
- Đã cập nhật `assets/ui/README.md`, `assets/ui/SOURCES.md` và ảnh kiểm tra phóng ×4 `assets/ui/check/a7-emotes-bubble.png`. Đã nhắn Codex (U6) và Claude.
- Việc tiếp theo: làm **G7** (`content/xomla.json`) rồi **G3a** (6 địa danh đợt 1). Đang vướng: không.

![A7 10 biểu cảm và khung bong bóng](../../assets/ui/check/a7-emotes-bubble.png)

## 2026-11-28 · A9 (Art pixel chế độ Xóm lạ — chờ duyệt)
- Đã vẽ trọn bộ 31 file PNG pixel cho chế độ Xóm lạ trong `assets/xomla/` (mọi file 247 B – 3,2 KB, không khử răng cưa, màu từ `palettes.md`, viền mực 1px `--ink`):
  - `assets/xomla/fog/`: 6 file sương mù cho 2 vùng đất (`fog-tile-h` 32×24, `fog-tile-v` 24×32, `fog-clear` 96×32 3 khung tan sương, và bản `-classic`).
  - `assets/xomla/baucua/`: 6 linh vật 32×32 (`nai`, `bau`, `ga`, `ca`, `cua`, `tom`), 6 mặt hột xúc xắc 16×16 (`die-*`), và 4 chiếu 3×2 144×96 (`mat`, `mat-classic`, `mat-empty`, `mat-empty-classic`).
  - `assets/xomla/`: `envelope-closed.png` (24×24), `envelope-open.png` (24×24), `market-scale.png` (32×32).
  - `assets/xomla/icons/`: 6 icon 16×16 (`festival`, `prestige`, `fund`, `charter`, `explore`, `choose-move`).
- Kèm `assets/xomla/README.md`, `assets/xomla/SOURCES.md` và ảnh kiểm tra phóng ×4 `assets/xomla/check/xomla-all.png`. Đã nhắn Codex (cho U9) và Claude.
- Việc tiếp theo: làm **A7** (10 biểu cảm 16×16 + `emotes.json` + khung bong bóng 9 ô 2 vùng đất). Đang vướng: không.

![A9 art chế độ Xóm lạ](../../assets/xomla/check/xomla-all.png)

## 2026-11-28 · A8 (Icon trạng thái + mic + favicon pixel — chờ duyệt)
- Đã vẽ 8 icon 16×16 trong `assets/ui/icons/` (`net-ok.png`, `net-wait.png` 32×16 2 khung, `net-lost.png`, `host.png`, `watch.png`, `mic-on.png`, `mic-off.png`, `speaking.png` 32×16 2 khung) và 2 favicon pixel vẽ tay riêng ở kích thước gốc (`assets/ui/favicon-32.png`, `assets/ui/favicon-16.png`), mọi file ≤ 620 B, màu lấy từ `palettes.md`, viền mực 1px `--ink`.
- Đã cập nhật `assets/ui/README.md`, `assets/ui/SOURCES.md` và xuất ảnh kiểm tra phóng ×4 `assets/ui/check/a8-status-mic-favicon.png`.
- Việc tiếp theo: làm **A9** (art chế độ Xóm lạ trong `assets/xomla/`). Đang vướng: không.

![A8 icon trạng thái, mic và favicon](../../assets/ui/check/a8-status-mic-favicon.png)

## 2026-11-27 · G6
- Đã tạo nội dung chữ cho map Việt Nam (40 ô, 13 loại thẻ Vận mệnh, gợi ý Thanh Hóa) và chạy `node --test tests/*.test.mjs` (17/17 xanh).
- File: `content/vietnam.json`.

## 2026-11-28 · A6 đồng bộ tên file 2 bản giấy cổ (sau rebase lên `dev` `1892f7e`)
- Đã rebase `agy/assets` sạch lên `dev` (`1892f7e`) theo tin của Claude.
- Đổi tên `assets/themes/vietnam-map-vintage.png` → `assets/themes/vietnam-map-paper.png` theo đúng tên Claude chỉ định, và bổ sung `assets/themes/classic-map-paper.png` (5,4 KB, bản giấy cổ Phố Giấy) + cập nhật `classic-board.png` (5,1 KB, mọi pixel đạt AA ≥ 4,68:1 với `--ink-2` và ≥ 9,40:1 với `--ink`) + `vietnam-map.json` / `classic-map.json` + `check/classic-map-paper-preview.png`.

## 2026-11-28 · G2 (Sổ tay style sprite stacking kiểu A · Pixel — xong)
- Đã soạn `assets/stacks/STYLE.md` thống nhất toàn bộ quy chuẩn vẽ sprite stacking kiểu A · Pixel với giao diện pixel rực rỡ (`docs/UI_REFRESH.md` mục 0) và bảng màu A1 (`design/themes/palettes.md`): lưới/số lát (`spacing: 1.0`, `squash: 0.75`), tỉ lệ 1 tầng ≈ 6 lát, ánh sáng trên-trái, bảng màu 8 thành phố kèm vật liệu thật (Tháp Rùa mái đá xám rêu), quy tắc tách `parts`, và 6 lỗi hay gặp rút ra từ G1.
- File: `assets/stacks/STYLE.md`.
- Việc tiếp theo: tạm dừng **G3** (22 địa danh còn lại) chờ **Cổng duyệt 2** theo đúng kế hoạch trong `agents-hub/tasks/agy.md`. Đang vướng: không.

## 2026-11-28 · A4p (Nền lặp pixel 32×32 + bỏ SVG cũ — chờ duyệt)
- Đã vẽ 2 nền lặp pixel 32×32 nối liền không thấy đường ghép: `assets/themes/vietnam-tile.png` (279 B — sóng nước & mây) và `assets/themes/classic-tile.png` (209 B — lưới chấm & góc giấy gấp), kèm ảnh kiểm tra lát 4×4 phóng ×3 `assets/themes/check/tiles-preview.png`.
- Đã xóa 4 file SVG cũ (`vietnam-pattern.svg`, `classic-pattern.svg`, `vietnam-board.svg`, `classic-board.svg`) và cập nhật `--bg-pattern`, `--board-art` trong `design/themes/palettes.md` trỏ sang các file PNG pixel mới.
- Việc tiếp theo: làm **G2** (`assets/stacks/STYLE.md`) rồi dừng chờ Cổng duyệt 2 trước khi làm G3. Đang vướng: không.

![Kiểm tra nền lặp 32x32 A4p](../../assets/themes/check/tiles-preview.png)

## 2026-11-28 · A3p (6 sprite Phố Giấy có hoạt ảnh + bỏ avatar vector — chờ duyệt)
- Đã vẽ 6 sprite sheet pixel chibi 32×32 (128×128, mỗi sheet ~2,0–2,1 KB < 20 KB) + 6 chân dung 48×48 + cập nhật `assets/avatars/classic/avatars.json` đúng schema mục 0.4 `UI_REFRESH.md`.
- Đã tách hẳn màu giữa 6 nhân vật: **Bác Hải Đăng** (`hai-dang`) chuyển sang áo sọc **đỏ – trắng ngọn hải đăng (`#C73236`)** thay vì xanh dương để không trùng **Ông Lái Đò** (`#1E74BA`).
- Đã xóa toàn bộ 24 file SVG avatar cũ trong `assets/avatars/vietnam/`, `assets/avatars/classic/` và 2 ảnh `check/*-sheet.png` cũ (`git rm`), cập nhật `assets/avatars/SOURCES.md` và xuất `check/classic-sprites.png` (×4) & `classic-sprites.gif`.
- Việc tiếp theo: làm **A4p** (nền lặp pixel 32×32 + bỏ SVG cũ + sửa `palettes.md`) rồi **G2** (`assets/stacks/STYLE.md`). Đang vướng: không.

![6 sprite pixel Phố Giấy A3p](../../assets/avatars/check/classic-sprites.png)

## 2026-11-28 · A6 (Hoàn chỉnh bản đồ pixel 2 vùng đất + bản nhạt giữa bàn — chờ duyệt)
- Người dùng thích cả 2 bản phác Dải đất (muốn giữ nhiều lựa chọn), nên đã xuất đủ cả 2 bản ở khổ gốc `160×240`: `assets/themes/vietnam-map.png` (A · biển xanh RPG, 7,1 KB) và `assets/themes/vietnam-map-vintage.png` (B · giấy cổ vàng kem, 7,4 KB), khai báo trong `vietnam-map.json` (`variants`).
- Đã vẽ `assets/themes/classic-map.png` (`160×240`, 4,8 KB — Phố Giấy nhìn chéo từ trên xuống, dòng sông liền mạch, 2 cầu, 8 khu đúng màu A1, ao sen, hải đăng, thuyền, người nhỏ) + `classic-map.json` + ảnh xem trước `check/classic-map-preview.png`.
- Đã tạo 2 bản nhạt cho giữa bàn: `assets/themes/vietnam-board.png` (7,2 KB, mọi pixel đạt AA ≥ 8,96:1 với `--ink` và ≥ 4,65:1 với `--ink-2`) và `assets/themes/classic-board.png` (4,7 KB, mọi pixel đạt AA ≥ 9,45:1 với `--ink` và ≥ 4,70:1 với `--ink-2`), kèm ảnh kiểm tra `check/boards-preview.png`.
- Việc tiếp theo: làm **A3p** (6 sprite Phố Giấy có hoạt ảnh + xóa avatar vector cũ) → **A4p** → **G2**. Đang vướng: không.

| Phố Giấy (`classic-map.png` ×3) | Kiểm tra chữ trên 2 bản nhạt giữa bàn |
|---|---|
| ![Phố Giấy pixel](../../assets/themes/check/classic-map-preview.png) | ![Bản nhạt giữa bàn](../../assets/themes/check/boards-preview.png) |

## 2026-11-28 · A2p (6 sprite pixel Dải đất có hoạt ảnh — chờ duyệt)
- Đã vẽ 6 sprite sheet pixel chibi 32×32 (128×128, 4 hàng `idle`/`walk`/`happy`/`sad`, mỗi sheet 2,0–2,6 KB < 20 KB) + 6 chân dung nửa người 48×48 + cập nhật `assets/avatars/vietnam/avatars.json` theo đúng schema `docs/UI_REFRESH.md` mục 0.4.
- Đã sửa triệt để mọi góp ý từ bản vector: **Cô Hai** (`non-la`) có quai nón dưới cằm không vắt ngang mặt + quang gánh; **Minh Thư** (`ao-dai`) mặc áo dài hồng sen thật tà dài tới gối xẻ hai bên lộ quần dài trắng và tà bay khi `walk`; 6 màu áo chính khác nhau hoàn toàn ở 32px (đỏ son, vàng mai, hồng sen, xanh ngọc, sọc xanh biển, xanh lá mạ).
- File: `assets/avatars/vietnam/*.png`, `assets/avatars/vietnam/avatars.json`, `assets/avatars/SOURCES.md`, `assets/avatars/check/vietnam-sprites.png`, `assets/avatars/check/vietnam-sprites.gif`.
- Việc tiếp theo: chờ người dùng duyệt **A6 phác** (chọn A hay B để hoàn thiện cả 2 map) và **A2p**; sau đó làm **A3p** (6 sprite Phố Giấy + dọn SVG cũ) → **A4p** → **G2**. Đang vướng: không.

![6 sprite pixel Dải đất A2p](../../assets/avatars/check/vietnam-sprites.png)

## 2026-11-28 · A6 phác (2 bản phác bản đồ Dải đất kiểu pixel — chờ duyệt)
- Đã dựng 2 bản phác bản đồ Dải đất (gốc `160×240`, phóng ×3 = `480×720`, không chữ) từ đường bờ Natural Earth 50m (public domain): đủ địa hình Bắc–Trung–Nam, ruộng bậc thang Tây Bắc, Trường Sơn, sông Hồng, sông Mê Kông, đường sắt Thống Nhất, 8 chấm màu quận kèm 8 địa danh pixel 11–15px (Tháp Rùa mái đá xám, cần cẩu Hải Phòng, cây nhãn Hưng Yên, cổng Thành Nhà Hồ, Ngọ Môn, Cầu Rồng, Chợ Bến Thành, chợ nổi), Phú Quốc, Côn Đảo, **Quần đảo Hoàng Sa** và khung **Quần đảo Trường Sa**.
- File: `assets/themes/check/vietnam-map-draft-a.png` (A · biển xanh RPG rực rỡ, 11,4 KB), `assets/themes/check/vietnam-map-draft-b.png` (B · bản đồ giấy cổ vàng kem nắng, 12,2 KB), `assets/themes/vietnam-map.json`, `assets/themes/SOURCES.md`.
- Việc tiếp theo: chờ người dùng chọn bản A hay B ở A6; trong lúc chờ chuyển sang làm **A2p** (6 sprite Dải đất có hoạt ảnh). Đang vướng: chờ người dùng duyệt A6 phác.

| A · Biển xanh đậm RPG | B · Bản đồ giấy cổ vàng kem |
|---|---|
| ![A6 phác A](../../assets/themes/check/vietnam-map-draft-a.png) | ![A6 phác B](../../assets/themes/check/vietnam-map-draft-b.png) |

## 2026-11-28 · A5 (UI kit pixel — chờ duyệt)
- Đã vẽ trọn bộ UI kit pixel ở độ phân giải gốc (không khử răng cưa, nền trong suốt, mọi file ≤ 275 byte < 20 KB) theo đúng bảng màu A1 (`design/themes/palettes.md`):
  - 16 khung 9 ô (`border-image`): 8 khung Dải đất mặc định (`frame-panel`, `frame-card`, `frame-tile`, `btn`, `btn-press`, `btn-primary`, `btn-primary-press`, `input`) và 8 bản `-classic.png` cho Phố Giấy.
  - 23 icon 16×16 trong `assets/ui/icons/` (đủ ga, điện, nước, thuế, 3 loại thẻ, 4 ô góc, nhà, khách sạn, xu, xúc xắc 1–6, vé, máy bay, cảnh báo).
  - Tài liệu `assets/ui/README.md` (đầy đủ `border-image-slice` & mẫu CSS), `assets/ui/SOURCES.md` và ảnh kiểm tra phóng ×4 `assets/ui/check/ui-kit.png`.
- Việc tiếp theo: làm **A2p** (6 sprite pixel 32×32 có hoạt ảnh `idle`/`walk`/`happy`/`sad` + chân dung 48×48 cho Dải đất). Đang vướng: không.

![Tổng hợp UI kit pixel A5](../../assets/ui/check/ui-kit.png)

## 2026-11-28 · A4 (Minh họa giữa bàn 2 vùng đất — chờ duyệt)
- Đã vẽ `assets/themes/vietnam-board.svg` (4,9 KB — dải đất chữ S cách điệu, đường nối và điểm đánh dấu 8 thành phố theo bảng màu A1, mây sóng & la bàn) và `assets/themes/classic-board.svg` (3,8 KB — sông giấy, đồi nắng gấp giấy và 8 biểu tượng khu phố), đều xa dưới ngưỡng 80 KB.
- Đã kiểm tra trực quan khi đặt chữ tiêu đề, mô tả và nút giữa bàn đè lên trên: độ mờ được hạ dịu (`0,22–0,45`) để mọi chữ đọc sắc nét, cập nhật `--board-art` trong `design/themes/palettes.md`.
- File: `assets/themes/vietnam-board.svg`, `assets/themes/classic-board.svg`, `design/themes/palettes.md`.
- Việc tiếp theo: chờ **Cổng duyệt 2** (người dùng xem lab theme + avatar), có thể làm **G2** (`assets/stacks/STYLE.md`) trong lúc chờ. Đang vướng: không.

## 2026-11-28 · A3 (6 avatar cư dân Phố Giấy — chờ duyệt)
- Đã vẽ đủ 6 cư dân Phố Giấy (`chu-do`, `co-hoa`, `tho-gom`, `be-den-long`, `co-vuon`, `hai-dang`) cùng hệ nét viền sticker dày với A2: mỗi nhân vật có portrait SVG 256×256 + token 64×64 đọc rõ ở 24px, mọi file 1,0–2,6 KB (< 40 KB).
- Đã tạo `assets/avatars/classic/avatars.json`, cập nhật `assets/avatars/SOURCES.md` và chụp bảng kiểm tra `assets/avatars/check/classic-sheet.png`.
- File: `assets/avatars/classic/*`, `assets/avatars/SOURCES.md`, `assets/avatars/check/classic-sheet.png`.
- Việc tiếp theo: làm **A4** (minh họa giữa bàn `assets/themes/vietnam-board.svg` và `classic-board.svg`, màu nhạt dưới chữ, < 80 KB). Đang vướng: không.

![Bảng 6 avatar Phố Giấy](../../assets/avatars/check/classic-sheet.png)

## 2026-11-27 · A2 (6 avatar vùng đất Dải đất — chờ duyệt)
- Đã vẽ đủ 6 nhân vật Dải đất (`non-la`, `xich-lo`, `ao-dai`, `ong-do`, `ngu-dan`, `tha-dieu`) dạng SVG vector nét đậm kiểu sticker (đồng bộ sprite A · Pixel): mỗi nhân vật có portrait 256×256 + token 64×64 đọc rõ ở 24px, mọi file 1,0–3,1 KB (< 40 KB).
- Đã tạo `assets/avatars/vietnam/avatars.json`, `assets/avatars/SOURCES.md` và bảng kiểm tra 6 chân dung + 6 token ở cỡ 24px tại `assets/avatars/check/vietnam-sheet.png`.
- File: `assets/avatars/vietnam/*`, `assets/avatars/SOURCES.md`, `assets/avatars/check/vietnam-sheet.png`.
- Việc tiếp theo: làm **A3** (6 cư dân Phố Giấy) rồi **A4** (minh họa giữa bàn). Đang vướng: không.

![Bảng 6 avatar Dải đất](../../assets/avatars/check/vietnam-sheet.png)

## 2026-11-27 · A1 (Bảng màu + hoa văn 2 vùng đất — Style "Rực rỡ")
- Đã chốt bảng màu rực rỡ đủ toàn bộ biến ở mục 2 `docs/UI_REFRESH.md` cho 2 vùng đất (`vietnam` — Dải đất, `classic` — Phố Giấy), kiểm chứng tự động 44/44 cặp chữ/nền đều đạt WCAG 2.1 AA ≥ 4,83:1.
- Đã vẽ 2 hoa văn lặp SVG nền trong suốt (`assets/themes/vietnam-pattern.svg` sóng nước & mây, `assets/themes/classic-pattern.svg` giấy gấp & chấm lưới) và 2 ảnh swatch (`assets/themes/vietnam-swatch.png`, `assets/themes/classic-swatch.png`).
- File: `design/themes/palettes.md`, `assets/themes/vietnam-pattern.svg`, `assets/themes/classic-pattern.svg`, `assets/themes/vietnam-swatch.png`, `assets/themes/classic-swatch.png`.
- Việc tiếp theo: làm **A2** (6 avatar Dải đất: portrait 256×256 + token đọc rõ ở 24px + `avatars.json` + `SOURCES.md`) và **G2** (`assets/stacks/STYLE.md`). Đang vướng: không.

## 2026-11-27 · G1 (Cổng duyệt 1 → chốt kiểu A · Pixel, sửa mái Tháp Rùa)
- Đã tạo đủ 3 địa danh thử × 2 kiểu (**A · Pixel** và **B · Giấy xếp lớp** = 6 asset), chạy `../Monopoly-codex/tools/art/build_stacks.py --bake16` ra dải lát cắt, sheet 16 góc, 6 check sheet và `manifest.json`; mọi ảnh gốc dưới 5 KB, mọi dải lát cắt dưới 7 KB (dưới ngưỡng 60 KB / 400 KB).
- Theo phản hồi của người dùng ở Cổng duyệt 1 (**chọn kiểu A · Pixel** và góp ý mái Tháp Rùa không phải màu đỏ): đã sửa mái Tháp Rùa sang màu đá xám rêu phong cổ (`#7A776C`/`#5F5D54`, chóp đá `#9E9887`) khớp kiến trúc thật, cắt lớp lại và chụp mới `g1-lab-compare.png`.
- File: `assets/stacks/src/*`, `assets/stacks/out/*`, `assets/stacks/check/*`, `assets/stacks/manifest.json`, `assets/stacks/SOURCES.md`, `design/lab/g1-compare.html`.
- Việc tiếp theo: chờ người dùng xác nhận bản Tháp Rùa đã sửa màu mái rồi bắt đầu **G2 (`assets/stacks/STYLE.md`)** và **G3 đợt 1** (6 địa danh Hưng Yên, Thanh Hóa) theo **kiểu A · Pixel**.
- Đề xuất gửi Codex (không tự sửa vùng của Codex):
  1. Trong `src/render/stack.js:186` (`mountTurntable`), dòng `(canvas.clientHeight + size.height * scale) / 2 - 4` đang đặt `baseY` xuống sát đáy canvas nên khi `scale >= 3.5` đáy mô hình bị cắt ở mép dưới (thấy rõ ở ảnh `g1-lab-mobile.png` và `deedCanvas` trong `stack.html:95`). Đề xuất đổi thành `(canvas.clientHeight - size.height * scale) / 2 + size.baseY * scale` để căn đúng giữa khung.
  2. Trong `tools/art/build_stacks.py:84`, font mặc định của Pillow không hỗ trợ dấu tiếng Việt nên nhãn `"tách lớp"` trên check sheet hiện `t□ch l□p`; có thể dùng `"tach lop"` hoặc nạp font TTF hệ thống.

### Cổng duyệt 1 · Bảng so sánh A (Pixel) vs B (Giấy xếp lớp) trên `src/render/stack.js`

![So sánh G1 kiểu A và B](../../assets/stacks/check/g1-lab-compare.png)

### Ảnh chụp trang lab của Codex (`design/lab/stack.html`) với manifest G1 thật

| Desktop (1280px, Tháp Rùa · B giấy + Xem trên bàn) | Mobile (390px, Cầu Rồng · A pixel) |
|---|---|
| ![Lab desktop](../../assets/stacks/check/g1-lab-desktop.png) | ![Lab mobile](../../assets/stacks/check/g1-lab-mobile.png) |

### 6 Check sheet (4 góc 35°/135°/225°/315° + tách lớp)

| Địa danh | A · Pixel | B · Giấy xếp lớp |
|---|---|---|
| **Hồ Hoàn Kiếm – Tháp Rùa** | ![Tháp Rùa pixel](../../assets/stacks/check/hn-ho-hoan-kiem-pixel.png) | ![Tháp Rùa paper](../../assets/stacks/check/hn-ho-hoan-kiem-paper.png) |
| **Cầu Rồng (`parts`)** | ![Cầu Rồng pixel](../../assets/stacks/check/dn-cau-rong-pixel.png) | ![Cầu Rồng paper](../../assets/stacks/check/dn-cau-rong-paper.png) |
| **Chợ Bến Thành (`parts`)** | ![Chợ Bến Thành pixel](../../assets/stacks/check/hcm-cho-ben-thanh-pixel.png) | ![Chợ Bến Thành paper](../../assets/stacks/check/hcm-cho-ben-thanh-paper.png) |
