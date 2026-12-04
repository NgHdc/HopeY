# Nguồn hình ảnh — `assets/ground/`

Mọi ảnh trong thư mục này đều là pixel art gốc tự dựng bằng Python + Pillow + NumPy theo bảng màu A1 (`design/themes/palettes.md`), không dùng ảnh của tác giả bên ngoài hay ảnh AI.

| Đợt | File | Công cụ / cách dựng | Ghi chú |
|---|---|---|---|
| A16 (2026-12-02) | `trans-edge-mask.png` | Script Python (Pillow + NumPy), vẽ theo mảng pixel | 3 mảnh mặt nạ dither 16×16 (`edge-N`, `inner-NE`, `outer-NE`) dùng xoay 90° |
| A16 (2026-12-02) | `vietnam/*.png` (20 file) | Script Python (Pillow + NumPy), vẽ theo mảng pixel bảng màu `vietnam` (A1) | 11 kiểu đất (×3 biến thể), 3 bộ chuyển tiếp 16 mảnh (`64×64`), lối đi 8 mảnh (`128×16`), 5 dải mặt trước phiến `16×10` |
| A16 (2026-12-02) | `classic/*.png` (20 file) | Script Python (Pillow + NumPy), vẽ theo mảng pixel bảng màu `classic` (A1) | 11 kiểu đất (×3 biến thể), 3 bộ chuyển tiếp 16 mảnh (`64×64`), lối đi 8 mảnh (`128×16`), 5 dải mặt trước phiến `16×10` |
| A16 (2026-12-02) | `check/a16-*.png` (5 ảnh) | Script Python (Pillow + NumPy), phóng `×4` nearest-neighbor | Bảng tile 2 map, kiểm tra chuyển tiếp, vành bàn 40 ô ghép thử cho 2 map |
