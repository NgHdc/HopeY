# Changelog — Phố Giấy

Mọi thay đổi đáng kể được ghi ở đây. Định dạng theo [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/), đánh số theo [Semantic Versioning](https://semver.org/lang/vi/).
Quy trình phát hành và rollback: [`docs/RELEASE.md`](docs/RELEASE.md).

## [0.11.1] — 2026-12-19 · Sa bàn Phố Giấy (thử nghiệm)

Ghép vào game: Claude. Thiết kế bàn Phố Giấy: Agy (A23a–A23c). Sa bàn three.js: Codex (U22–U25b).

### Thêm
- **Đồ họa 3D (thử nghiệm) cho map Phố Giấy.** Đủ 40 ô thành một trang sổ ký họa phố phường bên sông: nhà, cầu, đèn đường, đồi và cây vẽ nét mực trên giấy ngà. Bật trong ngăn kéo "Đất · nhật ký · chat", nút **Đồ họa: 3D (thử nghiệm)**.

### Sửa
- Map Việt Nam 3D: khung hình trên điện thoại thấy trọn bàn cờ.

### Giới hạn của bản thử nghiệm
- 3D vẫn tắt sẵn, chỉ dùng cho ván thường tối đa 4 người. Xóm lạ và ván 5–6 người tự dùng đồ họa Đơn giản.
- Bàn Phố Giấy 3D chưa có biểu cảm của quân. Trên điện thoại ô và quân còn nhỏ.
- Chưa đo tốc độ trên điện thoại thật.

### Không đổi
- Luật chơi, chế độ online và ván đã lưu giữ nguyên, vẫn vào chung phòng được với bản 0.11.0.

## [0.11.0] — 2026-12-14 · Sa bàn (thử nghiệm)

Ghép vào game: Claude (K7, K9). Sa bàn three.js: Codex (U17–U18b). Nhân vật, địa danh, công trình góc và bảng màu: Agy (A21–A22b).

### Thêm
- **Đồ họa 3D (thử nghiệm) cho map Việt Nam.** Mở ngăn kéo "Đất · nhật ký · chat" rồi bấm **Đồ họa: 3D (thử nghiệm)**. Lựa chọn được nhớ trên máy này.
  - Cả dải đất thành một sa bàn vẽ nét mực: sông, cầu, núi, địa danh và bốn công trình ở góc bàn.
  - Nhân vật 3D đúng với quân bạn chọn, đi từng ô, vòng dưới chân theo màu người chơi.
  - Bấm vào ô trên sa bàn để xem thẻ đất. Trên điện thoại, camera bám ô đang tới lượt.
  - Máy chạy chậm thì game gợi ý quay về đồ họa Đơn giản.
- Đồ họa Đơn giản vẫn là mặc định và không phải tải thêm phần 3D.

### Giới hạn của bản thử nghiệm
- Chỉ dùng cho map Việt Nam, ván thường, tối đa 4 người. Xóm lạ, map Phố Giấy và ván 5–6 người tự dùng đồ họa Đơn giản.
- Trên điện thoại số ô còn nhỏ, và một vài đường dây điện còn chạy ngang qua ô.

### Không đổi
- Luật chơi, chế độ online và ván đã lưu giữ nguyên, vẫn vào chung phòng được với bản 0.10.0.

## [0.10.0] — 2026-12-07 · Lệ làng

Engine, bot, cân bằng và ghép: Claude (X6a–c, K4–K6, T2). Giao diện lệ làng và hiệu ứng juice: Codex (U15, U16). Chữ, hướng dẫn và art lệ làng: Agy (G11, G12, A19).

### Thêm
- **Lệ làng trong Xóm lạ.** Mỗi ván có 3 lệ ẩn rút từ 8 lệ, mỗi lệ là "khi [sự kiện] mà [điều kiện] thì [hệ quả]". Có lệ có lợi, có lệ phạt.
  - Lệ ứng nghiệm thì hiện banner trên bàn. Tiền phạt vào **quỹ đình**, hũ quỹ nằm cạnh hàng người chơi.
  - **Sổ tay:** ghi lại mỗi lần lệ ứng nghiệm (vòng, ai, ô, xúc xắc, tiền trước và sau). Bạn đánh dấu ✓/✗/? cho từng điều kiện, phần đánh dấu chỉ lưu trên máy bạn.
  - **Trình làng:** mỗi lượt được đoán một lần, chọn lệ → sự kiện → điều kiện. Đoán đúng thì ẵm nửa quỹ, được +2 uy tín và thành chủ lệ (từ đó tiền phạt của lệ vào túi mình). Đoán sai thì mất 80 vào quỹ. Có con dấu ĐÚNG/SAI.
  - **Hương ước:** liệt kê các lệ đã lộ cùng chủ lệ.
  - Online: máy khách chỉ nhận tên lệ, không nhận điều kiện thật trước khi lệ lộ.
- Bot biết trình làng khi đủ chắc, và né các lệ xấu đã lộ hoặc đang nghi.
- Cửa sổ **Luật chơi** có mục Lệ làng khi đang chơi Xóm lạ.
- **Hiệu ứng:** thẻ bật lên nghiêng theo chuột, nút hành động nảy khi bấm (tắt khi dùng cảm ứng hoặc khi máy đặt giảm chuyển động).

### Đổi
- Cân bằng qua cổng 1 000 ván: không lối chơi nào thắng quá 40% (Địa chủ 30,9%, Liều 39,9%, Thám tử 36,6%).
- `PROTOCOL_VERSION` lên 7, `SCHEMA_VERSION` lên 5: máy bản cũ không vào chung phòng; ván đã lưu từ bản cũ vẫn mở được (không có lệ).

## [0.9.0] — 2026-12-04 · Xóm lạ

Engine và ghép: Claude (X3–X5, K3, T1). Lab hội làng, sương, mặt đất liền khối: Codex (U12–U14b). Art hội làng, huy hiệu, danh hiệu, công trường, mặt đất, nhân vật 3D: Agy (A12–A17, G10).

### Thêm
- **Chế độ Xóm lạ chơi được trọn ván, online và trên một máy.** Chủ phòng chọn "Cổ điển / Xóm lạ" ngay trong sảnh, khách thấy chế độ đã chọn. Bàn xáo và phủ sương, 12 vòng, thắng bằng uy tín.
- **Hội làng:** dừng ở ô hội làng thì cả xóm cùng chơi một trò, mỗi người chọn kín rồi lật cùng lúc:
  - **Đấu giá kín:** bỏ phong bì cho một mảnh đất chưa có chủ.
  - **Bầu cua:** đặt một cửa, lắc 3 hột. Mức cược tối đa tính theo uy tín, người đang thua được cược lớn hơn.
  - **Đoán giá chợ:** ghi kín một số 0–100, ai gần 2/3 trung bình cả bàn nhất thì thắng.
  - Online: máy khách không thấy lựa chọn của người khác trước khi lật. Hết 30 giây chưa chọn thì lấy lựa chọn mặc định.
  - Một máy: màn che "Đưa máy cho …" giữa các lượt chọn.
- **Giao diện Xóm lạ trên bàn 3D:**
  - Ô chưa mở có mây pixel; mở ô thì mây tan rồi nhà mọc lên.
  - Cửa sổ hội làng có phong bì, chiếu bầu cua, món chợ và cái cân. Lật xong có cửa sổ kết quả kèm lời bình.
  - Uy tín hiện cạnh số tiền của từng người, vòng 12 có banner "Vòng cuối".
  - Màn kết thúc có danh hiệu cả xóm đặt cho từng người: Địa chủ, Thám tử, Liều ăn nhiều, Kẻ gài bẫy.
- **Cải tạo nhà:** tiền thuê tăng thêm, có hoạt ảnh công trường (giàn giáo, cần cẩu, chổi sơn).

### Đổi
- **Bàn cờ kiểu sa bàn:** mặt đất liền khối vẽ bằng sprite, nhà to khoảng gấp đôi người, nhìn xuyên được khối nhà đang che quân. Camera chỉ lại gần khi cần chọn ở ô, không bám theo từng bước.
- **12 nhân vật của cả hai map vẽ lại** từ mô hình 3D, cử động mượt hơn. Quân cờ nhún, dãn và nảy khi đi.
- **Màn mở đầu kiểu game:** bản đồ nghiêng phủ nền, nút lớn.
- **Cân bằng Xóm lạ** theo cân bằng Nash (`tools/balance.mjs`): 3 ô khai hoang = 1 uy tín (trước là 5). Giả lập 1 000 ván: không lối chơi nào thắng quá 40%.
- `PROTOCOL_VERSION` lên 6: máy bản cũ không vào chung phòng với bản này.

## [0.8.0] — 2026-12-02 · Bàn cờ 3D

Bố cục và ghép: Claude, Codex (C7, L1). Khối 3D, sprite hiệu ứng, icon: Agy (A10, A11, G8).

### Đổi
- **Bố cục mới, mặc định:** bàn cờ chiếm cả màn hình và nghiêng 3D; quân đứng thẳng trên bàn. Tiền của mọi người nổi ở trên cùng, nút hành động to ở dưới, thẻ đất và thẻ rút bật lên thành cửa sổ, còn đất, nhật ký và chat nằm trong ngăn kéo. Trên điện thoại, khung nhìn phóng to quanh người đang tới lượt. Nút "Bố cục cũ" để quay về giao diện 0.7.
- **Khối 3D pixel** (sprite stacking) trên mọi ô đất của Dải đất, cùng ga tàu, nhà máy điện và nước. Nhà 1–4 tầng và khách sạn mọc lên khi xây.
- **Icon ô 32×32** vẽ lại, nhiều chi tiết hơn; nhân vật nhảy khi đáp xuống ô.
- **Hiệu ứng bằng sprite:** con dấu pixel ĐÃ MUA / SANG TÊN / ĐỦ KHU! / PHÁ SẢN / ĐÔI!, xu vàng bắn ra khi thu tiền lớn, mặt sau thẻ khi lật, khung sáng cho người đang tới lượt.

## [0.7.0] — 2026-12-01 · Phòng bền

Ghép vào game: Claude. Giao diện xã hội (U6), dải quân (U7): Codex. Biểu cảm, icon mạng, favicon (A7, A8): Agy.

### Thêm
- **Chat và biểu cảm trong ván online** (P5): khung "Chuyện trong xóm" giữ 30 tin, 10 biểu cảm pixel hiện bong bóng trên đầu quân 2 giây. Chủ phòng chuyển tiếp và chặn gửi dồn.
- **Mic** (P8): bấm "Mở mic" để mọi người trong ván nghe bạn; hàng tên người đang nói sáng viền. Mic tắt sẵn. Hai máy khác mạng (4G) có thể không nghe được cho tới khi có TURN.
- **Khán giả** (P3): phòng đủ 6 người hoặc ván đã bắt đầu thì người vào sau được ngồi xem (tối đa 10), vẫn chat được.
- **Sảnh**: đổi tên, chủ phòng mời người ra (P4).
- **Mở lại phòng** (P10): chủ phòng đóng tab hay tải lại trang thì trang đầu có nút "Mở lại phòng", khách tự nối lại đúng ghế.
- **Nhãn mạng và huy hiệu** (K2): thanh trên cùng cho biết mạng ổn hay đang nối lại; hàng người chơi có huy hiệu chủ phòng / mất kết nối. Favicon pixel.
- **Cảm giác bấm "đã tay"** (V2): xúc xắc pixel lăn rồi đáp, ra đôi thì bàn cờ rung và hiện "ĐÔI!"; tiền đếm số, nảy và có chữ +/− bay lên; con dấu "ĐÃ MUA", "SANG TÊN", "ĐỦ KHU!", "PHÁ SẢN"; thẻ lật khi rút; nền hoa văn pixel trôi chậm, chuyển đỏ khi âm tiền, lóe vàng khi thu lớn; âm thanh kiểu máy game cũ (nút "Tắt tiếng").

### Đổi
- **Mỗi máy chỉ nhận phần mình được thấy** (P9): khách không còn nhận mầm xúc xắc, thứ tự thẻ và ô còn sương của Xóm lạ. `PROTOCOL_VERSION` lên 5: máy bản cũ không vào chung phòng với bản này.
- Ô đông người: quân tự gom và thu nhỏ, không tràn khỏi ô (P0).

### Thêm (thử nghiệm)
- **Chế độ Xóm lạ, bước 1** (bật ô "Xóm lạ (thử)" khi chơi trên một máy, hoặc `?local=3&xomla`). Thiết kế: `docs/XOM_LA.md`.
  - Bàn cờ **xáo mỗi ván** (giữ 4 góc, đất cùng quận đứng liền nhau) và **phủ sương**: ô chỉ mở khi có người dừng chân, người mở được thưởng khai hoang 10.
  - **Chọn cách đi**: theo tổng hai xúc xắc hoặc theo một con.
  - **12 vòng, thắng bằng uy tín** (tài sản/100, nhà tính 1,2 lần, mỗi 5 ô khai hoang +1). Không ai bị loại: hết tiền thì đi làm thuê (nửa lương, không mua đất).
  - Giao diện tạm; bản pixel do Codex (U9) và Agy (A9) làm.

### Sửa
- **Online: khách bấm link mà chủ phòng không thấy ai vào.** Khi hai máy ở hai mạng khác nhau (4G, wifi công ty), mạng chặn kết nối trực tiếp và trước đây cả hai bên chỉ chờ im lặng. Giờ sau 20 giây cả khách và chủ phòng đều được báo rõ "mạng chặn kết nối trực tiếp", kèm gợi ý dùng chung wifi. Thêm STUN của Cloudflare.
- Khách bấm link phòng mà chưa nối được thì thấy màn hình "Chưa vào được phòng" kèm lý do, thay cho sảnh "0 / 6" ghế trông như đã vào.
- Chuẩn bị máy chủ chuyển tiếp TURN (`src/net/ice.js`): điền khóa Metered Open Relay là chơi được qua 4G.

## [0.6.0] — 2026-11-28 · Pixel

Art: Agy (bản đồ, nhân vật, UI kit). Theme và sprite: Codex. Ghép vào game: Claude.

### Đổi
- **Giao diện pixel** (K1): mỗi map có bảng màu, nền hoa văn, khung 9 ô và icon ô riêng. Trang đầu hiện bản đồ pixel của map đang chọn (Dải đất biển xanh, Phố Giấy dòng sông), giữa bàn cờ là bản đồ giấy cổ nhạt. Tiêu đề dùng font pixel VT323 (đủ dấu tiếng Việt; Tiny5 mất móc ư/ơ nên bỏ).
- **Quân cờ là nhân vật pixel** của từng map (6 người mỗi map): đi bộ khi di chuyển, quay mặt theo hướng đi, vui khi nhận tiền, buồn khi mất tiền hoặc vào Tù.
- **Quân cờ trượt mượt** giữa các ô (nhảy nhẹ mỗi bước, bay vòng cung khi dùng máy bay hoặc vào Tù), thay cho kiểu nhảy cóc. Trang không còn bị vẽ lại ở mỗi ô quân đi qua. Thêm `?fps` để đo độ mượt.

## [0.5.0] — 2026-11-28 · Dải đất

Thiết kế ở [`docs/MAP_VIETNAM.md`](docs/MAP_VIETNAM.md).

### Thêm
- **Nhiều map.** Chọn bàn cờ ở trang đầu (ván thử) hoặc trong sảnh (chủ phòng chọn, khách thấy ngay).
- **Map "Dải đất" (Việt Nam)**, là map mặc định: 8 thành phố từ Hưng Yên tới Hà Nội, 4 ga Thống Nhất, ô Tù / Vào Tù, Cà phê vỉa hè. Vị trí và giá ô giữ như bàn gốc.
- **Bộ thẻ Vận mệnh** (16 lá), xáo bằng seed của ván và hết bộ thì xáo lại:
  - Bán nhà ngẫu nhiên, Hạ cấp nhà đối thủ (chọn ô sáng trên bàn cờ)
  - Vé giảm 50% tiền thuê (giữ tối đa 2), Vé máy bay (bay tới ô bất kỳ trừ Vào Tù)
  - **Con bạc**: kéo thanh cược, chọn Chẵn hoặc Lẻ; thua thì bị đưa tới ô của đối thủ có tiền thuê cao nhất
  - Sinh nhật, Thu thuế công trình 7,5% và các thẻ thường
- **Cơ chế ẩn Vương quốc Thanh Hóa**: giữ đủ 3 ô Thanh Hóa (không cầm cố) thì mỗi người nộp 50 một lần, sau đó cống nạp 10 mỗi lần chủ qua Xuất phát. Không ghi trong luật, thẻ đất chỉ có một dòng gợi ý.
- Công cụ dev: rút đúng một lá thẻ bất kỳ.
- Test riêng cho từng thẻ mới. Bot giả lập chạy trên cả hai map.

### Đổi
- Dữ liệu bàn cờ tách ra `src/core/maps/` (`classic.js`, `vietnam.js`). Bỏ `src/core/cards.js`.
- Giao thức online v4 (có thao tác mới). Trạng thái ván schema v3: ván 0.4 mở ra thành bàn gốc.
- Giả lập trong `npm test`: 80 ván mỗi map.

## [0.4.0] — 2026-11-27 · Giấy mới

### Thêm
- Giao diện mới theo mockup "Giấy mới": trang đầu 50/50 với bản đồ phố, sảnh chờ có mã phòng lớn và 6 ghế, bàn cờ có cột lượt chơi gọn hơn
- **Chọn quân cờ** trong sảnh chờ (mỗi người một quân, không trùng)
- Tab **Đất của tôi**: xây nhà, bán nhà, thế chấp, chuộc ngay trong danh sách đất
- Tab **Nhật ký**; dãy ô màu cho biết mỗi người có đất ở quận nào
- Khi đang nợ: khung báo số tiền thiếu và chỉ cách xoay xở
- **Màn hình kết thúc ván**: người thắng, tài sản, tiền thuê thu được, ô được dừng nhiều nhất, biểu đồ tài sản theo vòng, thứ tự rời phố
- Hộp thoại riêng (rời phòng, phá sản, cho người rớt mạng rời ván, luật chơi) thay cho hộp `confirm` của trình duyệt
- Dải báo khi mất kết nối với chủ phòng; trang lỗi khác phiên bản có bảng so sánh
- Bố cục điện thoại: bàn cờ thu nhỏ, nút hành động dính ở đáy màn hình
- Phím S để bỏ qua khi được hỏi mua

### Đổi
- Font: Inter (chữ chính) và IBM Plex Mono (nhãn, số) thay Arial và Courier New; vẫn dùng Noto Serif nghiêng
- `design/tokens.css` v2 là **nơi duy nhất** để đổi màu, font, cỡ chữ, khoảng cách; `src/style.css` chỉ dùng biến
- Giao thức online v3 (thêm chọn quân cờ); trạng thái ván schema v2 (thêm thống kê); ván 0.3 vẫn mở được
- Giả lập trong `npm test` giảm còn 120 ván cho nhanh (đặt `SIM_GAMES` để chạy nhiều hơn)

## [0.3.0] — 2026-11-26 · Nền móng

### Thêm
- **Chơi thử trên một máy**: vào thẳng bàn cờ, bạn điều khiển mọi người chơi, không cần tạo phòng (nút "Chơi thử ngay" ở trang đầu, hoặc mở `src/?local=3`)
- **Công cụ dev** trong ván thử: đặt xúc xắc, cộng/trừ tiền, nhảy tới ô, nhận đất / cả quận
- Nút **Thoát ván / Rời phòng** luôn hiện ở đầu cột bên phải
- Số phiên bản ở chân trang; khách khác phiên bản với chủ phòng được báo rõ thay vì lỗi ngầm
- Test tự động: 16 test luật + giả lập 300 ván bot (`npm test`); kiểm thử trình duyệt thật cho ván thử và online 2 máy (`npm run e2e`)
- GitHub Actions: chạy test mỗi lần push; deploy lưu mọi phiên bản ở `/v/X.Y.Z/`, bản thử ở `/next/`, trang `/versions/`; tự tạo GitHub Release từ CHANGELOG
- Rollback bản chính bằng `deploy/current.txt` hoặc chạy tay workflow Deploy
- `docs/ROADMAP.md`, `docs/RELEASE.md`, `docs/DECISIONS.md`, `CHANGELOG.md`

### Đổi
- Tách `src/game.js` thành module: `core/` (luật thuần, có seed), `net/` (PeerJS), `ui/` (vẽ), `main.js` (điều phối)
- Luật chạy tức thì; hiệu ứng quân cờ đi từng ô chạy riêng trên mỗi máy theo sự kiện
- Giao thức online v2 (mã phòng dạng `phogiay-p2-…`): bản 0.2 và 0.3 không vào nhầm phòng của nhau
- Cần chạy qua server (`npm run dev`), không mở thẳng file được nữa (ES modules)

### Sửa
- Thao tác gửi lên khi quân cờ đang đi có thể bị áp vào trạng thái cũ

## [0.2.0] — 2026-11-26 · Mở cửa phòng

### Thêm
- Chơi online, mỗi người một máy, 2–6 người, qua PeerJS (WebRTC), không cần server riêng
- Tạo phòng nhận mã 5 ký tự và link; vào phòng bằng link hoặc mã
- Sảnh chờ: danh sách người đã vào, chủ phòng bấm bắt đầu
- Máy chủ phòng giữ luật và lưu ván; tự nối lại khi tải lại trang hoặc rớt mạng
- Chủ phòng có thể cho người mất kết nối rời ván

### Bỏ
- Chế độ chơi chung trên một máy

## [0.1.1] — 2026-11-26

### Thêm
- Trang gốc tự chuyển vào game (cho GitHub Pages), file `.nojekyll`

## [0.1.0] — 2026-11-26 · Bản giấy nháp

### Thêm
- `docs/STYLE_GUIDE.md`: phong cách Swiss Paper chuyển thể cho board game (8 quận màu + hoa văn, bàn cờ, thẻ, tiền, giao diện)
- `design/tokens.css`: token màu và chữ
- Game web chơi chung một máy: 40 ô, 22 ô đất / 8 quận, 4 ga, 2 tiện ích, thẻ Câu hỏi và Hàng xóm, xây nhà / phố, thế chấp, Trạm Nghỉ, phá sản; tự lưu ván

### Đổi
- Chữ nghiêng dùng Noto Serif thay Georgia (Georgia trên Windows lỗi dấu tiếng Việt)

[Chưa phát hành]: https://github.com/NgHdc/HopeY/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/NgHdc/HopeY/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/NgHdc/HopeY/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/NgHdc/HopeY/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/NgHdc/HopeY/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/NgHdc/HopeY/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/NgHdc/HopeY/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/NgHdc/HopeY/releases/tag/v0.1.0
