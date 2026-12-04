# Sprite hiệu ứng pixel (`assets/ui/fx/`) — A10

Bộ sprite hiệu ứng phản hồi ("juice" pixel cho Phố Giấy / HopeY), vẽ ở độ phân giải gốc (không khử răng cưa, nền trong suốt, viền ngoài 1px màu `--ink`, dùng bảng màu A1 trong `design/themes/palettes.md`). Mọi PNG đều < 2,3 KB.

Mọi ảnh dùng `image-rendering: pixelated;`.

## 1. Dải hoạt ảnh (sprite strip xếp ngang)

| File | Kích thước tổng | Kích thước 1 khung | Số khung | FPS gợi ý | Chu kỳ gợi ý | Công dụng |
|---|---|---|---|---|---|---|
| `dice-roll.png` | `96×16` | `16×16` | 6 | `15 fps` | `400 ms` (lặp khi lăn) | Xúc xắc lăn; dừng ở `../icons/dice-1.png`…`dice-6.png` |
| `coin-spin.png` | `72×12` | `12×12` | 6 | `12 fps` | `500 ms` (lặp) | Xu vàng xoay khi cộng/trừ tiền, thu thuê |
| `sparkle.png` | `32×8` | `8×8` | 4 | `12 fps` | `330 ms` (1 lần / lặp) | Tia lấp lánh quanh ô mua, ra đôi, trúng thưởng |
| `dust.png` | `64×8` | `16×8` | 4 | `12 fps` | `330 ms` (`forwards`) | Bụi bung 2 bên dưới chân quân khi đáp xuống ô |

### Mẫu CSS chạy dải hoạt ảnh (tôn trọng `prefers-reduced-motion`)

```css
.fx-dice-roll {
  width: calc(16 * var(--px));
  height: calc(16 * var(--px));
  background: url("../../assets/ui/fx/dice-roll.png") 0 0 / 600% 100% no-repeat;
  image-rendering: pixelated;
  animation: fx-strip-6 0.4s steps(6) infinite;
}
@keyframes fx-strip-6 {
  from { background-position-x: 0%; }
  to   { background-position-x: 100%; }
}
```

## 2. Con dấu pixel tiếng Việt (viền đỏ son, hơi nghiêng)

| File | Chữ trên dấu | Kích thước | Số khung | FPS | Gợi ý dùng |
|---|---|---|---|---|---|
| `stamp-bought.png` | **ĐÃ MUA** | `48×21` | 1 | — | Đóng dấu khi vừa mua đất (nảy scale `1.4 → 1` trong `220 ms`) |
| `stamp-transfer.png` | **SANG TÊN** | `59×22` | 1 | — | Đóng dấu khi chuyển nhượng / đấu giá xong |
| `stamp-bankrupt.png` | **PHÁ SẢN** | `53×22` | 1 | — | Đóng dấu khi người chơi phá sản (kèm rung mạnh) |
| `stamp-double.png` | **ĐÔI!** | `33×21` | 1 | — | Bật lên giữa bàn khi tung xúc xắc ra đôi |
| `stamp-monopoly.png` | **MUA ĐỦ KHU!** | `85×22` | 1 | — | Bật lên kèm `sparkle.png` khi sở hữu đủ một quận |

## 3. Mặt sau 3 bộ thẻ (`96×128`)

| File | Bộ thẻ | Vùng đất | Kích thước | Số khung | Ghi chú |
|---|---|---|---|---|---|
| `card-back-vanmenh.png` | Vận mệnh | Dải đất (`vietnam`) | `96×128` | 1 | Nền đỏ son `--accent`, viền vàng mai `--accent-2`, huy hiệu chữ thập/mặt trời |
| `card-back-cauhoi.png` | Câu hỏi | Phố Giấy (`classic`) | `96×128` | 1 | Nền cam đất nung `--card`, viền vàng nắng, dấu `?` nổi 3D |
| `card-back-hangxom.png` | Hàng xóm | Phố Giấy (`classic`) | `96×128` | 1 | Nền xanh ngọc `--util`, viền xanh trời `--accent-2`, ngôi nhà mái đỏ |

## 4. Khung 9 ô hàng người chơi đang tới lượt (`border-image`)

| File (Dải đất / Phố Giấy) | Kích thước | `border-image-slice` | `border-image-width` gợi ý (`--px`) | Công dụng |
|---|---|---|---|---|
| `frame-active.png` / `frame-active-classic.png` | `24×24` | `6 6 8 6 fill` | `calc(6*var(--px)) calc(6*var(--px)) calc(8*var(--px)) calc(6*var(--px))` | Khung nổi bật cho hàng người chơi đang tới lượt (viền vàng mai cho Dải đất, xanh trời cho Phố Giấy, bóng cứng đáy 2px) |

## 5. Sprite công trường & cải tạo (`assets/ui/fx/build/`) — A14

Dải hoạt ảnh pixel xếp ngang cho hiệu ứng xây nhà, nâng cấp khách sạn và cải tạo nhà (bảng màu A1/A10, viền 1px `--ink`, mọi file `390 B – 2,16 KB < 8 KB`):

| File | Kích thước tổng | Kích thước 1 khung | Số khung | FPS gợi ý | Chu kỳ gợi ý | Công dụng |
|---|---|---|---|---|---|---|
| `build/scaffold.png` | `128×48` | `32×48` | 4 | `8 fps` | `500 ms` (`forwards`) | Giàn giáo tre dựng dần 3 tầng + cờ đỏ khi đang xây |
| `build/hammer.png` | `64×16` | `16×16` | 4 | `12 fps` | `330 ms` (lặp) | Búa gõ lấy đà → bổ xuống → va chạm → nảy lên |
| `build/sparks.png` | `64×16` | `16×16` | 4 | `14 fps` | `285 ms` (`forwards`) | Tia lửa bung tại điểm búa đập |
| `build/dust-big.png` | `288×24` | `48×24` | 6 | `12 fps` | `500 ms` (`forwards`) | Bụi lớn tung 2 bên khi xây xong hoặc khối nhà đáp xuống |
| `build/paint.png` | `120×24` | `24×24` | 5 | `12 fps` | `420 ms` (`forwards`) | Chổi sơn cán đỏ quét vệt sơn vàng mai chữ Z khi **cải tạo** |
| `build/shine.png` | `64×16` | `16×16` | 4 | `10 fps` | `400 ms` (lặp / 1 lần) | Tia sao lấp lánh "nhà mới" sau khi cải tạo xong |
| `build/crane.png` | `288×64` | `48×64` | 6 | `8 fps` | `750 ms` (`forwards`) | Cần cẩu tháp mini thả khối nhà/khách sạn xuống ô + nhả móc |

## 6. Ảnh kiểm tra

- A10 Tổng hợp sprite hiệu ứng: ![Tổng hợp sprite hiệu ứng A10 phóng ×4](../check/a10-fx.png)
- A14 Sprite công trường & cải tạo (×4): ![Sprite công trường A14 phóng ×4](check/a14-build-fx.png)
- A14 So sánh nhà 1–4 & khách sạn gốc vs đã cải tạo: ![Nhà đã cải tạo A14](check/a14-houses-renovated.png)
