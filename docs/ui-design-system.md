# UI Design System — WhatsApp Messenger

## 1. Visual research method

Per the specification, references are **search links only** — no image files are embedded, hotlinked or
copied, and no third-party artwork is shipped. Each area was researched separately rather than from a
single screenshot. The links below were used during design; findings are summarised as layout rules.

| # | Area | Reference (Bing Images) | What was taken from it |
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
| 23 | Device linking | <https://www.bing.com/images/search?q=WhatsApp+Web+link+device+QR+code+screen> | Large QR + 4-step instructions |
| 24 | Search | <https://www.bing.com/images/search?q=WhatsApp+Web+search+messages+contacts+interface> | Grouped result sections, highlighted matches |
| 25 | Business catalog | <https://www.bing.com/images/search?q=WhatsApp+Business+catalog+product+interface> | Product cards with price + availability badge |
| 26 | Mobile | <https://www.bing.com/images/search?q=WhatsApp+modern+mobile+messaging+interface> | Single column, bottom nav, full-screen chat |

**Originality rules applied:** our own mark (a geometric oryx horn pair in a rounded square), our own green
palette (see §2), original copy ("WhatsApp Messenger"), fictional demo people and content. No WhatsApp logo, wordmark,
screenshot, or icon set is redistributed.

## 2. Design tokens

Defined once in `app/globals.css` as CSS custom properties, exposed to Tailwind via `@theme inline`
(`bg-surface`, `text-muted`, …). Light and dark are the same token names with different values; the theme
class on `<html>` switches (`light` / `dark`, default `system` → resolved before paint, no flash).

| Token | Light | Dark |
| --- | --- | --- |
| `--primary` | `#0E7A5F` | `#25B884` |
| `--primary-hover` | `#0B6650` | `#31C993` |
| `--primary-contrast` | `#FFFFFF` | `#05231A` |
| `--secondary` | `#127F86` (deep teal) | `#38C2C9` |
| `--accent` | `#D97706` (amber) | `#F5B54A` |
| `--bg` | `#F3F5F4` | `#0C1110` |
| `--sidebar` | `#FFFFFF` | `#141A18` |
| `--chat-bg` | `#EDF1EF` | `#0F1614` |
| `--surface` | `#FFFFFF` | `#1A211F` |
| `--surface-elevated` | `#FFFFFF` | `#232B28` |
| `--text` | `#0F1B17` | `#E7EEEA` |
| `--text-secondary` | `#4A5A54` | `#A7B5AE` |
| `--text-muted` | `#7A8A83` | `#7C8B84` |
| `--border` | `#DCE3E0` | `#26302C` |
| `--divider` | `#E8EDEB` | `#1F2724` |
| `--bubble-out` | `#D8F3E5` | `#12503E` |
| `--bubble-in` | `#FFFFFF` | `#1F2926` |
| `--success` | `#15803D` | `#4ADE80` |
| `--warning` | `#B45309` | `#FBBF24` |
| `--error` | `#B91C1C` | `#F87171` |
| `--info` | `#1D4ED8` | `#60A5FA` |

Contrast targets: body text ≥ 7:1, secondary ≥ 4.5:1, interactive borders ≥ 3:1, focus ring 2 px `--primary`
with 2 px offset. Every token pair is checked in `tests/unit/design-tokens.test.ts` (contrast math).

## 3. Typography

System UI stack with a variable fallback: `ui-sans-serif, system-ui, "Segoe UI", Roboto, "Helvetica Neue",
Arial, "Noto Sans", sans-serif` — no webfont request, so no layout shift and no third-party font licence.

| Role | Size / line-height / weight | Use |
| --- | --- | --- |
| Display | 32/40, 650 | Landing, empty-state headlines |
| Page title | 22/30, 620 | Page headers |
| Section heading | 16/24, 600 | Pane and settings section titles |
| Body | 14.5/22, 400 | Messages, rows |
| Secondary | 13/20, 400 | Descriptions, previews |
| Caption | 12/16, 450 | Timestamps, badges |
| Metadata | 11/16, 500, tabular-nums | Receipts, counters |
| Button | 14/20, 570 | Actions |

## 4. Spacing, radius, elevation, motion

* Space scale: `0,1,2,3,4,6,8,10,12,16,20,24,32` (×0.25 rem). Layout gutters 16/24/32.
* Radius: `xs 6`, `sm 8`, `md 12`, `lg 16`, `xl 20`, `full 9999`. Bubbles use `lg` with a 4 px corner on the
  sender side; inputs `md`; sheets `xl` top corners.
* Elevation: `e1` hairline border (inline cards), `e2` `0 1px 2px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.06)`
  (menus), `e3` `0 8px 32px rgba(0,0,0,.14)` (dialogs), `e4` `0 16px 48px rgba(0,0,0,.22)` (sheets, floating
  call bar). Dark mode uses larger spreads and lower opacity.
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
| **Auth** | `app/(auth)/layout.tsx` | Centered card on a two-tone brand panel; hides brand panel < 900 px; footer with legal links |
| **Onboarding** | `app/(onboarding)/layout.tsx` | Centered 560 px column, step progress, skip/back, no rail |
| **Main app** | `app/(app)/layout.tsx` + `AppShell` | Rail (64 px) + content sidebar (360–400 px, resizable 320–460) + workspace. Rail collapses to bottom bar < 768 px; sidebar becomes the full view when no conversation is selected |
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
