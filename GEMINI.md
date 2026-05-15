## RTK (Reliable Task Kit)

**Trình tối ưu hóa Token:** Dự án đã được cấu hình để sử dụng `rtk` làm CLI proxy.
- **Mục đích:** Giảm 60-90% token consumption bằng cách lọc output của các lệnh shell (git, npm, ls, v.v.).
- **Sử dụng:** AI Agent sẽ tự động sử dụng `rtk` thông qua hook. Nếu chạy thủ công, hãy dùng `rtk <lệnh>`.
- **Ngoại lệ:** Đối với các lệnh chạy ngầm (long-running) như `npm run dev` hoặc `npm run worker`, chúng đã được cấu hình loại trừ (`exclude_commands`) trong global config của `rtk` để đảm bảo có thể chạy nền và không bị mất logs.
- **Tùy chỉnh:** Nếu cần chạy một lệnh native mà không muốn rtk can thiệp, hãy dùng:
  - `rtk run "<lệnh>"`: Chạy lệnh trực tiếp qua shell, bỏ qua mọi filter.
  - Thêm lệnh vào `exclude_commands` trong file cấu hình rtk (`~/.config/rtk/config.toml` hoặc tương đương trên OS) để tự động bỏ qua vĩnh viễn.
- **Thống kê:** Chạy `rtk gain` để xem lượng token đã tiết kiệm được.

## Zalo Integration & Tracking

1. **Self-Message Tracking:**
   - Luôn bật `selfListen: true` trong cấu hình `Zalo` client để bắt được tin nhắn gửi đi từ các thiết bị khác.
   - Khi xử lý event `message`, sử dụng `isSelf` để phân loại:
     - `isSelf: true` -> `direction: OUTBOUND`, `senderType: CS`.
     - `isSelf: false` -> `direction: INBOUND`, `senderType: CUSTOMER`.

2. **Contact & Conversation Management:**
   - Nếu nhận tin nhắn từ một `zaloUserId` chưa có trong hệ thống, tự động tạo contact với tên tạm thời là `Unknown Zalo User` (hoặc tra cứu profile từ API nếu có thể).
   - Ưu tiên gộp danh bạ (Merge) khi có thông tin số điện thoại trùng khớp để tránh nhân bản dữ liệu.

## Coding Principles

1. **Component Reusability (DRY Principle):**
   - Ưu tiên tách và tái sử dụng component thay vì copy-paste code (ví dụ: Empty State, Card, Form Field).
   - Nếu thấy code JSX bị lặp lại, BẮT BUỘC phải gom lại thành shared component trong `src/components/`.

2. **Clean Code & Strict Linting:**
   - **KHÔNG dùng `any`:** Luôn khai báo type rõ ràng. Nếu gặp type phức tạp, hãy định nghĩa interface.
   - **KHÔNG để biến thừa:** Xóa ngay các import hoặc biến không sử dụng.
   - **Mandatory Check:** Sau mỗi task, BẮT BUỘC chạy `npm run lint` và `npm run build` để đảm bảo code không có lỗi logic và chuẩn style. Nếu có lỗi lint, phải fix triệt để trước khi báo cáo hoàn thành.

<!-- code-review-graph MCP tools -->
## MCP Tools: code-review-graph

**IMPORTANT: This project has a knowledge graph. ALWAYS use the
code-review-graph MCP tools BEFORE using Grep/Glob/Read to explore
the codebase.** The graph is faster, cheaper (fewer tokens), and gives
you structural context (callers, dependents, test coverage) that file
scanning cannot.

### When to use graph tools FIRST

- **Exploring code**: `semantic_search_nodes` or `query_graph` instead of Grep
- **Understanding impact**: `get_impact_radius` instead of manually tracing imports
- **Code review**: `detect_changes` + `get_review_context` instead of reading entire files
- **Finding relationships**: `query_graph` with callers_of/callees_of/imports_of/tests_for
- **Architecture questions**: `get_architecture_overview` + `list_communities`

Fall back to Grep/Glob/Read **only** when the graph doesn't cover what you need.

### Key Tools

| Tool | Use when |
| ------ | ---------- |
| `detect_changes` | Reviewing code changes — gives risk-scored analysis |
| `get_review_context` | Need source snippets for review — token-efficient |
| `get_impact_radius` | Understanding blast radius of a change |
| `get_affected_flows` | Finding which execution paths are impacted |
| `query_graph` | Tracing callers, callees, imports, tests, dependencies |
| `semantic_search_nodes` | Finding functions/classes by name or keyword |
| `get_architecture_overview` | Understanding high-level codebase structure |
| `refactor_tool` | Planning renames, finding dead code |

### Workflow

1. The graph auto-updates on file changes (via hooks).
2. Use `detect_changes` for code review.
3. Use `get_affected_flows` to understand impact.
4. Use `query_graph` pattern="tests_for" to check coverage.
