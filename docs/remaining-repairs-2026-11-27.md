# Remaining repairs: evidence and limits

## Fixed in this pass
- Attachment sheet could be positioned above the viewport when fixed positioning inherited a transformed/filtered composer ancestor. Reproduced with the actual Composer; moving the sheet to a body portal made Draw clickable at 434×764.
- First-message bridge dropped image URLs and used matching text to infer persistence. Images now remain in the optimistic bridge and only the persisted user-message ID confirms it.
- PNG drawings were re-encoded as lossy JPEGs; image preparation now preserves PNG format.
- Added touch/mouse drawing, five colors, brush width, eraser, undo/redo, reversible clear and PNG attachment.

## Verification
- 130 test files / 526 tests passed; preview build OK.
- Actual editor tested at phone 434×764 and desktop 1280×1800; exported 1200×900 PNGs inspected with visible ink, colors and erased gaps.
- Actual Composer isolated check: More → Draw → touch stroke → Attach → Arabic question → Send callback. Received one PNG with the typed question; attachment draft cleared. No page errors.
- Public auth/pricing/legal navigation checked at phone/desktop without horizontal overflow or page errors. Initial /index was still loading after a short phone observation; this is not evidence of a permanent hang or a signed-in workspace check.

## Not verified or resolved
- Signed-in bot tasks, external browser login, long-task completion and vision interpretation: current backend cannot supply a restored session. No model reply was simulated or counted as a live result.
- Native Android splash/performance, store purchase/renewal/review: physical device/release tooling/operator access still needed.
- External scheduler: current operator destination/access is not verified; no old task replayed.
- Existing database findings: not changed by this frontend-only drawing pass.

No all-app completion or store-acceptance claim is made.