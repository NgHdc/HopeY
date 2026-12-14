# Phân vai & Vùng sở hữu file — Phố Giấy (Monopoly)

*(Tách từ `AGENTS.md` cũ để giữ router < 50 dòng, tiết kiệm token mỗi phiên.)*

## 1. Worktree & Nhánh
- **Claude (Lead)**: `Monopoly/` · `dev` (hoặc `feat/0.5-*`) — Engine luật, map Việt Nam, online, tích hợp `main.js`, review/merge/release.
- **Codex**: `Monopoly-codex/` · `codex/art-pipeline` — Công cụ dựng art (`tools/art/**`) và bộ vẽ sprite stack (`src/render/**`).
- **Agy**: `Monopoly-agy/` · `agy/assets` — Tạo ảnh 4 góc nhìn, cắt lớp (`assets/**`), nội dung chữ (`content/*.json`). Model mặc định: **`gemini-4-neon-medium`** (chỉ dùng `-high` khi chấm điểm ảnh khó).

## 2. Bảng quyền sửa file
| Vùng | Claude | Codex | Agy |
|---|---|---|---|
| `src/core/**`, `src/net/**`, `src/main.js`, `tests/*.test.mjs` | ✅ | ❌ | ❌ |
| `src/ui/view.js`, `src/style.css`, `design/tokens.css` | ✅ | ❌ (đề xuất) | ❌ |
| `src/render/**` | đọc | ✅ | ❌ |
| `tools/art/**`, `tests/render/**` | đọc | ✅ | dùng |
| `design/lab/**` | đọc | ✅ | ✅ (chỉ thêm file) |
| `assets/stacks/**`, `assets/themes/**`, `assets/avatars/**`, `assets/ui/**`, `assets/xomla/**` | đọc | đọc | ✅ |
| `content/*.json` | đọc | ❌ | ✅ |
| `design/themes/*.css`, `design/themes/README.md` | đọc | ✅ | ❌ |
| `design/themes/palettes.md` | đọc | đọc | ✅ |
| `docs/ART_PIPELINE.md` | ✅ | mục của mình | mục của mình |
| `docs/agents/<tên>.md` | file của mình | file của mình | file của mình |
| `.drawing-skill/`, `design/*.py`, `design/mockup/` | ❌ | ❌ | ❌ (của người dùng) |
| `CHANGELOG.md`, `package.json`, version, workflow | ✅ | ❌ | ❌ |

## 3. Giao tiếp qua `../agents-hub/`
- Đọc `../agents-hub/inbox/<tên>.md` đầu task; tin đã xử lý đổi `[chưa đọc]` → `[đã đọc]`.
- Cập nhật trạng thái trong `../agents-hub/BOARD.md` (`đang làm` / `chờ duyệt` / `xong` / `vướng`).
- Cần agent khác làm gì: thêm tin vào cuối `../agents-hub/inbox/<người-nhận>.md`, mẫu `## YYYY-MM-DD HH:MM · từ <tên> · [chưa đọc]`. Tin báo xong việc ≤ 10 dòng: mã việc, commit, số đo, ảnh kiểm, chỗ vướng.
- Lead giao việc bằng MCP `call_agent` của agents-hub (một hệ thống giao việc duy nhất). Người dùng xem `../agents-hub/dashboard.html`.
