# Nguồn asset sprite stacking (`assets/stacks/`)

Mọi ảnh trong thư mục này đều do dự án tự dựng, không lấy từ tác giả bên ngoài hay moodboard.

## G1 · 3 địa danh thử (2026-11-27)

- **Công cụ dựng ảnh gốc 4 góc nhìn (1×4: TRÊN · CẠNH · TRƯỚC · SAU):** Python 3 + Pillow + NumPy (đường (c) trong skill `sprite-stacking`, vẽ trực giao pixel-chính-xác không phối cảnh, nền trắng phẳng `#FFFFFF`).
- **Bộ cắt lớp:** `tools/art/build_stacks.py` (Codex) gọi `views_to_slices.py` (MIT, commit `0cce02e`).
- **Bảng màu:** Lấy gốc từ biến quận trong `design/tokens.css` và hướng dẫn thành phố trong `docs/ART_PIPELINE.md`.

| Asset ID | Địa danh | Kiểu | Bảng màu & cấu trúc |
|---|---|---|---|
| `hn-ho-hoan-kiem-pixel` | Hồ Hoàn Kiếm – Tháp Rùa (Hà Nội) | A · Pixel (32 lát, `spacing=1.0`) | Hồ xanh ngọc `#2E6B6B`/`#3E857D`, cỏ `#567D58`, tường vôi đá cổ `#D1C8B1`, mái đá xám rêu `#7A776C`/`#5F5D54`, chóp đá `#9E9887`. Khối 3 tầng đối xứng. |
| `hn-ho-hoan-kiem-paper` | Hồ Hoàn Kiếm – Tháp Rùa (Hà Nội) | B · Giấy xếp lớp (14 lát, `spacing=2.1`) | Cùng bảng màu đá cổ xám rêu & hồ xanh, thêm vân loang màu nước và sáng mép giấy cắt, 14 lớp dày. |
| `dn-cau-rong-pixel` | Cầu Rồng (Đà Nẵng) | A · Pixel (25 lát, `spacing=1.0`, dùng `parts`) | Xanh biển `#4A85A6`, mặt đường `#6B727B`, dầm/trụ `#BEB6A7`, rồng vàng `#DBA02C`/`#F8D05E`, mắt đỏ `#C74B30`. Ghép 2 phần `-bridge` + `-dragon` giữ rỗng gầm cầu và 3 vòm rồng. |
| `dn-cau-rong-paper` | Cầu Rồng (Đà Nẵng) | B · Giấy xếp lớp (14 lát, `spacing=1.85`, dùng `parts`) | Cùng bảng màu Đà Nẵng + vân màu nước, ghép `-bridge` (7 lát) + `-dragon` (8 lát). |
| `hcm-cho-ben-thanh-pixel` | Chợ Bến Thành (TP.HCM) | A · Pixel (27 lát, `spacing=1.0`, dùng `parts`) | Tường kem `#E0D2B5`, ngói gạch đỏ `#B4472F`, mái hiên xanh ngọc `#2E6B6B`, mặt đồng hồ `#FAF7F0`. Ghép `-hall` + `-tower` để tháp đồng hồ không lem màu lên mái nhà lồng. |
| `hcm-cho-ben-thanh-paper` | Chợ Bến Thành (TP.HCM) | B · Giấy xếp lớp (14 lát, `spacing=2.0`, dùng `parts`) | Cùng bảng màu TP.HCM + vân màu nước, ghép `-hall` (8 lát) + `-tower` (14 lát). |

## G3a · 6 địa danh đợt 1 — Kiểu A · Pixel (2026-11-28)

- **Công cụ dựng ảnh gốc 4 góc nhìn (1×4: TRÊN · CẠNH · TRƯỚC · SAU):** Python 3 + Pillow + NumPy (dựng khối voxel trực giao theo chuẩn `assets/stacks/STYLE.md` rồi chiếu ra 4 hình chiếu 1×4 nền trắng phẳng `#FFFFFF`, không phối cảnh).
- **Bộ cắt lớp:** `python -I tools/art/build_stacks.py --only <id> --bake16` gọi `views_to_slices.py` (MIT, commit `0cce02e`).
- **Bảng màu:** Lấy từ bảng màu 8 thành phố trong `assets/stacks/STYLE.md` (gốc `design/themes/palettes.md`), tôn trọng vật liệu thật của từng công trình.

| Ô | Asset ID | Địa danh | Cấu trúc (`parts`) & bảng màu |
|---|---|---|---|
| 1 | `hy-lang-nom` | Làng Nôm (Hưng Yên) | 3 phần (`-base` sông & trụ cầu + cây nhãn, `-bridge` cầu đá cong lan can, `-gate` cổng tam quan mái ngói rêu). Màu `--d1` `#945228`, tường vôi `#DFD3B8`, rêu `#6C8062`, cây `#567D58`. |
| 3 | `hy-pho-hien-chua-chuong` | Phố Hiến – Chùa Chuông (Hưng Yên) | 2 phần (`-base` sân gạch đỏ + tam quan tầng 1 + 2 cây nhãn, `-upper` gác chuông đồng vàng & mái chồng diêm 4 góc đao cong). Màu gạch `#945228`, tường vôi `#DFD3B8`, ngói `#9E4124`/`#6C8062`. |
| 6 | `th-cau-ham-rong` | Cầu Hàm Rồng (Thanh Hóa ★) | 5 phần (`-river` sông Mã + 2 bờ núi đá xanh + trụ giữa, `-road1`/`-road2` mặt cầu đường ray đỏ tách rời để gầm cầu rỗng, `-arch1`/`-arch2` 2 vòm giàn thép parabol mở đáy rỗng). Màu `--d2` `#1D73B2`, đá xanh `#7A8594`, thép `#555D70`/`#8894AB`. |
| 8 | `th-sam-son-hon-trong-mai` | Sầm Sơn – Hòn Trống Mái (Thanh Hóa ★) | 3 phần (`-base` biển sóng bọt trắng & bệ đá Trường Lệ, `-trong` Hòn Trống cao nhọn chênh vênh, `-mai` Hòn Mái tròn đối diện). Màu biển `#1D73B2`/`#5CA4F0`, đá xanh xám `#7A8594`/`#A0ABB8`, rêu `#567D58`. |
| 9 | `th-thanh-nha-ho` | Thành Nhà Hồ (Thanh Hóa ★) | 2 phần (`-base` nền đất & 4 trụ đá khối lớn mở 3 khe cổng rỗng, `-top` 3 vòm cuốn đá ghép khít + tường thành phủ cỏ xanh). Màu đá xanh `#7A8594`/`#A0ABB8`/`#5B6573`, cỏ `#567D58`. |
| 11 | `ct-cau-can-tho` | Cầu Cần Thơ (Cần Thơ) | 5 phần (`-river` sông Hậu + 2 móng trụ + ghe gỗ nhỏ, `-deck1`/`-deck2` mặt cầu lan can cam & đèn vàng giữ gầm cầu rỗng, `-pylon1`/`-pylon2` 2 tháp chữ A kem xám `#DCD7CC` mở đáy + cánh dây văng). Màu sông `#2E7D8A`, tháp `#DCD7CC`, dây `#9EB8CC`, gỗ `--d3` `#B84C10`, đèn `#F5B71A`. |

## G8 · Khối 3D pixel cho bàn Dải đất + nhà 1–4 + khách sạn + ga/tiện ích (2026-12-01)

- **Công cụ dựng ảnh gốc 4 góc nhìn (1×4: TRÊN · CẠNH · TRƯỚC · SAU):** Python 3 + Pillow + NumPy (dựng khối voxel trực giao theo chuẩn `assets/stacks/STYLE.md`, nền trắng `#FFFFFF`).
- **Bộ cắt lớp:** `python -I tools/art/build_stacks.py --only <id> --bake16`.

### Phần 1 · Nhà ống Việt Nam (`house-1`–`house-4`) & Khách sạn (`hotel`)

| Asset ID | Manifest | Cỡ (`W×L×H`) | Mô tả & bảng màu |
|---|---|---|---|
| `house-1` | `kind: "house", level: 1` | `16×18×12` | Nhà cấp 4 Việt Nam tường vôi vàng kem `#F2E4B8`, cửa gỗ nâu, cửa chớp xanh `#2A7A5B`, mái ngói đỏ `#D9442C`/`#B83220` có bờ nóc trắng. |
| `house-2` | `kind: "house", level: 2` | `16×18×16` | Nhà ống 2 tầng, mái hiên kẻ sọc đỏ–kem tầng 1, ban công lan can sắt & chậu cây tầng 2, mái ngói đỏ. |
| `house-3` | `kind: "house", level: 3` | `16×18×21` | Nhà ống 3 tầng phố cổ, 2 tầng ban công cây xanh, cửa chớp xanh sáng đèn vàng `#F8D05E`, mái ngói đỏ. |
| `house-4` | `kind: "house", level: 4` | `18×18×26` | Nhà ống 4 tầng mặt phố có 2 trụ góc trắng ngà, 3 tầng ban công, cửa sổ xanh lam & đèn ấm, mái ngói đỏ cao. |
| `hotel` | `kind: "house", level: 5` | `22×22×33` | Khách sạn nhiều tầng tách 2 phần (`-body` + `-sign`): sảnh mái đón đỏ–vàng, 4 tầng cửa sổ sáng đèn, mái mansard ngói đỏ, biển hiệu chữ **H** vàng trên nền đỏ son. |

### Phần 2 · Ga tàu (`station`), Điện lực (`util-power`), Nước sạch (`util-water`)

| Asset ID | Manifest | Cỡ (`W×L×H`) | Mô tả & bảng màu |
|---|---|---|---|
| `station` | `kind: "station", tiles: [5,15,25,35]` | `32×28×23` | Ga tàu hỏa Đông Dương tách 2 phần (`-hall` + `-train`): sân ga 3 cửa vòm, đồng hồ sảnh giữa, mái ngói đỏ `#C93420`, đường ray + đoàn tàu Thống Nhất xanh–đỏ `#1D73B2`/`#C93420`. |
| `util-power` | `kind: "util", tile: 12` | `28×28×26` | Trạm Điện lực tách 2 phần (`-station` + `-pylon`): nhà biến áp có biển tia sét vàng `#F5C232`, trụ biến thế, tháp điện cao thế thép `#737E91` có sứ xanh ngọc `#4FC4D4` và đèn đỉnh đỏ. |
| `util-water` | `kind: "util", tile: 28` | `28×28×26` | Nhà máy Nước sạch tách 2 phần (`-base` + `-tank`): bể lọc nước xanh trong `#66D0E8`/`#2E98BA`, nhà bơm và thủy đài tròn cổ điển trắng ngà sọc xanh lam `#1D73B2` mái nón. |

### Phần 3 · 13 địa danh còn thiếu của map `vietnam` (đủ 22/22 ô đất)

| Ô | Asset ID | Địa danh | Cỡ (`W×L×H`) | Cấu trúc (`parts`) & bảng màu |
|---|---|---|---|---|
| 13 | `ct-ben-ninh-kieu` | Bến Ninh Kiều (Cần Thơ) | `36×34×20` | 2 phần (`-dock` sông Hậu + bến kè + cổng chào + đèn sen + cây xanh, `-boat` thuyền du lịch gỗ 2 tầng đèn lồng). Màu `--d3` `#B84C10`, sông `#2E7D8A`, đèn `#F5B71A`. |
| 14 | `ct-cho-noi-cai-rang` | Chợ nổi Cái Răng (Cần Thơ) | `34×34×24` | 2 phần (`-main` sông Hậu + ghe lớn mái lá + cây bẹo cao treo trái cây, `-boat2` ghe trái cây & người đội nón lá). Màu gỗ `#B84C10`, trái cây `#F5B71A`/`#E24A33`/`#4B9648`. |
| 16 | `hue-cau-truong-tien` | Cầu Trường Tiền (Huế) | `18×52×21` | 6 phần (`-river` sông Hương + 2 trụ đá, `-deck1`/`-deck2` mặt cầu giữ gầm rỗng, `-arch1`–`-arch3` 3 vòm thép cong ánh tím mở đáy rỗng). Màu thép `#DCDAD2`, `--d4` `#7F38AD`, sông `#2B7888`. |
| 18 | `hue-chua-thien-mu` | Chùa Thiên Mụ (Huế) | `32×32×36` | 2 phần (`-base` bờ sông Hương + bậc thang + bệ bát giác, `-tower` tháp Phước Duyên 7 tầng gạch đỏ–tím mái vàng hoàng lưu ly `#F0B016`). |
| 19 | `hue-dai-noi-ngo-mon` | Đại Nội – Ngọ Môn (Huế) | `40×30×28` | 2 phần (`-wall` thành đá rêu chữ U 3 cổng + cầu Trung Đạo + hồ Thái Dịch, `-pavilion` Lầu Ngũ Phụng sơn son `#C93420` mái ngói hoàng lưu ly `#F0B016` 2 tầng). |
| 21 | `hp-do-son-cat-ba` | Đồ Sơn – Cát Bà (Hải Phòng) | `34×34×24` | 2 phần (`-bay` vịnh biển `#22509E` + bãi cát vàng + đảo đá vôi Cát Bà phủ rừng xanh, `-peak` đảo nhỏ có hải đăng đỏ–trắng `--d5` `#C72E3E`). |
| 23 | `hp-cang-hai-phong` | Cảng Hải Phòng (Hải Phòng) | `34×32×29` | 2 phần (`-dock` cầu tàu + chồng container nhiều màu + tàu hàng, `-crane` cần cẩu giàn màu đỏ phượng `#C72E3E` vươn cần cẩu container vàng). |
| 24 | `hp-nha-hat-lon` | Nhà hát Lớn (Hải Phòng) | `38×32×26` | 2 phần (`-hall` quảng trường + 2 cây hoa phượng đỏ + mặt tiền vàng kem `#F2E4B8` hàng cột trắng, `-dome` mái vòm xám xanh `#526378` cổ điển). |
| 26 | `dn-ngu-hanh-son` | Ngũ Hành Sơn – Sơn Trà (Đà Nẵng) | `38×36×26` | 2 phần (`-base` biển xanh `#3D7FA6` + bãi cát + 2 đỉnh núi đá cẩm thạch `#D7D0C2`, `-peak` ngọn Thủy Sơn chính có chùa nhỏ mái đỏ–vàng `--d6` `#F0B016`). |
| 29 | `dn-cau-vang` | Cầu Vàng (Đà Nẵng) | `28×46×22` | 4 phần (`-cloud` đồi xanh & mây trắng Bà Nà, `-hand1`/`-hand2` 2 bàn tay đá rêu khổng lồ, `-bridge` dải cầu cong mạ vàng `#F0B016`/`#F8D05E` giữ gầm rỗng). |
| 31 | `hcm-nha-tho-duc-ba` | Nhà thờ Đức Bà (TP.HCM) | `32×40×36` | 3 phần (`-nave` giáo đường gạch đỏ `#B8472F` cửa hoa hồng + công viên `--d7` `#157B52`, `-tower1`/`-tower2` 2 tháp chuông đôi chóp nhọn có thánh giá vàng). |
| 34 | `hcm-landmark-81` | Landmark 81 (TP.HCM) | `33×33×44` | 2 phần (`-base` công viên ven sông Sài Gòn + khối đế TTTM, `-tower` cụm 25 ống kính bó tre giật cấp xanh lam `#4FC4D4`/`#2B78A8`/`#7EE0EC` + đèn đỉnh). |
| 37 | `hn-van-mieu` | Văn Miếu (Hà Nội) | `34×36×26` | 2 phần (`-courtyard` tường bao gạch cổ + giếng Thiên Quang xanh `#2E6B6B` + bia tiến sĩ + 4 trụ Khuê Văn Các, `-khuevan` gác Khuê Văn Các đỏ son `#B83B28` cửa tròn mặt trời vàng). |

## A14 · Bản "đã cải tạo" cho nhà 1–4 & khách sạn (2026-12-02)

- **Công cụ dựng ảnh gốc 4 góc nhìn (1×4):** Python 3 + Pillow + NumPy (khối voxel trực giao cùng kích thước đáy & chiều cao với G8 `house-1..4` & `hotel`, chiếu trực giao nền trắng `#FFFFFF`).
- **Bộ cắt lớp:** `python -I tools/art/build_stacks.py --only <id> --bake16`, mọi file strip/baked `< 16 KB` (`< 60 KB`).

| Asset ID | Manifest | Cỡ (`W×L×H`) | Nâng cấp so với bản gốc |
|---|---|---|---|
| `house-1-renovated` | `kind: "house", level: 1, renovated: true` | `16×18×12` | Sơn mới vàng nắng Hội An `#FCE4A6`/`#FFF4CE`, bờ nóc vàng, biển hiệu đỏ–vàng trên hiên, 2 chậu hoa giấy hồng, 2 đèn lồng đỏ–vàng, hoa leo hông trái. |
| `house-2-renovated` | `kind: "house", level: 2, renovated: true` | `16×18×16` | Sơn mới + mái hiên sọc đỏ–kem, biển hiệu đỏ–vàng, bồn hoa giấy & hoa cúc trên ban công tầng 2, 2 cặp đèn lồng, cửa chớp xanh ngọc sáng. |
| `house-3-renovated` | `kind: "house", level: 3, renovated: true` | `16×18×21` | Sơn mới + trụ góc trắng kem, biển hiệu mặt tiền + biển vẫy đỏ–vàng hông phải, 2 tầng ban công hoa rực rỡ, đèn lồng sáng ấm, hoa giấy leo hông. |
| `house-4-renovated` | `kind: "house", level: 4, renovated: true` | `18×18×26` | Sơn mới + phào chỉ trắng, 3 tầng ban công đầy hoa giấy & hoa cúc, biển hiệu mặt tiền + biển vẫy hông, đèn lồng tầng trệt & tầng thượng. |
| `hotel-renovated` | `kind: "house", level: 5, renovated: true` | `22×22×33` | Tách 2 phần (`-body` + `-sign`): thảm đỏ viền vàng, mái đón VIP + bồn hoa + đèn lồng, 4 trụ góc mạ vàng, bảng đèn dọc hông, hoa mái thượng, biển chữ **H** đỏ–vàng có vương miện & 2 đèn lồng hai bên. |
