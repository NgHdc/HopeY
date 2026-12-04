# Nguồn UI kit pixel (`assets/ui/`)

Mọi file PNG trong `assets/ui/` và `assets/ui/icons/` đều do dự án tự vẽ ở độ phân giải gốc (16×16 và 24×24 pixel), không dùng ảnh của tác giả bên ngoài hay moodboard.

## A5 · UI kit pixel (2026-11-28)
- **Công cụ:** Python 3 + Pillow + NumPy (vẽ từng pixel bằng mảng RGBA, không khử răng cưa, nền trong suốt, xuất PNG tối ưu).
- **Bảng màu:** Lấy trực tiếp từ `design/themes/palettes.md` (A1) cùng các sắc độ sáng/tối của chính màu đó (tối đa 4 sắc độ mỗi vật thể), viền ngoài 1px màu `--ink`.
- **Phạm vi:** 16 khung 9 ô (8 khung Dải đất mặc định + 8 khung `-classic` cho Phố Giấy), 23 icon 16×16 trong `assets/ui/icons/`, và ảnh kiểm tra `assets/ui/check/ui-kit.png` phóng nearest-neighbor.

## A8 · Icon trạng thái, mic và favicon pixel (2026-11-28)
- **Công cụ:** Python 3 + Pillow (vẽ từng pixel bằng lưới ký tự và mảng RGBA, không khử răng cưa, nền trong suốt, xuất PNG tối ưu).
- **Bảng màu:** Lấy từ `design/themes/palettes.md` (A1: `--ink`, `--good`, `--accent`, `--accent-2`, `--bad`, `--d1`, `--d2`, `--station`, `--bg`, `--surface-2`), mỗi vật thể 3–4 sắc độ, viền ngoài 1px màu `--ink`.
- **Phạm vi:** 8 icon trong `assets/ui/icons/` (`net-ok.png`, `net-wait.png` 32×16 2 khung, `net-lost.png`, `host.png`, `watch.png`, `mic-on.png`, `mic-off.png`, `speaking.png` 32×16 2 khung), 2 favicon (`assets/ui/favicon-32.png`, `assets/ui/favicon-16.png`), và ảnh kiểm tra `assets/ui/check/a8-status-mic-favicon.png` phóng ×4 nearest-neighbor.

## A7 · Biểu cảm chat & khung bong bóng 9 ô (2026-11-28)
- **Công cụ:** Python 3 + Pillow (vẽ từng pixel ở kích thước gốc 16×16 và 24×28, không khử răng cưa, nền trong suốt, xuất PNG tối ưu).
- **Bảng màu:** Lấy trực tiếp từ `design/themes/palettes.md` (A1) cho cả 2 vùng đất (`vietnam` và `classic`), viền ngoài 1px màu `--ink`.
- **Phạm vi:** 10 biểu cảm 16×16 trong `assets/ui/emotes/` + `emotes.json`, 2 khung bong bóng 9 ô 24×28 (`bubble.png`, `bubble-classic.png`) + 2 đuôi rời 9×6 (`bubble-tail.png`, `bubble-tail-classic.png`), và ảnh kiểm tra `assets/ui/check/a7-emotes-bubble.png` phóng ×4 nearest-neighbor.

## A10 · Sprite hiệu ứng pixel (2026-12-01)
- **Công cụ:** Python 3 + Pillow (vẽ từng pixel bằng lưới ký tự và font bitmap tiếng Việt 5×7 tự thiết kế + shear bậc thang pixel cho con dấu, không khử răng cưa, nền trong suốt, xuất PNG tối ưu).
- **Bảng màu:** Lấy trực tiếp từ `design/themes/palettes.md` (A1) cho cả 2 vùng đất (`vietnam` mặc định và `classic`), viền ngoài 1px màu `--ink`.
- **Phạm vi:** 14 file PNG trong `assets/ui/fx/` (`dice-roll.png` 96×16, `coin-spin.png` 72×12, `sparkle.png` 32×8, `dust.png` 64×8, 5 con dấu `stamp-bought.png` / `stamp-transfer.png` / `stamp-bankrupt.png` / `stamp-double.png` / `stamp-monopoly.png`, 3 mặt sau thẻ 96×128 `card-back-vanmenh.png` / `card-back-cauhoi.png` / `card-back-hangxom.png`, 2 khung 9 ô hàng tới lượt 24×24 `frame-active.png` / `frame-active-classic.png`), kèm `assets/ui/fx/README.md` và ảnh kiểm tra `assets/ui/check/a10-fx.png` phóng ×4 nearest-neighbor.

## A11 · Nâng cấp 13 icon ô lên 32×32 (3 tông sáng–giữa–tối, 2026-12-01)
- **Công cụ:** Python 3 + Pillow (vẽ từng pixel ở kích thước gốc 32×32, không khử răng cưa, nền trong suốt, xuất PNG tối ưu, mọi file 276–558 B).
- **Bảng màu:** Lấy từ `design/themes/palettes.md` (A1), mỗi vật thể 3 sắc độ sáng–giữa–tối thống nhất hướng sáng trên trái, viền ngoài 1px `--ink`.
- **Phạm vi:** Ghi đè giữ nguyên tên file cũ cho 13 icon trong `assets/ui/icons/` (`start`, `jail`, `go-jail`, `park`, `station`, `util-power`, `util-water`, `tax`, `card-v`, `card-q`, `card-h`, `house`, `hotel`) và ảnh so sánh trước/sau `assets/ui/check/a11-icons-before-after.png`.

## A14 · Sprite công trường & cải tạo (2026-12-02)
- **Công cụ:** Python 3 + Pillow (vẽ từng pixel ở kích thước gốc, không khử răng cưa, nền trong suốt, xuất PNG tối ưu, mọi file `390 B – 2,16 KB < 8 KB`).
- **Bảng màu:** Giữ nguyên bảng màu A1/A10 (`design/themes/palettes.md`), hướng sáng trên trái, viền ngoài 1px `--ink`.
- **Phạm vi:** 7 dải hoạt ảnh trong `assets/ui/fx/build/` (`scaffold.png` 128×48, `hammer.png` 64×16, `sparks.png` 64×16, `dust-big.png` 288×24, `paint.png` 120×24, `shine.png` 64×16, `crane.png` 288×64), cập nhật `assets/ui/fx/README.md` và ảnh kiểm tra `assets/ui/fx/check/a14-build-fx.png` (×4) & `a14-houses-renovated.png`.
