# Phase 0: Planning

> **Goal:** Design rõ ràng, spec được approve, phases + tasks sẵn sàng trước khi code.
> **Output:** Design doc trong `docs/specs/` + phases + tasks
> **Status:** ✅ Done

---

## Definition of Done
- [x] Có ít nhất 1 file trong `docs/specs/`
- [x] `docs/IMPLEMENTATION_PLAN.md` đã viết (plan tổng)
- [x] `AGENTS.md` đã điền Stack + Folder Structure
- [x] `tasks/layer-0-todo.md` có tasks cho Layer 0
- [x] User đã approve spec

---

<HARD-GATE>
KHÔNG viết code, KHÔNG scaffold, KHÔNG implement cho đến khi:
1. Design spec đã viết vào docs/specs/
2. User đã approve spec
3. Phases + tasks đã tạo
</HARD-GATE>

---

## Checklist (làm theo thứ tự)

- [x] 1. Đọc `docs/BRIEF.md` — nắm ý tưởng ban đầu
- [x] 1b. Đọc `docs/SPECIFICATIONS.md` → chi tiết requirements
- [x] 2. Clarify requirements (5 câu hỏi, user chọn approach)
- [x] 3. Propose 2-3 approaches + recommend (monolith vs separated)
- [x] 4. User chọn approach (Next.js monolith + zca-js)
- [x] 5. Present design: Architecture, Data Model, API, Worker, Zalo Service
- [x] 6. Viết design spec → `docs/specs/2026-05-13-zalo-cs-monitoring-design.md`
- [x] 7. Tạo ADRs → `docs/decisions/001-tech-stack.md`, `002-zalo-api-approach.md`
- [x] 8. Self-review spec (no TBDs, no conflicts)
- [x] 9. User review + approve
- [x] 10. Viết `docs/IMPLEMENTATION_PLAN.md` — plan tổng 3 phases
- [x] 11. Chia phases → `docs/phases/phase-1.md`, `phase-2.md`, `phase-3.md`
- [x] 12. Phân tích dependency Phase 1 → chia 5 Layers
- [x] 13. Tạo `tasks/layer-0-todo.md` → `layer-4-todo.md`
- [x] 14. Update `AGENTS.md`: Stack, Folder Structure, Current Phase = 1
- [x] 15. Update `docs/ARCHITECTURE.md` — điền đầy đủ
- [ ] 16. Commit: `docs: complete Phase 0 planning`

---

## Phase Template (dùng cho Phase 1-N)

Khi tạo phases mới, dùng format này:

```markdown
# Phase [N]: [Tên Phase]

> **Goal:** [Mục tiêu cụ thể]
> **Status:** ⬜ Todo | 🔄 In Progress | ✅ Done

## Definition of Done
- [ ] [Criteria cụ thể]
- [ ] Tests pass

## Tasks
| ID | Task | Status | Commit |
|----|------|--------|--------|
| N.1 | [task] | ⬜ | - |
| N.2 | [task] | ⬜ | - |

## Dependencies
- [Phase trước phải hoàn thành]

## Notes
[Ghi chú kỹ thuật]
```

---

## Key Rules

- Hỏi **từng câu một** — không hỏi nhiều cùng lúc
- Ưu tiên **multiple choice** khi có thể
- **2-3 approaches** trước khi chốt
- Confirm **từng section** trước khi tiếp
- **KHÔNG code** cho đến khi spec approved
- Số phases **tuỳ project** — không cứng
