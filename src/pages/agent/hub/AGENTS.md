- The header strip and the area above/below the input are transparent overlays (messages scroll behind them), while the header buttons and the input pill keep their own solid background and border; no text shadow. Why: owner wants content visible behind but the controls readable.
- The + attach control is a bottom sheet below 768px and in the native app, and an anchored keyboard-accessible popover menu (role=menu, Escape/outside-click close) at 768px+ in browsers. Why: phone and desktop need different attach patterns.
- Every chat composer (bot chat and people chats/DMs) uses the shared AttachMenu component for +; never wire + straight to a file input. Why: one attach experience everywhere.

- Group member selection uses one GroupMemberPicker for people and bots, keeping owner-checked API calls and bulk bot addition. Why: one search and list avoid repeated mode switching without changing group consent rules.
- GroupDetails opens in read-only profile mode and switches to an isolated edit view; cancel discards drafts and saved changes refresh the same profile. Why: group identity and members stay readable without mixing display with management.
