# Lead Reference — Phố Giấy (Claude Code)

*(Tách từ `CLAUDE.md` cũ để không tự động nạp 6 KB tiếng Việt vào mọi phiên.)*

## Chạy & Test
- Server dev: `npm run dev` (`tools/serve.py`, cổng 5173), mở `http://127.0.0.1:5173/src/?local=3&dev`. Máy hay thiếu RAM — không tự bật lại server nếu tắt, hỏi người dùng trước.
- Test gọn (bắt buộc qua wrapper ≤ 8 KB): `bash scripts/check.sh` (`node --test tests/*.test.mjs`).
- E2E: `npm run e2e` (kiểm tra `curl http://127.0.0.1:5173/src/core/version.js` trước).

## Bản đồ code nhanh (`src/`)
- `core/version.js`: `APP_VERSION`, `PROTOCOL_VERSION`, `SCHEMA_VERSION`, `migrate()`.
- `core/board.js`: hằng số (`START_MONEY 1500`, `SALARY 200`, `JAIL 10`, `GO_JAIL 30`), `rentTable`, `P`/`ST`, `groupOf`.
- `core/maps/`: `classic.js`, `vietnam.js` (`terms`, `districts`, `tiles`, `decks`, `hooks`), `index.js` (`MAPS`, `mapOf(S)`).
- `core/rules.js`: `applyAction(state, seat, action) -> {ok, state, events}`, `CHOICE_PHASES`.
- `net/peer.js`: PeerJS (`phogiay-p${PROTOCOL}-` + 5 ký tự).
- `ui/view.js`: hàm dựng chuỗi HTML thuần (UI không tự tính luật).
- `main.js`: app state, render, animation queue, local/host/guest.
- `style.css` + `design/tokens.css`: dùng biến CSS từ `tokens.css`.

## Quy tắc sửa engine & Git/Release
- Luật mới đi vào `rules.js` / `cards.js` (dữ liệu + hàm thuần) + test trong `tests/rules.test.mjs`; bot giả lập phải còn ≥ 40% ván kết thúc.
- Đổi format state → tăng `SCHEMA_VERSION` + viết `migrate()`. Đổi tin nhắn online → tăng `PROTOCOL_VERSION`.
- Nhánh `dev` là nhánh làm việc; `main` là bản phát hành; tag `vX.Y.Z`. Rollback: sửa `deploy/current.txt` thành tag cũ rồi push `main`.
- Chỉ `git add` đúng file sửa (cấm `git add -A`). Không có `gh` CLI (push qua Git Credential Manager).
- Commit kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (hoặc model tương ứng).
- Đầu phiên Lead: kiểm tra `../agents-hub/inbox/claude.md`, `BOARD.md`, và `git status` của `../Monopoly-codex`, `../Monopoly-agy`.
- Việc người dùng tự làm (không lặp lại): thêm collaborator trong GitHub Settings → Collaborators.
- Release: `docs/RELEASE.md`. Mỗi bản xem ở `/v/X.Y.Z/`, bản dev ở `/next/`.
- Cổng 5173 có thể đang phục vụ worktree khác: `curl http://127.0.0.1:5173/src/core/version.js` trước e2e; e2e nhận `BASE_URL`.
- Heredoc dài trong bash hay lỗi: viết script ra scratchpad bằng Write rồi chạy.
- Xem lab của agent qua server dev: chép tạm, không commit, `git restore --source=agy/assets --worktree -- <đường dẫn>`.

## Art (chỉ mở khi cần)
- Công thức thiết kế: `docs/DESIGN_FORMULA.md`. Style hiện hành: `docs/ART_3D.md` mục S.
- Canvas thảo luận: https://claude.ai/artifact/FCTmds2AKdLEdaXujWpThs (đang công khai và có ảnh tác giả khác: nhắc người dùng chuyển về riêng tư). Mockup UI 0.4: https://claude.ai/artifact/XgBsVGfNrQCLjF5zMmkzRf
- Tài liệu khác: `docs/ROADMAP.md`, `docs/DECISIONS.md`, `docs/XOM_LA.md`, `docs/MAP_VIETNAM.md`, `docs/STYLE_GUIDE.md`, `docs/HOSTING.md`, `CHANGELOG.md`.
