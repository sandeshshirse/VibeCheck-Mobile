# VibeCheck VP control panel

This milestone extends the complete Expo/React Native source. VP means Vice President. The creator creates a college community through the existing onboarding and enters a separate purple/white control panel. These are functional local UI flows, not a connected production admin service.

## Run

```sh
npm install
npm run web
# Native development: npm run ios / npm run android
npm run typecheck
npm run export:web
npm run test:admin
npm run test:vp
```

Browser tests use Playwright Chromium. Set `CHROMIUM_PATH` when using an existing Chromium executable. Run `test:admin` before `test:vp` to produce the fictional campus test fixture. All original student flow tests remain in package.json.

## Connected pages

| Area | Pages and behavior |
| --- | --- |
| Dashboard | Campus character/building doodles, counts from local fixtures, linked tiles, quick actions, member preview |
| Souls | Search original name/username/ID; pending/all/new/returning/approved/rejected; identity detail; approval/rejection with reason; confirmed member removal |
| VP team | Protected permanent creator seat; two delegated seats; appointment/removal confirmation; labelled role preview; delegated capabilities |
| Announcements | List, composer, public static image picker, audience, publication confirmation, shared member bulletin |
| Polls | List, composer, 2–6 distinct choices, single/multiple choice, audience, validated IST closing time, detail, confirmed close |
| Groups | Community branding, topic catalogue, add topic, detail, existing six room links, targeted composer links |
| Analytics | Period filters, derived local membership counts, explicitly illustrative engagement chart/activity; local activity log; safe public summary export |
| DNA | Category manager, create/review/publish or draft, publish/unpublish/archive/restore; student hidden web; optional tags/question; persistent personal choices |
| Settings | Creator display name, notification preference, branding, delegated access, team, activity, summary export, privacy, account integration guidance, help, preview logout |
| Reports | Fictional public-room report; confirm review/dismiss; no DM inspection or fabricated member sanctions |

The previous admin portal route names delegate to these canonical VP screens. Onboarding remains available, including group name, logo, handle, colours and access preferences. The public name/logo card is shared with member views. User references are interpreted as editable vector artwork in their outlined doodle style; the implementation does not extract raster characters from the supplied boards.

## Authority decisions

The user's current directions supersede the older single-VP backend schema. Maximum three VPs includes the creator. The creator can never be removed or demoted. Only the creator appoints/removes delegated VPs and changes shared delegated permissions; this conservative appointment rule is an implementation assumption. Active approved members are eligible. Removing a delegated seat retains membership. Remove the seat before removing that member. Capability restrictions are represented both in the UI and local state mutations. The role selector is explicitly a simulation, not account switching.

Member fixtures expose original names alongside public usernames within the creator's own sample campus. Onboarding IDs, contact information and original private form submissions remain session-only. Identity records in review are clearly labelled fictional. No account directory, real ID review or server data is accessed.

Private DMs have no viewing, searching, export, decryption or key-management controls for any VP, including the creator. **End-to-end encryption is required but not implemented by this UI.** Existing chat/sample message persistence must not be presented as encrypted production messaging.

## DNA behavior

New categories have a unique title, description, 2–8 distinct interest tags, one question and four distinct answers. Maximum twelve local categories. Drafts remain hidden; publish adds the category to the current created-college student DNA web. Unpublish/archive removes it from that web; restoring creates a draft. Categories start hidden, preserving the earlier double-tap/long-press interaction and accessible Reveal control. Student selections are kept in a separate local record and never displayed in VP management or exports. They are not personality measurements or compatibility scores.

## Persistence and limits

`VPProvider` owns versioned, canonical `vibecheck.vp-control.v1`. `CommunityDNAProvider` owns `vibecheck.community-dna.v1` for optional student choices. Existing `AdminProvider` owns branding/topic/request metadata. All writes are serialized per provider, validated and applied after successful persistence. Storage errors keep drafts. Request decisions/topic creation and their VP log entry are separate writes: a decision can be saved even if its log write fails. This local log is not a durable tamper-proof audit. A server transaction must couple those operations in production.

Announcements/polls are bounded to thirty each and activity to one hundred entries. Public PNG/JPEG/WebP attachments are actual local static image selections (about 1 MB cap). Video/GIF buttons explain the unconnected pipeline. Poll vote collection, live metrics, push/email notifications, real logout/session revocation and live custom rooms require backend integration. Polls validate and store the closing time; the backend must enforce voting deadlines.

Exports contain public community metadata and summary counts/titles only. No identities, contacts, IDs, photos, student answers or message contents are exported. Logout ends only the navigation preview, retains saved local records and offers Resume.

## Motion and accessibility

Shared outlined SVG doodles, illustrated campus/VP character, staggered tile entrance (340 ms), content entrance (360 ms), gentle 4.8-second float, press springs and DNA reveal fade. Motion stops on blur/background and follows OS reduced motion/manual pause. Core artwork stays visible. Pages reuse the shared safe-area shell, scrolling footer, accessible labelled fields, keyboard-operable buttons, native switches and confirmation sheets.

## Production integration

Before real deployment, enforce ownership and the three-seat cap atomically on the server, scope every operation by authenticated group membership, validate college ownership/verification privately, use protected ID object storage with retention policies, enforce delegated capabilities in backend rules, create immutable audit records, collect aggregated analytics without DMs, and implement audited client E2EE/key/device handling. The provided earlier one-VP schema is not upgraded or deployed here. UI state/localStorage is not authorization. Review real account deletion/recovery and moderation policies separately.
