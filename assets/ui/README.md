# UI kit pixel (`assets/ui/`) — A5

Bộ khung 9 ô (`border-image`) và 23 icon 16×16 pixel art vẽ ở độ phân giải gốc (không khử răng cưa, nền trong suốt, mọi PNG < 1 KB). Màu lấy trực tiếp từ `design/themes/palettes.md`.

## 1. Khung 9 ô (`border-image`)

Mọi ảnh dùng `image-rendering: pixelated; border-image-repeat: stretch;`.
Mặc định (không hậu tố) dùng bảng màu **Dải đất (`vietnam`)**; các file có hậu tố `-classic.png` dùng bảng màu **Phố Giấy (`classic`)**.

| File (Dải đất / Phố Giấy) | Kích thước gốc | `border-image-slice` | `border-image-width` gợi ý (`--px`) | Công dụng |
|---|---|---|---|---|
| `frame-panel.png` / `frame-panel-classic.png` | 24×24 | `6 6 8 6 fill` | `calc(6*var(--px)) calc(6*var(--px)) calc(8*var(--px)) calc(6*var(--px))` | Bảng, cột bên, khu trung tâm (`--surface-2`) |
| `frame-card.png` / `frame-card-classic.png` | 24×24 | `6 6 8 6 fill` | `calc(6*var(--px)) calc(6*var(--px)) calc(8*var(--px)) calc(6*var(--px))` | Thẻ đất, thẻ Vận mệnh, hộp thoại (`--surface`) |
| `frame-tile.png` / `frame-tile-classic.png` | 16×16 | `4 fill` | `calc(4 * var(--px))` | Ô bàn cờ gọn sắc nét (`--surface`) |
| `btn.png` / `btn-classic.png` | 24×24 | `6 6 8 6 fill` | `calc(6*var(--px)) calc(6*var(--px)) calc(8*var(--px)) calc(6*var(--px))` | Nút phụ (`--accent-2`), bóng cứng đáy 2px |
| `btn-press.png` / `btn-press-classic.png` | 24×24 | `6 6 8 6 fill` | `calc(6*var(--px)) calc(6*var(--px)) calc(8*var(--px)) calc(6*var(--px))` | Trạng thái nhấn của `btn` (lún xuống 2px gốc) |
| `btn-primary.png` / `btn-primary-classic.png` | 24×24 | `6 6 8 6 fill` | `calc(6*var(--px)) calc(6*var(--px)) calc(8*var(--px)) calc(6*var(--px))` | Nút chính CTA (`--accent`), chữ `#FFFFFF` |
| `btn-primary-press.png` / `btn-primary-press-classic.png` | 24×24 | `6 6 8 6 fill` | `calc(6*var(--px)) calc(6*var(--px)) calc(8*var(--px)) calc(6*var(--px))` | Trạng thái nhấn của `btn-primary` (lún xuống 2px gốc) |
| `input.png` / `input-classic.png` | 24×24 | `5 fill` | `calc(5 * var(--px))` | Ô nhập chữ chìm nhẹ, ruột `#FFFFFF` |
| `bubble.png` / `bubble-classic.png` | 24×28 | `6 6 10 6 fill` | `calc(6*var(--px)) calc(6*var(--px)) calc(10*var(--px)) calc(6*var(--px))` | Khung bong bóng chat 9 ô có đuôi chỉ xuống (A7); kèm đuôi rời `bubble-tail.png` / `bubble-tail-classic.png` (`9×6`) nếu muốn đuôi giữ nguyên kích thước khi bong bóng rộng |

### Mẫu CSS dùng nhanh trong `components.css` (U3p)

```css
.px-btn-primary {
  border-style: solid;
  border-color: transparent;
  border-width: calc(6 * var(--px)) calc(6 * var(--px)) calc(8 * var(--px)) calc(6 * var(--px));
  border-image: url("../../assets/ui/btn-primary.png") 6 6 8 6 fill / 1 / 0 stretch;
  image-rendering: pixelated;
  color: #FFFFFF;
}
.px-btn-primary:active {
  border-image-source: url("../../assets/ui/btn-primary-press.png");
  /* chữ bên trong dịch xuống calc(2 * var(--px)) để khớp mặt nút lún */
}
```

## 2. Icon ô 32×32 & Icon nhỏ 16×16 (`assets/ui/icons/`)

Phóng nguyên bội kèm `image-rendering: pixelated`.
- **13 icon ô & công trình đã nâng cấp lên `32×32` ở A11** (3 tông sáng–giữa–tối, cùng hướng sáng trên trái, giữ nguyên tên file cũ): `start.png`, `jail.png`, `go-jail.png`, `park.png`, `station.png`, `util-power.png`, `util-water.png`, `tax.png`, `card-v.png`, `card-q.png`, `card-h.png`, `house.png`, `hotel.png`.
- **Icon nhỏ `16×16`:** `coin.png`, `dice-1.png`…`dice-6.png`, `ticket.png`, `plane.png`, `warn.png`, và bộ trạng thái/mic A8 (`net-ok.png`, `net-wait.png` 32×16 2 khung, `net-lost.png`, `host.png`, `watch.png`, `mic-on.png`, `mic-off.png`, `speaking.png` 32×16 2 khung).

| Nhóm | File |
|---|---|
| Ô đặc biệt & bộ thẻ | `station.png`, `util-power.png`, `util-water.png`, `tax.png`, `card-v.png`, `card-q.png`, `card-h.png` |
| 4 ô góc | `start.png`, `jail.png`, `go-jail.png`, `park.png` |
| Công trình & tiền | `house.png`, `hotel.png`, `coin.png` |
| Xúc xắc 1–6 | `dice-1.png`, `dice-2.png`, `dice-3.png`, `dice-4.png`, `dice-5.png`, `dice-6.png` |
| Vé, hành động, cảnh báo | `ticket.png`, `plane.png`, `warn.png` |
| Trạng thái, vai trò & mic (A8) | `net-ok.png`, `net-wait.png` (32×16, 2 khung), `net-lost.png`, `host.png`, `watch.png`, `mic-on.png`, `mic-off.png`, `speaking.png` (32×16, 2 khung) |

## 2b. Favicon pixel (A8)

- `assets/ui/favicon-32.png` (32×32) và `assets/ui/favicon-16.png` (16×16, vẽ tay riêng từng pixel, không thu nhỏ từ 32×32): huy hiệu ngôi nhà Phố Giấy mái đỏ son `--accent`, cửa sổ vàng `--accent-2`, viền mực `--ink`, đọc rõ cả nền tab sáng lẫn tối.

## 2c. 10 Biểu cảm chat 16×16 (`assets/ui/emotes/` — A7)

Danh sách đầy đủ khai báo trong `assets/ui/emotes/emotes.json` (`id`, `name`, `file`):
`wave.png` (Vẫy tay), `smile.png` (Cười), `laugh.png` (Cười lớn), `sad.png` (Buồn), `angry.png` (Giận), `heart.png` (Tim), `wow.png` (Ngạc nhiên), `expensive.png` (Đắt quá!), `thanks.png` (Cảm ơn), `sleep.png` (Ngủ).

## 2d. Sprite hiệu ứng pixel (`assets/ui/fx/` — A10)

Xem chi tiết kích thước, số khung, FPS và `border-image-slice` trong `assets/ui/fx/README.md`:
- Dải hoạt ảnh: `dice-roll.png` (96×16, 6 khung), `coin-spin.png` (72×12, 6 khung), `sparkle.png` (32×8, 4 khung), `dust.png` (64×8, 4 khung).
- 5 con dấu tiếng Việt: `stamp-bought.png`, `stamp-transfer.png`, `stamp-bankrupt.png`, `stamp-double.png`, `stamp-monopoly.png`.
- 3 mặt sau thẻ 96×128: `card-back-vanmenh.png`, `card-back-cauhoi.png`, `card-back-hangxom.png`.
- Khung 9 ô hàng đang tới lượt 24×24: `frame-active.png`, `frame-active-classic.png`.

## 3. Bảng màu sử dụng (trích `design/themes/palettes.md`)

- **Dải đất (`vietnam`, mặc định):** mực `#1F1A2E`, nền thẻ `#FFFFFF`, nền bảng `#FFE8B0` (sáng `#FFF6DC`, bóng `#E5C272`), nút chính `#C93420` (sáng `#F0664A`, bóng `#8F1D10`), nút phụ `#F5B71A` (sáng `#FFE066`, bóng `#C48708`).
- **Phố Giấy (`-classic`):** mực `#1B263B`, nền thẻ `#FFFFFF`, nền bảng `#E1EDF9` (sáng `#F4F8FD`, bóng `#AFC9E6`), nút chính `#C7461E` (sáng `#F0784C`, bóng `#8A2A0E`), nút phụ `#2570C4` (sáng `#5FA3F0`, bóng `#174C8C`).
- **Icon:** mực `#1F1A2E`, kết hợp màu ô đặc biệt trong `palettes.md` (`--station` `#344678`, `--util` `#177D8C`, `--tax` `#B83B64`, `--card` `#B05206`, `--good` `#1A7D43`, `--accent` `#C93420`, `--accent-2` `#F5B71A`, `--d2` `#1D73B2`).

## 4. Ảnh kiểm tra

![Tổng hợp UI kit pixel phóng ×4](check/ui-kit.png)

![Icon trạng thái, mic và favicon A8 phóng ×4](check/a8-status-mic-favicon.png)

![10 biểu cảm và khung bong bóng A7 phóng ×4](check/a7-emotes-bubble.png)

![Sprite hiệu ứng pixel A10 phóng ×4](check/a10-fx.png)

![So sánh 13 icon ô A11 (16×16 cũ vs 32×32 3 tông mới)](check/a11-icons-before-after.png)
