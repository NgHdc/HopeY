# Kế hoạch bản 0.9.0 · Xóm lạ

> Viết 2026-12-02, sau khi phát hành 0.8.0 · Bàn cờ 3D. Phiên Claude mới đọc file này trước tiên (xem prompt ở cuối).
> Thiết kế chế độ: `docs/XOM_LA.md` (đã chốt phần lớn). Lộ trình chung: `docs/ROADMAP.md`.


## ✅ ĐÃ PHÁT HÀNH 0.9.0 (2026-12-04, tag `v0.9.0`, `main` = `9ec2751`, live đã xác nhận)
Người dùng đã chơi thử xong. Việc tiếp theo: lập kế hoạch 0.10.0 (lệ làng X6, màu quận A18 chờ chốt, ghép U10 thẻ nghiêng, P7 TURN). File này cần viết lại cho 0.10.0.

## Tình trạng 2026-12-04 (phiên 3)
- Đã merge vào dev (`5730bd6`, đã push): A17 đủ 12/12 nhân vật (Phố Giấy phần 2 `5f5d5d1`), U10 lab thẻ nghiêng + nút nảy (`4c1297e`, chưa ghép vào game), A18 kiểm màu quận cho mù màu (`assets/check/a18-*.png`, đề xuất hex trong `docs/agents/agy.md`, **chưa áp dụng, chờ người dùng chốt ở 0.10.0**). Codex/Agy không còn việc mở.
- agy-fast (plugin Antigravity) đã cài, tắt tự cập nhật; đo A17: 30 → 19 lượt gọi mô hình (−37%), giữ lại.
- **Việc duy nhất còn lại cho 0.9.0:** người dùng chơi thử `/next/` trên 2 máy (1 điện thoại), chế độ Xóm lạ. Người dùng báo ổn → R9: APP_VERSION 0.9.0 (version.js + package.json), ngày cho CHANGELOG, merge main theo `docs/RELEASE.md` §4, tag `v0.9.0`, push.
- Worktree Agy có `image.png` chưa commit, không phải của mình, đừng đụng.

## Tình trạng 2026-12-03 (phiên 2, đọc đầu phiên mới)
- Xong trên dev: **X5** (`a8b2378`: chủ phòng chọn Cổ điển / Xóm lạ trong sảnh, màn che chuyền máy khi chọn kín một máy), **K3** (`79f584f`: mây sương U13 + tan/mọc, bảng hội làng có art A12 + cửa sổ lật kết quả, uy tín trên chip, banner vòng cuối, danh hiệu cuối ván `xlTitles`), **T1** (e2e bố cục 3D: ngăn kéo, con dấu, xây nhà + khối 3D, thẻ bật lên, khung nhìn điện thoại). Đã chụp kiểm bàn sa bàn 1440/390.
- `npm test` 113/113, render 15/15, `npm run e2e` xanh (có Xóm lạ online 1 chủ + 2 khách).
- Còn lại trước khi phát hành: A17 6 nhân vật Phố Giấy (Agy, không chặn release); **chơi thử `/next/` với 2 máy thật (1 điện thoại)** — cổng 6; R9 (PROTOCOL 6, hỏi người dùng trước).
- Agent Codex/Agy hay hết token: giao từng phần nhỏ, kiểm `git status` worktree của họ (hay làm xong mà chưa commit).

## 1. Đang ở đâu

| Thứ | Trạng thái |
|---|---|
| Bản chính | **0.8.0** (tag `v0.8.0`, `main` = `0c152f5`), live ở https://nghdc.github.io/HopeY/ |
| `dev` | = 0.8.0 + `tools/serve.py` (server dev nhiều luồng) + kế hoạch này |
| Bố cục | **"go" là mặc định**: bàn toàn màn nghiêng 3D (`src/go.css`, `goHtml` trong `view.js`, `camera()` trong `main.js`), khối 3D pixel (`src/render/objects.js` của Codex). "Bố cục cũ" vẫn có |
| Hướng art | **Pixel + sprite stacking 3D + "juice" kiểu Balatro** (chỉ học nguyên tắc). Hướng "đêm xổ số" đã gác lại. Hiệu ứng: `src/ui/fx.js`, `src/fx.css`, sprite `assets/ui/fx/` |
| Xóm lạ đã có | X1 (bàn xáo + sương, mở ô khi dừng), X2 (chọn cách đi, 12 vòng uy tín, đi làm thuê). Chơi thử: `?local=3&xomla`. P9 đã giấu ô sương với máy khách |
| Art Xóm lạ đã có (trên dev) | A9 (`assets/xomla/`: mây sương, bầu cua, phong bì, cái cân, 6 icon), G7 (`content/xomla.json`: lời 3 trò, 12 câu mở ô, 4 danh hiệu, 8 lệ), G3a + G8 (khối 3D 22 ô Dải đất), U9 (lab `design/lab/xomla.html`) |
| Chờ người dùng | P7 TURN (khóa Metered), P2 chuyển chủ phòng (hoãn), tên chế độ, có đổi tên hiển thị "Phố Giấy" → "HopeY" không |

## 2. Mục tiêu 0.9.0

**Chơi được trọn một ván Xóm lạ 12 vòng, online và một máy, trên bố cục 3D mới**, có 3 trò hội làng. Lệ làng (X6) để 0.9.x sau buổi chơi thử đầu tiên.

**Xong khi (cổng phát hành):**
1. Ván 12 vòng 3–4 người dưới 40 phút (đo bằng bot + một buổi chơi thật).
2. Giả lập 1 000 ván: không kiểu bot nào thắng quá 40%, mỗi ván mở trung bình ≥ 60% số ô.
3. Ba trò hội làng chạy online: lựa chọn kín, máy khách không thấy lựa chọn của người khác trước khi lật (P9 `viewFor` phải giấu).
4. Bật Xóm lạ trong sảnh online; khách vào giữa chừng thành khán giả.
5. `npm test`, `node --test tests/render/*.test.mjs`, `npm run e2e` xanh; thêm e2e cho Xóm lạ online.
6. Chơi thử trên `/next/` với ít nhất 2 máy thật (một máy điện thoại).

## 3. Việc, theo thứ tự

### Claude (engine: `src/core`, `src/net`, `main.js`, `view.js`, `style.css`, `go.css`)

| Mã | Việc | Chi tiết | Tiêu chí xong |
|---|---|---|---|
| **X3a** ✅ | Phase lựa chọn kín (chung) | `S.phase = 'secret'`, `S.fest = { kind, seats, picks: {seat: value}, picked, data, done, result }` (`S.secret` đã dùng cho bí mật của map). Ô hội làng = 3 ô thẻ xen kẽ của map (`S.xl.fests`). Hết giờ: chủ phòng gửi `fest-default` với `HOST_SEAT`. Action `{type:'pick', value}` từ mỗi ghế; đủ người thì lật (`reveal`) và áp kết quả. `viewFor` giấu `picks` của người khác (chỉ hiện "đã chọn"). Bot chọn ngay. Hết giờ (online, 30 s) thì chọn mặc định. | test luật: lật đúng khi đủ, giấu ở `viewFor`, người rời phòng không làm kẹt |
| **X3b** ✅ | Đấu giá kín | Dừng ô hội làng → mọi người đặt phong bì giá cho một mảnh đất chưa chủ; giá cao nhất mua, hòa thì người gần lượt nhất. Không ai đặt → đất về làng. | test + lời trong `content/xomla.json` (`festivals.auction`) |
| **X3c** ✅ | Bầu cua | Mỗi người đặt 1 cửa (6 mặt A9), lắc 3 hột (rng có seed), trả 1:1 mỗi mặt trùng; mức cược giới hạn theo uy tín (XOM_LA I.3). | test phân phối + giới hạn cược |
| **X3d** ✅ | Đoán giá chợ | Theo `XOM_LA.md` phần B (khác bản nháp đầu của kế hoạch này): mỗi người ghi kín số 0–100, gần **2/3 trung bình** cả bàn nhất thắng 100, trùng thì chia. Món hàng (A12/G10) chỉ để trang trí. | test |
| **X4** ✅ | Bot 4 kiểu + cân bằng bằng lý thuyết trò chơi | `src/core/bots.js`; `tools/balance.mjs`: payoff 15 tổ hợp 4 người × 3 chiến lược, replicator dynamics tìm cân bằng Nash. Phát hiện: luật cũ (5 ô khai hoang/1 uy tín) có cân bằng thuần 'cả xóm chơi Liều' (thể thức người nhất ăn hết thưởng cho rủi ro). Đổi thành **3 ô/1 uy tín** → cân bằng hỗn hợp Địa chủ ~79% / Thám tử ~21%, Liều 24,1% tại cân bằng (cả ba ≈ 25%). Cổng 1 000 ván (SIM=1): Địa chủ 33,3%, Liều 37,9%, Thám tử 34,2%, Ngẫu nhiên 8,9%; 19 phút/ván; mở 89% ô | cổng 2 ✅ |
| **X5** ✅ | Công tắc chế độ | Sảnh online: chủ phòng chọn "Cổ điển / Xóm lạ" (gửi qua `lobby`), khách thấy. Một máy: màn hình chuyền máy giữa các lượt khi có lựa chọn kín (che màn, "Đưa máy cho Minh"). | e2e: mở phòng Xóm lạ, 2 khách vào, chơi tới hội làng |
| **K3** ✅ | Ghép giao diện Xóm lạ vào bố cục 3D | Từ lab U9 + A9: ô sương = mây pixel trên bàn nghiêng, mở ô thì mây tan (`fog-clear.png`) và khối 3D G3a/G8 "mọc"; bảng uy tín 12 vòng trong HUD trên cùng; 3 trò hội làng là cửa sổ bật lên (phong bì, chiếu bầu cua, cái cân); màn kết thúc có danh hiệu (G7 `titles`) | ảnh 1440 + 390, không lộ ô sương |
| **T1** ✅ | E2E cho bố cục 3D + hiệu ứng | Kiểm: ngăn kéo mở/đóng, thẻ bật lên khi rút, khung nhìn điện thoại đổi khi tới lượt, con dấu "ĐÃ MUA" xuất hiện, khối 3D có ở ô vừa xây | e2e xanh |
| **R9** | Phát hành 0.9.0 | CHANGELOG, `APP_VERSION`, `PROTOCOL_VERSION` lên 6 (tin `secret`/`pick`/chế độ sảnh), merge `main`, tag | `docs/RELEASE.md` mục 4 |

### Codex (`src/render/**`, `design/**`, `tools/art/**`, `tests/render/**`; được quyền tạm trên `src/go.css` + `goHtml` khi Claude giao)

| Mã | Việc |
|---|---|
| **U12** | Lab `design/lab/festival.html`: 3 cửa sổ hội làng theo bố cục go (phong bì kín → lật, chiếu bầu cua + 3 hột lắc bằng `dice-roll`, cái cân đoán giá), trạng thái "đã chọn / đang chờ", đếm ngược 30 s, cỡ 1440 + 390 |
| **U13** | Sương trên bàn 3D: mây pixel phủ ô (không lộ quận/giá), hiệu ứng tan + khối 3D mọc, trong `src/render/objects.js` (`fogHtml(tile)`) |
| **U10** (còn lại) | Thẻ nghiêng theo chuột, nút nảy — làm sau cùng nếu còn thời gian |

### Agy (`assets/**`, `content/*.json`)

| Mã | Việc |
|---|---|
| **G9** | Khối 3D cho map Phố Giấy (`classic`) — G8 mới làm Dải đất |
| **A12** | Art hội làng cho bố cục go: chiếu bầu cua lớn (3D nhẹ), lồng/bát lắc, 3 hột lăn 6 khung, phong bì mở 4 khung, cái cân nghiêng 5 khung, vẽ món hàng cho "đoán giá chợ" (12 món: bó rau, con gà, nồi đồng…) |
| **A13** | Huy hiệu uy tín và 4 danh hiệu cuối ván (pixel 32×32), banner "VÒNG 12 — VÒNG CUỐI" |
| **G10** | Lời bình hội làng thêm (mỗi trò 6 câu thắng/thua theo ngữ cảnh) và 12 món chợ + giá gốc vào `content/xomla.json` |

### Thứ tự gợi ý
1. Claude **X3a** (nền cho cả 3 trò) ‖ Agy **A12** ‖ Codex **U12** (dùng ô tạm).
2. Claude **X3b–d** ‖ Agy **G10**, **A13** ‖ Codex **U13**.
3. Claude **X4** (cân bằng; chỉnh số trong `rules.js`) → **X5**.
4. Claude **K3** ghép mọi thứ, **T1** e2e. Agy **G9** song song.
5. Chơi thử `/next/` 2 máy → sửa → **R9**.

## 4. Rủi ro và lưu ý
- **Chủ phòng biết hết** (XOM_LA I.9): host giữ `truth`, nên lựa chọn kín vẫn lộ với người làm chủ phòng nếu họ mở DevTools. Chấp nhận cho 0.9; ghi rõ trong luật. Giải pháp thật là máy chủ phòng (P2/Giai đoạn B).
- **Online qua 4G** vẫn có thể không nối được cho tới khi có TURN (P7). Mic cũng vậy.
- **Server dev:** dùng `npm run dev` (giờ là `tools/serve.py`, nhiều luồng, hàng đợi 256). `python -m http.server` cũ từ chối kết nối khi bố cục 3D tải nhiều ảnh, làm e2e báo "trang không tải được".
- **Hub agent:** `call_agent` chỉ chạy một agent một lúc và hay báo lỗi `.trim is not a function` ở cuối dù agent đã làm xong — luôn kiểm tra `git log` của worktree thay vì tin thông báo.
- **Merge:** nhánh `codex/*`, `agy/*` chỉ merge vào `dev` khi người dùng đồng ý; `main` chỉ qua phát hành.
- Máy hay thiếu RAM: không tự bật server dev cổng 5173 mà không hỏi; server tạm cổng 5180 bật/tắt trong lúc test là được.

## 5. Prompt cho phiên Claude mới

Dán nguyên khối dưới đây vào phiên mới (thư mục `Monopoly`):

```
Đọc CLAUDE.md rồi docs/NEXT_RELEASE.md (kế hoạch bản 0.9.0 · Xóm lạ). Sau đó đọc ../agents-hub/inbox/claude.md, ../agents-hub/BOARD.md và git status/git log của ../Monopoly-codex và ../Monopoly-agy.

Việc của bạn:
1. Ghi các việc mới của Codex (U12, U13) và Agy (A12, A13, G9, G10) vào ../agents-hub/tasks/codex.md và tasks/agy.md thành mục "Đợt 6", thêm dòng vào BOARD.md, nhắn hộp thư từng agent. Gọi Agy trước (A12), Codex sau (U12) bằng call_agent — hub chỉ chạy một agent một lúc; thông báo lỗi ".trim is not a function" không có nghĩa là agent hỏng, hãy xem git log của worktree.
2. Tự làm X3a (phase lựa chọn kín) trước, có test trong tests/xomla.test.mjs, rồi X3b–d, X4, X5, K3, T1 theo thứ tự trong kế hoạch.
3. Báo tiến độ ngắn sau mỗi việc. Hỏi tôi trước khi merge nhánh agent vào dev và trước khi phát hành lên main.
Trả lời bằng tiếng Việt.
```
