# ADR-002: Zalo API Approach — Unofficial (zca-js)

## Status
Accepted

## Context
Cần gửi tin Zalo đến danh sách SĐT. 2 options:
- A) Zalo Official API (ZaloOA): Cần Official Account, follower-only, template message phải duyệt.
- B) Unofficial (zca-js): Dùng session login Zalo cá nhân, gửi được bất kỳ SĐT có Zalo.

## Decision
**Dùng zca-js v2** (https://github.com/RFS-ADRENO/zca-js).

### API sẽ dùng:
- `zalo.login({ cookie, imei, userAgent })` — Login bằng cookie
- `api.findUser(phoneNumber)` — Check SĐT có Zalo, lấy uid
- `api.sendMessage(msg, uid, ThreadType.User)` — Gửi tin
- `api.listener.on("message")` — Nhận tin nhắn incoming
- `api.getOwnId()` — Lấy ID account đang login

### Constraints:
- Chỉ **1 web listener/account** — mở Zalo Web browser sẽ kill listener.
- Login cần **cookie + imei + userAgent** — lấy thủ công từ DevTools.
- Unofficial → rủi ro bị ban account.

## Mitigation
- Thiết kế **ZaloAccountManager abstraction layer** — wrap toàn bộ zca-js calls.
- Nếu cần đổi sang Official API sau → chỉ thay implementation của ZaloAccountManager.
- Rate limit + account rotation để giảm rủi ro ban.
- Mã hóa session data (AES-256) khi lưu DB.

## Consequences
- **Good:** Gửi được cho bất kỳ SĐT có Zalo, không cần follower.
- **Good:** Full control: findUser, sendMessage, listen incoming.
- **Bad:** Unofficial, rủi ro bị ban.
- **Bad:** Login thủ công (cookie extraction).
- **Mitigation:** Abstraction layer để dễ swap approach.
