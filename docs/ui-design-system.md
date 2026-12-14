# UI Design System — WhatsApp Messenger

## 1. Visual research method

The interface is measured against the **official WhatsApp Web product**, not against a stylised
reinterpretation. Values in §2–§4 are the product's own published colours, metrics and anatomy (header
`#F0F2F5`, canvas `#EFEAE2`, outgoing bubble `#D9FDD3`, 7.5 px bubble radius, 59 px app bar, 64 px rail,
14.2 px body type, 72 px list rows) cross-checked against public WhatsApp Web CSS references. Only search
links and text findings are used — no screenshot, logo file or icon asset is embedded, hotlinked or copied.
The links below were used during design; findings are summarised as layout rules.

| # | Area | Reference (search) | What was taken from it |
| --- | --- | --- | --- |
| 1 | Modern desktop shell | <https://www.bing.com/images/search?q=latest+WhatsApp+Web+desktop+interface+2026> | 3-column shell: icon rail ≈ 64 px, list pane ≈ 360–400 px, flexible workspace |
| 2 | Chat layout | <https://www.bing.com/images/search?q=WhatsApp+Web+2026+modern+desktop+chat+interface> | Header 60 px, composer pinned bottom, date separators, aligned bubbles |
| 3 | Vertical rail | <https://www.bing.com/images/search?q=WhatsApp+Web+modern+vertical+navigation+sidebar> | Rail icons with badge placement, profile + settings at the bottom |
| 4 | Chat filters | <https://www.bing.com/images/search?q=WhatsApp+chat+filters+all+unread+favorites+groups+interface> | Pill filter row, unread counters, muted icon |
| 5 | Individual chat | <https://www.bing.com/images/search?q=WhatsApp+modern+individual+chat+desktop+screenshot> | Bubble max-width ≈ 65 %, tail-less rounded bubbles, timestamp inline |
| 6 | Group chat | <https://www.bing.com/images/search?q=WhatsApp+modern+group+chat+interface> | Sender name above incoming bubble, avatar per sender |
| 7 | Message menus | <https://www.bing.com/images/search?q=WhatsApp+message+reaction+reply+forward+context+menu> | Hover quick-reactions row, context menu grouping |
| 8 | Attachments | <https://www.bing.com/images/search?q=WhatsApp+Web+media+attachment+interface> | Paperclip sheet with 6 options + recent media strip |
| 9 | Status/Updates | <https://www.bing.com/images/search?q=WhatsApp+2026+status+updates+interface> | Ring avatars, "My status" first row, Recent/Viewed sections |
| 10 | Status viewer | <https://www.bing.com/images/search?q=WhatsApp+status+viewer+modern+interface> | Segmented progress bar, reply field, viewer sheet |
| 11 | Channels discovery | <https://www.bing.com/images/search?q=WhatsApp+Channels+2026+discovery+interface> | Category chips, follow buttons, verified mark |
| 12 | Channel feed | <https://www.bing.com/images/search?q=WhatsApp+Channels+desktop+feed+interface> | Wide single-column feed, reactions pill under update |
| 13 | Communities | <https://www.bing.com/images/search?q=WhatsApp+Communities+modern+interface> | Announcement banner + group list with role badges |
| 14 | Calls | <https://www.bing.com/images/search?q=WhatsApp+Web+2026+voice+video+calls+interface> | History rows with direction icons and outcome colours |
| 15 | Active video call | <https://www.bing.com/images/search?q=WhatsApp+Web+group+video+call+screen> | Tile grid, floating control bar, self-view PiP |
| 16 | Profile | <https://www.bing.com/images/search?q=WhatsApp+Web+profile+settings+interface> | Centered avatar, name/about, action rows |
| 17 | Privacy | <https://www.bing.com/images/search?q=WhatsApp+privacy+settings+modern+interface> | Row + current-value + chevron pattern |
| 18 | Notifications | <https://www.bing.com/images/search?q=WhatsApp+desktop+notification+settings+interface> | Toggle rows grouped with section headers |
| 19 | Themes | <https://www.bing.com/images/search?q=WhatsApp+2026+chat+themes+wallpaper+settings> | Wallpaper swatch grid + colour picker |
| 20 | Media gallery | <https://www.bing.com/images/search?q=WhatsApp+shared+media+gallery+desktop+interface> | Segmented tab bar + square thumbnails |
| 21 | Dark mode | <https://www.bing.com/images/search?q=WhatsApp+Web+dark+mode+2026+desktop> | Layered dark surfaces (never pure black) |
| 22 | Light mode | <https://www.bing.com/images/search?q=WhatsApp+Web+light+mode+2026+desktop> | Warm light surfaces, subtle dividers |
| 23 | Entry / device linking | <https://www.bing.com/images/search?q=WhatsApp+Web+scan+to+log+in+QR+screen> | Cream `#FCF5EB` page, white 22 px card, "Scan to log in", 284 px QR, numbered 3 steps, stay-logged-in, phone-number link |
| 24 | Search | <https://www.bing.com/images/search?q=WhatsApp+Web+search+messages+contacts+interface> | Grouped result sections, highlighted matches |
| 25 | Business catalog | <https://www.bing.com/images/search?q=WhatsApp+Business+catalog+product+interface> | Product cards with price + availability badge |
| 26 | Mobile | <https://www.bing.com/images/search?q=WhatsApp+modern+mobile+messaging+interface> | Single column, bottom nav, full-screen chat |

**Design position.** The interface deliberately matches the official WhatsApp Web product: same palette, same
three-column shell, same scan-to-login entry screen, same bubble and list-row anatomy. What we do *not* ship is any
Meta/WhatsApp asset file — the mark is our own SVG, the doodle wallpaper is our own SVG tile, and every icon comes
from the MIT-licensed Lucide set. Copy, demo people and seeded content are fictional.

## 2. Design tokens

Defined once in `app/globals.css` as CSS custom properties, exposed to Tailwind via `@theme inline`
(`bg-surface`, `text-muted`, …). Light and dark are the same token names with different values; the theme
class on `<html>` switches (`light` / `dark`, default `system` → resolved before paint, no flash).

| Token | Light | Dark |
| --- | --- | --- |
| `--primary` | `#008069` | `#00A884` |
| `--primary-hover` | `#017561` | `#06CF9C` |
| `--primary-contrast` | `#FFFFFF` | `#111B21` |
| `--secondary` | `#027EB5` | `#53BDEB` |
| `--accent` | `#8696A0` | `#8696A0` |
| `--bg` | `#F0F2F5` | `#0B141A` |
| `--cream` (entry pages) | `#FCF5EB` | `#111B21` |
| `--header` (bars, composer) | `#F0F2F5` | `#202C33` |
| `--surface` / `--sidebar` | `#FFFFFF` | `#111B21` |
| `--chat-bg` | `#EFEAE2` | `#0B141A` |
| `--text` | `#111B21` | `#E9EDEF` |
| `--text-secondary` | `#667781` | `#8696A0` |
| `--text-muted` | `#8696A0` | `#667781` |
| `--border` | `#E9EDEF` | `#222D34` |
| `--divider` | `#F0F2F5` | `#222D34` |
| `--bubble-out` | `#D9FDD3` | `#005C4B` |
| `--bubble-in` | `#FFFFFF` | `#202C33` |
| `--bubble-meta` | `#667781` | `#8696A0` |
| `--unread` | `#25D366` | `#00A884` |
| `--tick` (read receipts) | `#53BDEB` | `#53BDEB` |
| `--success` | `#008069` | `#00A884` |
| `--warning` | `#D97706` | `#FBBF24` |
| `--error` | `#EA0038` | `#F15C6D` |
| `--info` | `#027EB5` | `#53BDEB` |

Chain surfaces exactly as WhatsApp Web does: page `#D1D7DB` (dark `#0C1317`) → a 38 px `#00A884` top strip
(`#111B21` in dark) → white app panes with a 10 px rounded top-left corner.

Contrast targets: body text ≥ 4.5:1, secondary ≥ 4.5:1, interactive borders ≥ 3:1, focus ring 2 px `--primary`
with 2 px offset. WhatsApp's own pairings are used unchanged where they pass: `#111B21` on `#D9FDD3` (13.5:1),
`#667781` on `#FFFFFF` (4.9:1) and `#E9EDEF` on `#005C4B` (8.1:1). WhatsApp's own list timestamps (`#8696A0` at 12 px) reach only 2.6:1 on white, so list
timestamps and previews use `--text-secondary` (`#667781`, 4.9:1) instead while keeping the same size, colour family
and placement.

## 3. Typography

Same stack WhatsApp Web requests, with no webfont download: `-apple-system, BlinkMacSystemFont, "Segoe UI",
Helvetica, "Helvetica Neue", Arial, "Noto Sans", sans-serif`. Base size 14.2 px / 1.45, exactly as the product.

| Role | Size / line-height / weight | Use |
| --- | --- | --- |
| Hero | 26–32/1.2, 400 | Entry screen and empty-state headlines |
| App bar title | 16/22, 500 | Chat and page headers |
| List title | 17/22, 400 | Conversation, call and settings rows |
| List subtitle | 14/20, 400 | Previews, statuses |
| Message body | 14.2/19, 400 | Bubbles |
| Sender name (group) | 13/19, 500 | Coloured per participant |
| Message meta | 11/15, 400 tabular | Time + ticks, inside the bubble |
| Section label | 14/20, 400 | `--primary` grouped-list headings |

## 4. Spacing, radius, elevation, motion

* Space scale: `0,1,2,3,4,6,8,10,12,16,20,24,32` (×0.25 rem). Layout gutters 16/24/32.
* Radius: `xs 4`, `sm 6`, `md 8`, `lg 12`, `xl 16`, `full 9999`. **Bubbles are 7.5 px** with a 0 px corner on the
  sender side plus an 8 × 13 px CSS triangle tail, drawn only on the *last* bubble of a sender's run. Inputs are
  8 px; buttons, chips, avatars and rail buttons are fully round; the entry card is 22 px.
* Elevation: bubbles and chips use WhatsApp's own `0 1px 0.5px rgba(11,20,26,.13)`; menus/dialogs step up through
  `e3`/`e4`. Dark mode raises the alpha instead of adding a light border.
* Motion: 120 ms `ease-out` for hover/press, 180 ms for menus/popovers, 240 ms for sheets. `prefers-reduced-motion`
  collapses all transitions to 0 ms (and disables the status progress animation, which becomes an instant step).

## 5. Component inventory (`components/ui`)

`Button` (primary/secondary/ghost/danger/icon, sizes, loading, disabled) · `IconButton` · `Input`, `Textarea`,
`Select`, `Checkbox`, `RadioGroup`, `Switch`, `Slider`, `OtpInput`, `PasswordInput` (show/hide) ·
`Form` + `FormField` wrappers for React Hook Form + Zod · `Avatar` (image/initials, presence dot, ring) ·
`Badge`, `Pill`, `Chip`, `Divider`, `Tooltip` · `Dialog`, `ConfirmDialog`, `Sheet` (mobile drawer), `Popover`,
`DropdownMenu`, `ContextMenu` · `Tabs`/`Segmented`, `Accordion`, `Table` · `Toast` + `Toaster` ·
`Skeleton`, `Spinner`, `EmptyState`, `ErrorState`, `ProgressBar`, `UsageBar` · `SearchField`,
`FilterBar`, `PaginationControls` (cursor-based) · `VirtualList` (windowed, used by message list & media grid) ·
`RelativeTime` (hydration-safe).

All primitives: keyboard operable, visible focus, `aria-*` wired, Escape closes overlays, focus is trapped and
restored, `role="dialog" aria-modal="true"`.

## 6. Layouts

| Layout | File | Structure |
| --- | --- | --- |
| **Auth / entry** | `app/(auth)/layout.tsx` | Cream `#FCF5EB` page, white 22 px card: "Scan to log in" steps + 284 px QR (a real single-use pairing URL), stay-logged-in, phone-number route; the card's right column carries the illustration ≥ 768 px |
| **Onboarding** | `app/(onboarding)/layout.tsx` | Centered 560 px column, step progress, skip/back, no rail |
| **Main app** | `app/(app)/layout.tsx` + `AppShell` | `#D1D7DB` page → 38 px `#00A884` strip → white 64 px icon rail (Chats, Status, Channels, Communities, Calls, Contacts; theme, settings, avatar at the foot) → list pane 360–420 px → chat pane. Rail collapses to a bottom bar < 768 px |
| **Conversation** | `app/(app)/chat/[conversationId]/layout.tsx` | Workspace with sticky header, virtualised list, composer; `info`/`media`/`search` open as a right-side panel ≥ 1280 px, otherwise a full-screen sheet |
| **Settings** | `app/(app)/settings/layout.tsx` | Secondary sidebar of setting groups + content column; single column < 900 px with a back link |
| **Viewer** | `app/(app)/media/viewer/[mediaId]/layout.tsx`, status viewer | Full-bleed dark canvas, no rail, Escape/arrow keys, next/prev |
| **Call** | `app/(app)/calls/[callId]/layout.tsx` | Full-screen dark surface, tile grid, floating control dock, device preflight |
| **System** | `app/(system)/layout.tsx` | Minimal centered message + actions, works offline |

Responsive breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`. Tablet (768–1023): rail becomes
a compact bar and the list pane overlays the workspace. Mobile (<768): single column, bottom navigation,
44 px minimum touch targets, safe-area padding, sheets instead of dialogs.

## 7. State patterns

* **Loading**: shape-matched skeletons (list rows, bubbles, cards) — never a spinner on an empty white screen.
* **Empty**: illustration (inline SVG, original), one-sentence explanation, and the primary next action.
* **Error**: what failed, what to do, a retry button, and a request id in a disclosure.
* **Reconnecting**: a thin top bar ("Reconnecting…") that never blocks reading cached messages.
* **Permission denied**: explains the role required and offers a request-access path where applicable.
