# Nguồn art chế độ "Xóm lạ" (`assets/xomla/`)

Mọi ảnh PNG trong `assets/xomla/` đều do dự án tự vẽ ở kích thước gốc, không dùng ảnh của tác giả bên ngoài hay moodboard.

## A9 · Art chế độ Xóm lạ (2026-11-28)
- **Công cụ:** Python 3 + Pillow (vẽ từng pixel bằng mảng RGBA và lưới ký tự, không khử răng cưa, nền trong suốt, xuất PNG tối ưu).
- **Bảng màu:** Lấy trực tiếp từ `design/themes/palettes.md` (A1) cùng các sắc độ sáng/tối của chính màu đó (≤ 4 sắc độ mỗi vật thể), viền ngoài 1px màu `--ink` (`#1F1A2E` cho Dải đất, `#1B263B` cho Phố Giấy).
- **Phạm vi:**
  - `assets/xomla/fog/`: 6 file sương mù cho 2 vùng đất (`fog-tile-h`, `fog-tile-v`, `fog-clear` 3 khung 96×32, và bản `-classic`).
  - `assets/xomla/baucua/`: 6 linh vật 32×32 (`nai`, `bau`, `ga`, `ca`, `cua`, `tom`), 6 mặt xúc xắc 16×16 (`die-*`), và 4 chiếu 3×2 (`mat`, `mat-classic`, `mat-empty`, `mat-empty-classic`).
  - `assets/xomla/`: `envelope-closed.png` (24×24), `envelope-open.png` (24×24), `market-scale.png` (32×32).
  - `assets/xomla/icons/`: 6 icon 16×16 (`festival`, `prestige`, `fund`, `charter`, `explore`, `choose-move`).
  - `assets/xomla/check/xomla-all.png`: ảnh kiểm tra phóng ×4 nearest-neighbor (chiếu ×3).

## A12 · Art hội làng cho bố cục 3D (2026-12-02)
- **Công cụ:** Python 3 + Pillow (dựng thủ công từng pixel ở kích thước gốc, viền ngoài 1px `--ink`, không khử răng cưa, nền trong suốt, nén PNG tối ưu — mọi file `< 8 KB`).
- **Bảng màu:** Giữ nguyên bảng màu A1 (`design/themes/palettes.md`) và A9.
- **Phạm vi:**
  - `assets/xomla/baucua/`: nâng cấp chiếu bầu cua 3D nhẹ `192×120` nhìn chéo khớp bàn `go` (`mat.png`, `mat-classic.png`, `mat-empty.png`, `mat-empty-classic.png`), bát sứ men lam úp `bowl.png` (`48×36`, có bản sao tại `assets/xomla/bowl.png`), và dải 6 khung hột bầu cua lăn `dice-roll.png` (`96×16`, mỗi khung `16×16`).
  - `assets/xomla/`: dải phong bì mở 4 khung `envelope-open-anim.png` (`96×24`, mỗi khung `24×24`), dải cái cân nghiêng 5 khung `market-scale-anim.png` (`160×32`, mỗi khung `32×32`, từ lệch trái mạnh → cân bằng → lệch phải mạnh).
  - `assets/xomla/market/`: 12 món hàng chợ `32×32` (`bo-rau`, `con-ga`, `noi-dong`, `buong-chuoi`, `bao-gao`, `non-la`, `xe-dap`, `am-tra`, `chieu-coi`, `thung-trung`, `ca-chep`, `doi-dep`).
  - `assets/xomla/check/`: ảnh kiểm tra phóng ×4 nearest-neighbor (`a12-baucua.png`, `a12-anims.png`, `a12-market.png`).

## A13 · Huy hiệu uy tín, danh hiệu cuối ván và banner vòng cuối (2026-12-02)
- **Công cụ:** Python 3 + Pillow (vẽ từng pixel ở kích thước gốc, viền ngoài 1px `--ink`, không khử răng cưa, nền trong suốt, nén PNG tối ưu — mọi file `< 1,1 KB`).
- **Bảng màu:** Giữ nguyên bảng màu A1 (`design/themes/palettes.md`).
- **Phạm vi:**
  - `assets/xomla/badges/`: 5 bậc huy hiệu uy tín `32×32` (`rep-1.png` … `rep-5.png`).
  - `assets/xomla/titles/`: 4 danh hiệu cuối ván `32×32` khớp `content/xomla.json` (`landlord.png`, `detective.png`, `gambler.png`, `trapper.png`).
  - `assets/xomla/banner-final.png`: banner pixel `"VÒNG 12 — VÒNG CUỐI"` kích thước `192×32` (`≤ 200 px` ở `×1`).
  - `assets/xomla/check/a13-badges-titles.png`: ảnh kiểm tra phóng ×4 nearest-neighbor.

## A19 · Art lệ làng (2026-12-07)
- **Công cụ:** Python 3 + Pillow (vẽ từng pixel ở kích thước gốc, không khử răng cưa, nền trong suốt, nén PNG tối ưu — mọi file `283 B – 1,85 KB < 4 KB`).
- **Bảng màu:** Giữ nguyên bảng màu A1 (`design/themes/palettes.md`), hướng sáng trên–trái, viền ngoài 1px `--ink` `#1B263B`.
- **Phạm vi (`assets/xomla/customs/`):**
  - Hũ quỹ đình 4 bậc `32×32`: `fund-0.png` (rỗng, 528 B), `fund-1.png` (vài đồng, 692 B), `fund-2.png` (lưng, 735 B), `fund-3.png` (đầy tràn, 907 B) + đồng xu xoay 4 khung `fund-coin.png` (`32×8`, 4× `8×8`, 283 B).
  - Sổ tay, hương ước & banner: `notebook.png` (`32×32`, bìa giấy dó khâu chỉ đỏ kèm bút lông, 589 B), `charter.png` (`96×64`, cuộn hương ước vùng chữ an toàn `72×40` tại `x=12..83, y=12..51`, 899 B), `banner.png` (`192×32`, dải băng sơn son thếp vàng chừa trái `32×32` cho icon, 600 B).
  - 2 con dấu động 4 khung (to → đập → nảy → nằm yên): `stamp-ok.png` (`384×40`, 4× `96×40`, dấu đỏ `"TRÌNH LÀNG ĐÚNG"`, 1 852 B), `stamp-wrong.png` (`256×40`, 4× `64×40`, dấu xám `"SAI"`, 1 363 B).
  - 8 icon lệ làng `32×32` vẽ theo ý tên lệ (không gợi điều kiện): `si_dien.png` (gương soi cổ, 615 B), `khao_lang.png` (mâm cỗ làng, 693 B), `toi_lua_tat_den.png` (đèn dầu, 621 B), `dat_lanh_chim_dau.png` (chim đậu cành hoa, 718 B), `bao_phuong.png` (chiêng/cồng phường, 716 B), `trau_cham.png` (chú trâu nước, 665 B), `phep_vua.png` (ấn vua vàng tua đỏ, 535 B), `to_truong.png` (sổ tổ trưởng sao vàng, 480 B).
  - `assets/xomla/check/a19.png`: ảnh kiểm tra phóng ×4 nearest-neighbor đủ 18 file + bản `1×` + minh họa vùng an toàn `charter` và demo icon `banner`.
