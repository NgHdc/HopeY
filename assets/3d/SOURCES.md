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
| 3 nhà low-poly (cấp 1, cấp 3, phố), Cầu Rồng low-poly, cây chùm | Dựng hình khối low-poly bằng code three.js (`design/lab/ink/houses.js`, `dragonBridge.js`, `trees.js`) với vân lá vẽ tay procedural | Tự tạo trong repo (Agy) |
