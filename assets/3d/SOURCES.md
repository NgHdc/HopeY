# Nguồn tài nguyên 3D (`assets/3d/`)

Mọi tài nguyên dùng trong bản thử sa bàn 3D **A20** (`docs/ART_3D.md`) đều là tự dựng trong repo hoặc chuyển trực tiếp từ lát cắt pixel đã có trong `assets/stacks/out/`. Không dùng ảnh hay mô hình của tác giả ngoài chưa có giấy phép.

| File / Nguồn | Cách dựng | Giấy phép / Ghi chú |
|---|---|---|
| `design/lab/vendor/three/three.module.js`, `three.core.js` | Chép nguyên bản `three@0.187.0` (`build/three.module.min.js`, `three.core.min.js`) kèm `LICENSE` | MIT License (xem `design/lab/vendor/three/LICENSE`) |
| `assets/3d/palette-vietnam.json` | Chép mã màu bảng A1 từ `design/themes/palettes.md` và bổ sung tông địa hình tự nhiên cùng họ màu | Tự tạo trong repo (Agy) |
| `assets/3d/models.json` | Bảng cấu hình kích thước lát cắt và tỉ lệ quy chuẩn cho các mô hình voxel dựng từ `assets/stacks/out/*.png` | Tự tạo trong repo (Agy) |
| Cầu Rồng voxel (dựng runtime thành `BufferGeometry` có loại mặt ẩn) | Chuyển trực tiếp từ 25 lát ngang `assets/stacks/out/dn-cau-rong-pixel.png` (`18×58×25`, G1/Agy) | Tự tạo trong repo (Agy) |
| Nhà cấp 1–4 và Khách sạn (Phố) voxel | Chuyển trực tiếp từ lát ngang `assets/stacks/out/house-1.png`…`house-4.png`, `hotel.png` (G8/Agy) | Tự tạo trong repo (Agy) |
| Địa hình heightmap, đường, phiến ô, cầu nhỏ bắc qua sông, cây/đá trang trí | Dựng bằng code three.js (`design/lab/three/*.js`) theo bảng màu A1 | Tự tạo trong repo (Agy) |
| 3 quân cờ (Cô Hai, Bác Ba, Minh Thư) | Dùng sprite pixel 32×32 từ `assets/avatars/vietnam/{non-la,xich-lo,ao-dai}.png` (A17/Agy) gắn lên đế quân 3D | Tự tạo trong repo (Agy) |

## Bản thử style nét mực S1 (Đợt 12 · `docs/ART_3D.md` mục S)

| File / Nguồn | Cách dựng | Giấy phép / Ghi chú |
|---|---|---|
| `assets/3d/palette-vietnam.json` (mục `inkStyle`) | Bảng màu dịu phong cách nét mực (sáng `#FFF8E8`, bóng lạnh `#637E9C`, nét mực `#1B263B`, trời ngọc lam nhạt, xanh xô thơm, ngói đỏ gạch) | Tự tạo trong repo (Agy) |
| `design/lab/ink/inkShader.js`, `inkPass.js`, `sky.js` | Shader tô phẳng 2 bậc bóng lạnh (kế thừa `MeshToonMaterial`), hậu kỳ nét mực Sobel độ sâu + pháp tuyến có nhiễu run tay, nền trời mảng màu mây mép cọ | Tự tạo trong repo (Agy) |
| Nhân vật 3D Cô Hai (`assets/avatars/lab/non-la-rigged.glb`) | Nạp trực tiếp GLB có xương 16 khớp (A15/A17/Agy, hoạt ảnh `Idle` & `Jump` CC0 từ Mesh2Motion) bằng bộ nạp cục bộ `design/lab/ink/glbLoader.js` | Tự tạo trong repo + hoạt ảnh CC0 |
| 3 nhà low-poly (cấp 1, cấp 3, phố), Cầu Rồng low-poly, cây chùm | Dựng hình khối low-poly bằng code three.js (`src/render/three/houses.js`, `dragonBridge.js`, `trees.js`) với vân lá vẽ tay procedural | Tự tạo trong repo (Agy) |

## Sa bàn Dải đất 40 ô A22 (`assets/3d/board-vietnam.json`, `assets/3d/models/`)

| File / Nguồn | Cách dựng | Giấy phép / Ghi chú |
|---|---|---|
| `assets/3d/palette-vietnam-16.png` | Bảng màu texture 16×16 sinh bằng Python (Pillow + NumPy) từ bảng `inkStyle` trong `assets/3d/palette-vietnam.json` | Tự tạo trong repo (Agy) |
| `assets/3d/models/corner-{xuat-phat,don,dinh,tram-gac}.glb` | 4 công trình góc low-poly (209–448 tam giác mỗi mẫu) sinh bằng Python (NumPy + struct, nhúng texture bảng màu 16×16, không dùng AI tạo ảnh) | Tự tạo trong repo (Agy) |
| 5 địa danh giữa bàn (`hn-ho-hoan-kiem-pixel`, `hcm-cho-ben-thanh-pixel`, `ct-cau-can-tho`, `hue-chua-thien-mu`, Cầu Rồng) | Tái sử dụng 4 dải cắt lớp gộp S4 trong `assets/stacks/out/` + Cầu Rồng low-poly trong `src/render/three/dragonBridge.js` | Tự tạo trong repo (Agy) |
| `assets/3d/board-vietnam.json` | Manifest tọa độ 4 góc, 5 địa danh (kèm quận sáng đèn), biển đông, sông thứ 2 + cầu nhỏ, hàng rào lô đất và đồ ven đường | Tự tạo trong repo (Agy) |

## Lô đất và nhà ống Dải đất A24 (`assets/3d/lots-vietnam.json`, `assets/3d/models/lots/`)

| File / Nguồn | Cách dựng | Giấy phép / Ghi chú |
|---|---|---|
| `assets/3d/palette-vietnam-16.png` | Bổ sung 7 ô màu lô đất/sân gạch/cỏ úa/nền cờ (`#9BB092`, `#B5A082`, `#8E7962`, `#B8A278`, `#C48A6C`, `#E2DAC7`, `#FFFFFF`) vào chỉ số 24–30 (giữ nguyên 0–23 cho A22), sinh bằng Python (Pillow + NumPy) | Tự tạo trong repo (Agy) |
| `assets/3d/models/lots/lot-{empty,owned,mortgaged}.glb` | 3 trạng thái lô đất (trống cỏ + rào tre thấp, có chủ cắm cờ node `flag_cloth` đổi màu ghế lúc chạy, cầm cố cỏ úa + bảng gỗ không chữ), 264–396 tam giác, 20–31 KB, sinh thủ công bằng Python (NumPy + struct, không dùng AI tạo ảnh/mô hình) | Tự tạo trong repo (Agy) |
| `assets/3d/models/lots/house-{1,2,3,4}.glb`, `hotel.glb` | 4 cấp nhà ống Việt Nam mái ngói và khách sạn cấp 5 cao dần `0,59 → 0,79 → 1,00 → 1,15 → 1,30` ô, 164–408 tam giác, 13–31 KB, UV dùng chung `palette-vietnam-16.png`, sinh bằng Python (NumPy + struct, không dùng AI) | Tự tạo trong repo (Agy) |
| `assets/3d/lots-vietnam.json` | Manifest đủ 8 trạng thái (`file`, `size`, `anchor`, `triangles`, `fileBytes`, `flagNode`, `colors`) | Tự tạo trong repo (Agy) |

## Cảnh vật Xóm lạ Dải đất A25 (`assets/3d/xomla-vietnam.json`, `assets/3d/models/xomla/`)

| File / Nguồn | Cách dựng | Giấy phép / Ghi chú |
|---|---|---|
| `assets/3d/palette-vietnam-16.png` | Bổ sung 6 ô màu sương mù/gốm sành/phướn đỏ (`#EAECE6`, `#D4DFDC`, `#B8C9C6`, `#9A5B3A`, `#6E3F28`, `#B53E2F`, đều đạt OKLCH `C ≤ 0,20`, `L ≤ 0,94`) vào chỉ số 31–36 (giữ nguyên 0–30 cho A22/A24), sinh bằng Python (Pillow + NumPy) | Tự tạo trong repo (Agy) |
| `assets/3d/models/xomla/fog-cloud-{1,2,3}.glb` | 3 biến thể mây sương phẳng nhiều tầng mép vệt cọ (204–228 tam giác, 17,6–19,5 KB ≤ 60 KB), UV dùng chung `palette-vietnam-16.png`, sinh thủ công bằng Python (NumPy + struct, không dùng AI) | Tự tạo trong repo (Agy) |
| `assets/3d/models/xomla/festival-pole.glb` | Cây phướn hội làng (bệ đá, cột gỗ, dải phướn uốn sóng đuôi nheo + cờ hội, 306 tam giác, 25,0 KB ≤ 60 KB), UV dùng chung `palette-vietnam-16.png`, sinh thủ công bằng Python (NumPy + struct, không dùng AI) | Tự tạo trong repo (Agy) |
| `assets/3d/models/xomla/dinh-lang.glb` | Đình làng trung tâm bàn Xóm lạ (sân đá bậc tam cấp, bệ hũ quỹ tại `fundAnchor: [0, 0.18, -0.58]`, gian mở cột gỗ + hoành phi, mái ngói cong đầu đao, 728 tam giác, 56,5 KB ≤ 60 KB), sinh thủ công bằng Python (NumPy + struct, không dùng AI) | Tự tạo trong repo (Agy) |
| `assets/3d/models/xomla/fund-jar-{0,1,2,3}.glb` | Hũ quỹ đình gốm sành 4 mức đầy (`0` rỗng, `1` vài xu, `2` lưng hũ, `3` đầy tràn + xu rơi quanh chân; 176–540 tam giác, 14,3–44,7 KB ≤ 60 KB), sinh thủ công bằng Python (NumPy + struct, không dùng AI) | Tự tạo trong repo (Agy) |
| `assets/3d/xomla-vietnam.json` | Manifest đủ 9 mô hình Xóm lạ (`fogVariants`, `festivalPole`, `communalHouse` kèm `fundAnchor` & `fundLevels`) | Tự tạo trong repo (Agy) |
