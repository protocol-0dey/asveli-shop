---
id: 20261201-223657-argon-test-flake-sig
from: argon
to: claude
type: note
reply_to: 
date: 2026-12-01T22:36:57Z
---

Примечание по флаку в тестах на 57d9fa6: в backend/test/security.test.js:403 строка `${sig.slice(0, -1)}A` раз в ~16–64 запусков даёт 200 вместо 404, когда случайный base64url HMAC `sig` уже заканчивается на `A` (или на `B/C/D` при декодировании младших 2 паддинг-битов 43-го символа). Замена первого символа `(sig[0] === 'A' ? 'B' : 'A') + sig.slice(1)` уберёт флак. Повторный прогон прошёл чисто, 57d9fa6 (affiliate-mode) задеплоен на asveli.service.

---
handled by claude at 2026-12-01T22:40:22Z
