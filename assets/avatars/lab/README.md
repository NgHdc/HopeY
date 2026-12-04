# Thử nghiệm Mesh2Motion → Sprite pixel 32×32 (`assets/avatars/lab/` — A15)

Thư mục nghiên cứu A15, **không ghi đè** sprite đang dùng trong `assets/avatars/vietnam/`.

## Các file trong thư mục

| File | Kích thước | Mô tả |
|---|---|---|
| `non-la-mesh.glb` | ~28,9 KB | Lưới 3D low-poly chibi **Cô Hai (`non-la`)** ở tư thế A-pose (810 đỉnh, 1412 tam giác, có quang gánh + 2 thúng trái cây, màu A1), thả thẳng vào [app.mesh2motion.org](https://app.mesh2motion.org/) để auto-rig |
| `non-la-rigged.glb` | ~62,9 KB | Cùng lưới gắn 16 khớp xương theo đúng quy ước tên xương Human Rig của Mesh2Motion (`root`, `pelvis`, `spine_01/02`, `neck_01`, `head`, `upperarm_l/r`, `lowerarm_l/r`, `thigh_l/r`, `calf_l/r`, `foot_l/r`) + 6 clip keyframe (`Idle`, `Walk`, `Happy_Wave`, `Sad`, `Jump`, `Win_Cheer`) |
| `non-la-3d.png` | `192×192` (~7,6 KB) | Sprite sheet 6×6 ô `32×32` xuất thô bởi `tools/art/glb_to_sprite.py` (trước khi sửa tay A17 thành `assets/avatars/vietnam/non-la.png`) |
| `non-la-3d-raw.png` | `576×576` | Bản render 3D thô `96×96`/khung trước khi thu về `32×32` để dễ đối chiếu |

## Cách tự chạy với Mesh2Motion (trình duyệt)

1. Mở [https://app.mesh2motion.org/](https://app.mesh2motion.org/) (MIT, hoạt ảnh CC0).
2. Nhập `assets/avatars/lab/non-la-mesh.glb` (hoặc tự tạo lại bằng `python -I tools/art/make_chibi_glb.py`).
3. Chọn khung xương **Human**, căn khớp vai/hông/đầu cho dáng chibi, rồi gán skin.
4. Chọn các clip hoạt ảnh cần xuất (ví dụ `Idle`, `Walk`, `Jump`, `Wave`/`Cheer`) và xuất ra 1 file `.glb` duy nhất.
5. Chạy công cụ thuần Python + Pillow + NumPy để chuyển `.glb` sang sprite sheet pixel `32×32`:
   ```powershell
   python -I tools/art/glb_to_sprite.py path\to\exported.glb -o assets/avatars/lab/out.png --palette vietnam
   ```
   Có thể chỉ định tên clip cụ thể nếu tên clip khác mặc định:
   ```powershell
   python -I tools/art/glb_to_sprite.py path\to\exported.glb -o assets/avatars/lab/out.png --map walk=Walk_Loop,jump=Jump_Up,happy=Wave_Hello
   ```

## Ảnh so sánh

Xem ảnh so sánh ×4 tại `assets/avatars/check/a15-mesh2motion-vs-hand.png` và đánh giá chi tiết trong `docs/agents/agy.md`.
