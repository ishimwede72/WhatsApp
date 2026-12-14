# Route Manifest — WhatsApp Messenger

> Generated from the implementation manifest. Total: **236 application routes** + **65 REST endpoints**.

Every entry below exists as a real file in `app/`. Each page has: purpose, auth requirement, layout, loading state,
error boundary and empty state (where data can be absent). Layout column refers to `docs/ui-design-system.md` §layouts.

Auth legend — `public`: no session · `user`: authenticated session · `member`: conversation participant · 
`admin`: role within the resource · `owner`: resource owner · `participant`/`viewer`: relationship-specific.


## Auth routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/auth` | Authentication entry: redirects to welcome or login based on session state | public | auth |
| `/auth/welcome` | Brand welcome screen with entry points to login/register/device link | public | auth |
| `/auth/login` | Email-or-phone + password login, remember-device, inline validation and lockout feedback | public | auth |
| `/auth/register` | Create account: display name, email, phone, password + confirmation, terms acceptance | public | auth |
| `/auth/verify` | Verification hub: choose email or phone channel, resend + expiry state | public | auth |
| `/auth/verify/phone` | 6-digit phone code entry with attempt limits and resend cooldown | public | auth |
| `/auth/verify/email` | 6-digit email code entry with resend cooldown and expiry messaging | public | auth |
| `/auth/forgot-password` | Request a password-recovery token (generic response to avoid account enumeration) | public | auth |
| `/auth/reset-password` | Set a new password from a single-use recovery token | public | auth |
| `/auth/two-step-verification` | Second factor challenge when two-step verification is enabled | public | auth |
| `/auth/recovery` | Account recovery options: recovery code, trust-device reset | public | auth |
| `/auth/device-link` | Device linking hub explaining QR vs pairing-code flow | public | auth |
| `/auth/device-link/qr` | Render rotating QR payload; polls approval state and completes link | public | auth |
| `/auth/device-link/code` | Enter an 8-character pairing code shown on an authenticated device | public | auth |
| `/auth/device-link/confirm` | Confirmation state after a device link is approved, with safety notice | public | auth |
| `/auth/session-expired` | Explain expired session; re-authenticate while preserving return URL | public | auth |

## Onboarding routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/onboarding` | Onboarding entry: progress + continue/step detection | user | onboarding |
| `/onboarding/profile` | Set display name and about text | user | onboarding |
| `/onboarding/avatar` | Upload or generate an avatar with crop preview | user | onboarding |
| `/onboarding/contacts` | Find people you know by email/phone; add suggested contacts | user | onboarding |
| `/onboarding/preferences` | Theme, notification and privacy defaults | user | onboarding |
| `/onboarding/complete` | Summary and hand-off to /app/chats | user | onboarding |

## App shell routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app` | Authenticated home: redirects to /app/chats preserving last section | user | app |
| `/app/chats` | Chats workspace: filters, conversation list, empty/last conversation | user | app |
| `/app/contacts` | Contacts directory with search, favorites, blocked shortcuts | user | app |
| `/app/updates` | Updates hub: my status, recent/viewed status, channels shortcut | user | app |
| `/app/status` | Status overview (alias of updates content, status-oriented framing) | user | app |
| `/app/channels` | Channels home: followed channels and discovery entry | user | app |
| `/app/communities` | Communities home: joined communities and create CTA | user | app |
| `/app/calls` | Calls home: history with filters, new call, call links | user | app |
| `/app/notifications` | Notification centre with read/unread state and deep links | user | app |
| `/app/profile` | Own profile: avatar, name, about, QR, security and device shortcuts | user | app |
| `/app/settings` | Settings hub summarising account/privacy/security/chat/storage | user | app |
| `/app/help` | Help centre with searchable topics and contact support | user | app |

## Chat list routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/chats/all` | All conversations sorted by recent activity | user | app |
| `/app/chats/unread` | Only conversations with unread messages, unread counts shown | user | app |
| `/app/chats/favorites` | Favorite conversations and contacts | user | app |
| `/app/chats/groups` | Group conversations only | user | app |
| `/app/chats/custom` | User-defined lists (labels) with per-list membership management | user | app |
| `/app/chats/archived` | Archived chats with unarchive actions | user | app |
| `/app/chats/starred` | Conversations containing starred messages | user | app |
| `/app/chats/new` | Start a chat: contact picker, new group, new community | user | app |
| `/app/chats/search` | In-list conversation search by name/content | user | app |
| `/app/chats/scheduled` | Conversations with scheduled outgoing messages | user | app |

## Conversation routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/chat/[conversationId]` | Conversation workspace: message history, composer, receipts, typing, pinned banner | member | conversation |
| `/app/chat/[conversationId]/info` | Chat info: participants/contact details, media entry, mute, block/report | member | conversation |
| `/app/chat/[conversationId]/media` | Shared media overview with counts and tabs | member | conversation |
| `/app/chat/[conversationId]/media/photos` | Shared photos grid/list with pagination and viewer links | member | conversation |
| `/app/chat/[conversationId]/media/videos` | Shared videos grid/list with pagination and viewer links | member | conversation |
| `/app/chat/[conversationId]/media/documents` | Shared documents grid/list with pagination and viewer links | member | conversation |
| `/app/chat/[conversationId]/media/links` | Shared links grid/list with pagination and viewer links | member | conversation |
| `/app/chat/[conversationId]/media/audio` | Shared audio clips and voice notes grid/list with pagination and viewer links | member | conversation |
| `/app/chat/[conversationId]/search` | In-conversation message search with sender/date filters | member | conversation |
| `/app/chat/[conversationId]/starred` | Starred messages inside this conversation | member | conversation |
| `/app/chat/[conversationId]/pinned` | Pinned messages with unpin and jump-to-message | member | conversation |
| `/app/chat/[conversationId]/settings` | Per-conversation settings: mute, archive, notifications, lock | member | conversation |
| `/app/chat/[conversationId]/theme` | Per-conversation wallpaper/theme override | member | conversation |
| `/app/chat/[conversationId]/members` | Group member list with roles and add/remove controls | member | conversation |

## Message routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/messages/[messageId]` | Jump target for a single message inside its conversation context | member | conversation |
| `/app/messages/[messageId]/details` | Message details: sender, timestamps, receipts, edits, reactions | member | conversation |
| `/app/messages/[messageId]/thread` | Threaded replies to a message | member | conversation |
| `/app/messages/[messageId]/attachments` | Attachments of one message with download links | member | conversation |
| `/app/messages/scheduled` | All scheduled messages with edit/cancel/send-now | user | app |
| `/app/messages/starred` | All starred messages across conversations | user | app |
| `/app/messages/search` | Global message search with filters | user | app |

## Contact routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/contacts/new` | Create a contact (name, phone/email) with validation and duplicate detection | user | app |
| `/app/contacts/import` | Bulk import contacts from CSV/vCard with dry-run report | user | app |
| `/app/contacts/favorites` | Favorited contacts | user | app |
| `/app/contacts/blocked` | Blocked users with unblock actions | user | app |
| `/app/contact/[contactId]` | Contact profile: details, shared media, notifications | user | app |
| `/app/contact/[contactId]/profile` | Editable contact fields | user | app |
| `/app/contact/[contactId]/media` | Media shared with this contact | user | app |
| `/app/contact/[contactId]/security` | Block/report, safety number-style guidance, privacy notes | user | app |

## Group routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/groups` | Groups directory: joined groups with member counts | user | app |
| `/app/groups/new` | Create group: name, description, participant selection, avatar | user | app |
| `/app/groups/invitations` | Pending group invitations with accept/decline | user | app |
| `/app/groups/[groupId]` | Group overview with link into its group conversation | member | app |
| `/app/groups/[groupId]/info` | Group description, members preview, shared media counts | member | app |
| `/app/groups/[groupId]/members` | Member list with add/remove and role badges | admin-or-member | app |
| `/app/groups/[groupId]/admins` | Administrator management (promote/demote) | admin | app |
| `/app/groups/[groupId]/permissions` | Who can post/edit/approve members, invitation policy | admin | app |
| `/app/groups/[groupId]/invite` | Invite link creation/rotation with expiry and copy | admin | app |
| `/app/groups/[groupId]/media` | Group shared media across types | member | app |
| `/app/groups/[groupId]/settings` | Group-level settings: notifications, disappearing mode, lock | admin | app |
| `/app/groups/[groupId]/events` | Group events with RSVP | member | app |
| `/app/groups/[groupId]/polls` | Group polls with voting and results | member | app |

## Status & updates routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/updates/my-status` | Own status: current item, viewers, privacy shortcut, delete | user | app |
| `/app/updates/recent` | Recent status updates from contacts, unviewed first | user | app |
| `/app/updates/viewed` | Already-viewed status updates | user | app |
| `/app/updates/create` | Status creation hub: text/photo/video, audience, caption | user | app |
| `/app/updates/create/text` | Text status composer with background palette | user | app |
| `/app/updates/create/photo` | Photo status with caption and crop | user | app |
| `/app/updates/create/video` | Video status upload with duration limit | user | app |
| `/app/updates/privacy` | Status audience: contacts, except-list, selected contacts | user | app |
| `/app/updates/archive` | Archived/expired status items with re-share | user | app |
| `/app/status/[statusId]` | Full-screen status viewer with progress, reply, react | viewer-of-status | viewer |
| `/app/status/[statusId]/viewers` | Viewer list for own status item | owner | app |
| `/app/status/[statusId]/replies` | Replies/reactions received on a status item | owner | app |

## Channel routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/channels/discover` | Discover channels by category and trending | user | app |
| `/app/channels/search` | Search channels by name/handle/description | user | app |
| `/app/channels/following` | Channels the user follows with unread counts | user | app |
| `/app/channels/categories` | Browse all categories | user | app |
| `/app/channels/create` | Create a channel (name, handle, description, avatar) | user | app |
| `/app/channels/[channelId]` | Channel feed: updates, reactions, polls; follow/unfollow | user | app |
| `/app/channels/[channelId]/about` | Channel description, follower count, created date, report | user | app |
| `/app/channels/[channelId]/updates` | All channel updates with pagination | user | app |
| `/app/channels/[channelId]/media` | Channel media gallery | user | app |
| `/app/channels/[channelId]/followers` | Follower list/count (admin: full list) | user | app |
| `/app/channels/[channelId]/notifications` | Per-channel mute/notification policy | user | app |
| `/app/channels/[channelId]/admin` | Admin management for channel owners | channel-admin | app |
| `/app/channels/[channelId]/analytics` | Follower growth, views, reaction breakdown | channel-admin | app |
| `/app/channels/[channelId]/edit` | Edit channel metadata and avatar | channel-admin | app |
| `/app/channels/[channelId]/create-update` | Compose a channel update (text/media/poll) | channel-admin | app |
| `/app/channels/[channelId]/polls` | Channel polls with results | user | app |

## Community routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/communities/discover` | Discover public communities | user | app |
| `/app/communities/create` | Create community with description, icon, announcement group | user | app |
| `/app/communities/[communityId]` | Community home: announcements, groups, members summary | member | app |
| `/app/communities/[communityId]/about` | Description, rules, created date | member | app |
| `/app/communities/[communityId]/members` | Member directory with roles | member | app |
| `/app/communities/[communityId]/admins` | Admin management | admin | app |
| `/app/communities/[communityId]/groups` | Linked groups with add/remove (admin) | member | app |
| `/app/communities/[communityId]/announcements` | Announcement feed; post if admin | member | app |
| `/app/communities/[communityId]/invite` | Invite links/codes | admin | app |
| `/app/communities/[communityId]/settings` | Community settings and permissions | admin | app |
| `/app/communities/[communityId]/events` | Community events with RSVP | member | app |
| `/app/communities/[communityId]/polls` | Community polls | member | app |

## Call routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/calls/history` | Complete call history with outcome per call | user | app |
| `/app/calls/missed` | Missed calls with call-back action | user | app |
| `/app/calls/incoming` | Incoming (received) call history | user | app |
| `/app/calls/outgoing` | Outgoing call history | user | app |
| `/app/calls/favorites` | Favourite-call shortcuts | user | app |
| `/app/calls/new` | Start a call: contact/group picker, voice vs video | user | app |
| `/app/calls/links` | Manage reusable call links | user | app |
| `/app/calls/create-link` | Create a call link with expiry and join policy | user | app |
| `/app/calls/join` | Join by link code, with permission preflight | user | app |
| `/app/calls/waiting-room` | Waiting room for participants pending admission | participant | call |
| `/app/calls/[callId]` | Call overview: state, participants, transport diagnostics | participant | call |
| `/app/calls/[callId]/voice` | Voice call surface with mic/speaker controls | participant | call |
| `/app/calls/[callId]/video` | Video call surface with camera, screen share, tiles | participant | call |
| `/app/calls/[callId]/participants` | Participant management (mute, remove, promote) | participant | call |
| `/app/calls/[callId]/settings` | Device selection, audio/video prefs, bandwidth | participant | call |
| `/app/calls/[callId]/history` | Event timeline for this call (joined/left/mute events) | participant | call |

## Profile routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/profile/edit` | Edit display name and about | user | app |
| `/app/profile/photo` | Change avatar with upload/crop/remove | user | app |
| `/app/profile/about` | About text editor with visibility hint | user | app |
| `/app/profile/qr` | Shareable profile QR code with download | user | app |
| `/app/profile/account` | Account identifiers, deletion and export requests | user | app |
| `/app/profile/security` | Security overview: 2FA, passkeys, sessions, audit | user | app |
| `/app/profile/devices` | Linked devices list with last activity and revoke | user | app |
| `/app/profile/devices/link` | Start device linking from this device | user | app |
| `/app/profile/devices/[deviceId]` | Device detail: OS, IP, first/last seen, revoke | user | app |
| `/app/profile/sessions` | Active browser sessions with revoke-others | user | app |
| `/app/profile/phone` | Change phone number with verification challenge | user | app |
| `/app/profile/email` | Change email with verification challenge | user | app |

## Settings routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/settings/account` | Account identifiers, language shortcut, delete account | user | settings |
| `/app/settings/privacy` | Privacy overview with per-item current values | user | settings |
| `/app/settings/privacy/last-seen` | Configure last seen & online visibility | user | settings |
| `/app/settings/privacy/online` | Configure online presence visibility | user | settings |
| `/app/settings/privacy/profile-photo` | Configure profile photo audience | user | settings |
| `/app/settings/privacy/about` | Configure about text audience | user | settings |
| `/app/settings/privacy/status` | Configure status audience | user | settings |
| `/app/settings/privacy/read-receipts` | Configure read receipt exchange | user | settings |
| `/app/settings/privacy/groups` | Configure who can add you to groups | user | settings |
| `/app/settings/privacy/calls` | Configure who can call you | user | settings |
| `/app/settings/privacy/blocked` | Configure blocked contacts | user | settings |
| `/app/settings/privacy/advanced` | Configure disappearing-message defaults, protection features | user | settings |
| `/app/settings/security` | Security overview and audit log | user | settings |
| `/app/settings/security/two-step` | Enable/disable two-step verification with PIN + recovery email | user | settings |
| `/app/settings/security/passkeys` | Passkey registration/removal (WebAuthn, capability-checked) | user | settings |
| `/app/settings/security/devices` | Linked device management | user | settings |
| `/app/settings/notifications` | Notification overview | user | settings |
| `/app/settings/notifications/messages` | Configure message notification tone/preview | user | settings |
| `/app/settings/notifications/groups` | Configure group notification policy | user | settings |
| `/app/settings/notifications/sounds` | Configure notification and call sounds | user | settings |
| `/app/settings/notifications/desktop` | Configure browser desktop notifications | user | settings |
| `/app/settings/notifications/previews` | Configure message preview visibility | user | settings |
| `/app/settings/chats` | Chat preferences overview | user | settings |
| `/app/settings/chats/theme` | Configure light/dark/system theme | user | settings |
| `/app/settings/chats/wallpaper` | Configure chat wallpaper and per-chat overrides | user | settings |
| `/app/settings/chats/font` | Configure font size and density | user | settings |
| `/app/settings/chats/keyboard-shortcuts` | Configure keyboard shortcut reference + toggles | user | settings |
| `/app/settings/chats/media` | Configure automatic media download policy | user | settings |
| `/app/settings/storage` | Storage summary with usage bar | user | settings |
| `/app/settings/storage/overview` | Usage breakdown by type and conversation | user | settings |
| `/app/settings/storage/manage` | Bulk delete cached media and per-chat sizes | user | settings |
| `/app/settings/storage/large-files` | Largest files with delete/download | user | settings |
| `/app/settings/storage/data-usage` | Upload/download counters and network policy | user | settings |
| `/app/settings/accessibility` | Reduced motion, contrast, text scaling, screen-reader hints | user | settings |
| `/app/settings/language` | Interface language selection with persistence | user | settings |
| `/app/settings/help` | Help & support shortcuts, contact support, report problem | user | settings |
| `/app/settings/about` | Version, licenses, changelog, environment info | user | settings |

## Media routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/media` | Media hub with type counts | user | app |
| `/app/media/gallery` | Unified media gallery across conversations | user | app |
| `/app/media/photos` | Browse photos with pagination and viewer/download | user | app |
| `/app/media/videos` | Browse videos with pagination and viewer/download | user | app |
| `/app/media/audio` | Browse audio and voice notes with pagination and viewer/download | user | app |
| `/app/media/documents` | Browse documents with pagination and viewer/download | user | app |
| `/app/media/links` | Browse shared links with pagination and viewer/download | user | app |
| `/app/media/viewer/[mediaId]` | Full-screen media viewer with zoom, next/prev, download | authorized-viewer | viewer |
| `/app/media/downloads` | Browse download history with pagination and viewer/download | user | app |
| `/app/media/uploads` | Browse your upload history with status with pagination and viewer/download | user | app |
| `/app/media/storage` | Storage usage for media library | user | app |

## Search routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/search` | Global search: recent + top results across types | user | app |
| `/app/search/messages` | Search messages with filters and pagination | user | app |
| `/app/search/contacts` | Search contacts with filters and pagination | user | app |
| `/app/search/groups` | Search groups with filters and pagination | user | app |
| `/app/search/channels` | Search channels with filters and pagination | user | app |
| `/app/search/communities` | Search communities with filters and pagination | user | app |
| `/app/search/media` | Search media with filters and pagination | user | app |
| `/app/search/documents` | Search documents with filters and pagination | user | app |
| `/app/search/advanced` | Advanced filters: date range, sender, conversation, type, has-attachment | user | app |

## Business routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/business` | Business hub: profile completeness, catalog summary | user | app |
| `/app/business/profile` | Public business profile preview | user | app |
| `/app/business/profile/edit` | Edit business details: category, address, hours, website, email | user | app |
| `/app/business/catalog` | Product catalog grid with availability | user | app |
| `/app/business/catalog/new` | Create product: name, price, currency, description, images | user | app |
| `/app/business/catalog/[productId]` | Product detail with share-to-chat action | user | app |
| `/app/business/catalog/[productId]/edit` | Edit product | user | app |
| `/app/business/catalog/categories` | Manage catalog categories | user | app |

## AI routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/ai` | AI hub: capabilities, provider status, history shortcut | user | app |
| `/app/ai/chat` | Assistant conversation with persisted AI messages | user | app |
| `/app/ai/media` | Media understanding input (works only when a provider is configured) | user | app |
| `/app/ai/history` | Past AI conversations | user | app |
| `/app/ai/settings` | AI preferences and provider status | user | app |

## Help routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/app/help/getting-started` | Help topic: First steps: profile, chats, notifications | user | app |
| `/app/help/messaging` | Help topic: Sending, replying, attachments, search | user | app |
| `/app/help/calls` | Help topic: Voice/video calls and troubleshooting | user | app |
| `/app/help/privacy` | Help topic: Privacy controls explained | user | app |
| `/app/help/security` | Help topic: Account security, sessions, 2FA | user | app |
| `/app/help/contact` | Contact support form (stores a Report row) | user | app |
| `/app/help/report-problem` | Report a problem with diagnostics attached | user | app |

## System routes

| Route | Purpose | Auth | Layout |
| --- | --- | --- | --- |
| `/offline` | Offline state page with retry | public | system |
| `/maintenance` | Maintenance notice | public | system |
| `/forbidden` | 403 page with navigation back | public | system |
| `/not-found` | 404 page | public | system |
| `/error` | 500 boundary fallback with reset action | public | system |

## REST API endpoints

| Endpoint | Methods | Purpose | Auth |
| --- | --- | --- | --- |
| `/api/auth/register` | POST | Create account (name, email, phone, password). Returns user + session cookie. Rate-limited 5/15min/IP | public |
| `/api/auth/login` | POST | Password login; issues session cookie; 423 when two-step code required | public |
| `/api/auth/logout` | POST | Revoke current session and clear cookie | user |
| `/api/auth/refresh` | POST | Rotate session token (sliding expiry) and return new expiry | user |
| `/api/auth/verify` | POST | Consume email/phone verification code (channel, code) | public |
| `/api/auth/recover` | POST | Request or consume recovery token; generic response avoids enumeration | public |
| `/api/users` | GET | List/search users (excluding blocked), paginated | user |
| `/api/users/[userId]` | GET | Public profile of a user; PATCH own profile fields (name, about) | user |
| `/api/users/[userId]/profile` | GET | Profile with privacy-filtered fields | user |
| `/api/users/[userId]/settings` | GET/PATCH | Own user preferences (theme, density, language, privacy defaults) | self |
| `/api/contacts` | GET/POST | List contacts; create contact with duplicate detection | user |
| `/api/contacts/[contactId]` | GET/PATCH/DELETE | Read, rename/update, delete a contact | owner |
| `/api/contacts/[contactId]/block` | POST/DELETE | Block / unblock | owner |
| `/api/contacts/[contactId]/report` | POST | File a report against a contact | user |
| `/api/conversations` | GET/POST | List conversations (filter: all/unread/groups/archived) / create DM or group conversation | user |
| `/api/conversations/[conversationId]` | GET/PATCH | Fetch conversation with participants; update title/description/avatar | member/admin |
| `/api/conversations/[conversationId]/participants` | GET/POST/DELETE | List / add / remove participants (admin rules enforced) | member |
| `/api/conversations/[conversationId]/archive` | POST/DELETE | Archive / unarchive for the current user | member |
| `/api/conversations/[conversationId]/mute` | POST/DELETE | Mute with duration / unmute | member |
| `/api/messages` | GET/POST | Cursor-paginated message history (?before/after&limit) / send message (text, attachments, reply, mentions) | member |
| `/api/messages/[messageId]` | GET | Fetch a single message with receipts, reactions and reply context | member |
| `/api/messages/[messageId]/edit` | PATCH | Edit own text message (creates message_edit revision) | author |
| `/api/messages/[messageId]/delete` | DELETE | Soft-delete for me vs for everyone (author/admin) | author/member |
| `/api/messages/[messageId]/react` | POST/DELETE | Add / remove an emoji reaction (idempotent) | member |
| `/api/messages/[messageId]/forward` | POST | Forward to one or more conversations | member |
| `/api/messages/[messageId]/pin` | POST/DELETE | Pin / unpin in conversation | member |
| `/api/messages/[messageId]/star` | POST/DELETE | Star / unstar for current user | member |
| `/api/messages/search` | GET | Search messages with q, conversationId, senderId, from, to, type, pagination | user |
| `/api/groups` | GET/POST | List groups / create group with initial members | user |
| `/api/groups/[groupId]` | GET/PATCH/DELETE | Group detail / update metadata / delete group (owner) | member/admin |
| `/api/groups/[groupId]/members` | GET/POST/DELETE | List / add / remove members with role checks | member/admin |
| `/api/groups/[groupId]/permissions` | GET/PUT | Read / update group permission policy | admin |
| `/api/groups/[groupId]/invitations` | GET/POST | List / create invite links and invitations | admin |
| `/api/status` | GET/POST | Feed of visible statuses / publish a status item (text, photo, video) | user |
| `/api/status/[statusId]` | GET/DELETE | Fetch status (records a view) / delete own status | viewer/owner |
| `/api/status/[statusId]/viewers` | GET | Viewer list (owner only) | owner |
| `/api/status/[statusId]/reactions` | POST | React to a status (notifies owner) | viewer |
| `/api/channels` | GET/POST | Search/discover channels / create channel | user |
| `/api/channels/[channelId]` | GET/PATCH | Channel detail / update metadata (admin) | user/admin |
| `/api/channels/[channelId]/follow` | POST/DELETE | Follow / unfollow | user |
| `/api/channels/[channelId]/updates` | GET/POST | Paginated updates / publish update or poll (admin) | user/admin |
| `/api/communities` | GET/POST | List/discover / create community | user |
| `/api/communities/[communityId]` | GET/PATCH | Detail / update (admin) | member/admin |
| `/api/communities/[communityId]/members` | GET/POST/DELETE | Member directory / invite / remove | member/admin |
| `/api/communities/[communityId]/groups` | GET/POST/DELETE | Linked groups: list / link / unlink (admin) | member/admin |
| `/api/calls` | GET/POST | Call history with outcome filter / start a call (creates call + signalling room) | user |
| `/api/calls/[callId]` | GET/PATCH | Call state / accept, reject, end transitions | participant |
| `/api/calls/[callId]/participants` | GET/POST/DELETE | Participants / join / leave or remove | participant |
| `/api/calls/links` | GET/POST | List/create reusable call links (code, expiry, join policy) | user |
| `/api/media/upload` | POST | Streamed multipart upload with MIME/size/quota validation; returns mediaId | user |
| `/api/media/[mediaId]` | GET | Media metadata (owner or conversation member) | authorized |
| `/api/media/[mediaId]/download` | GET | Short-lived signed download URL / stream | authorized |
| `/api/media/[mediaId]/delete` | DELETE | Delete media (owner) and detach from messages | owner |
| `/api/notifications` | GET | Paginated notifications with unread count | user |
| `/api/notifications/[notificationId]` | PATCH/DELETE | Mark read / dismiss | owner |
| `/api/notifications/read` | POST | Mark all (or a list) as read | user |
| `/api/search` | GET | Unified search across messages, contacts, groups, channels, communities, media | user |
| `/api/search/messages` | GET | Message-only search with advanced filters | user |
| `/api/search/contacts` | GET | Contact/user search | user |
| `/api/settings` | GET/PATCH | Aggregated settings read / bulk update | user |
| `/api/settings/privacy` | GET/PATCH | Privacy settings (lastSeen, online, photo, about, status, receipts, groups, calls) | user |
| `/api/settings/notifications` | GET/PATCH | Notification preferences | user |
| `/api/settings/appearance` | GET/PATCH | Theme, wallpaper, font size, density | user |
| `/api/devices` | GET/POST | List devices / link a device via approved link token | user |
| `/api/devices/[deviceId]` | GET/DELETE | Device detail / revoke (invalidates its sessions) | owner |

## Cross-cutting rules for every route

* **Navigation** uses `next/link` + `useRouter()`; no full page reloads. Temporary UI state (tabs, filters,
  pagination cursors, search text) lives in query parameters; persistent state lives in the database.
* **Loading**: each route group has `loading.tsx` skeletons that match its real layout shape.
* **Errors**: each layout segment has an `error.tsx` boundary; `not-found.tsx` handles unknown ids.
* **Empty states**: data-backed pages render a specific illustration + copy + next action, never a blank panel.
* **Metadata**: every page exports `metadata` (title/description); dynamic pages generate titles from data.
* **Authorization** is enforced server-side (session in layout, resource membership in service layer) —
  hiding a button is never the only control.
* **Actions that do not need a page** (rename, mute, react, delete) use dialogs/sheets/menus that call the
  REST endpoints above and update local state optimistically with rollback on failure.
