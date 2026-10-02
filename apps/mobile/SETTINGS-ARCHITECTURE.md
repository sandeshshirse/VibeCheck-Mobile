# VibeCheck settings architecture

Research date: 1 October 2026. Audience: college students in India, phone-first, English in this UI milestone. Current implementation is a local Expo UI prototype. The user’s Section 8 Settings Parts 1/2 are the visual and option reference. Existing cream/yellow/lavender scrapbook theme and permanent vector doodles are preserved.

## Information architecture

| Group | Options | Current behavior |
|---|---|---|
| Account & security | Profile, college verification, password/login, two-factor authentication, devices/sessions, delete account | Profile edit works locally; account-dependent controls have explanatory pages, without collecting credentials or faking activation |
| Privacy | Profile audience, age, city visibility, last seen, discovery, request audience, Tribe audience, chat requests | Validated local preferences; explicitly not server-enforced visibility |
| Notifications | Requests, messages, Tribe updates, matches, mentions, duels, plans, email, sounds, previews | Local preferences; push, email and sound delivery not connected |
| Quiet hours | Enable, start/end, weekdays, timezone | Validated local schedule, supports overnight periods; delivery not connected |
| Personality Lab | DNA, traits, strengths, growth ideas, insights | Routes into existing DNA owners; self-descriptions are not diagnoses |
| Retake | Category, archive confirmation, history | Atomic archive/reset in the Lab record; 3 sample questions per category; latest 20 archives |
| Tribe settings | Personal announcements, updates, mute; membership, approvals, privacy, members | Per-room alert preferences work; community changes require verified admin role and server enforcement |
| Safety | Blocked accounts, muted preferences, custom hidden words | Sample block affects Discover and relationship actions; blocks hide peer room messages. Custom phrases conceal peer text locally; not automated moderation |
| Appearance/accessibility | Current theme, shared motion pause, device text scaling, text-size example, autoplay preference, language status | Shared motion is functional; other media/language features are clearly distinguished |
| Wellbeing | Quiet schedule, break reminder preference | Preference only; no fabricated screen-time statistics |
| Data & storage | Local JSON export, data saver, permissions, privacy-policy status | User-initiated local export works; native share sheet / web download; no account export service or media cache |
| Support | Help topics, chat/email status, issue/feedback draft | Authored help pages; one local draft with validation; no transmission or ticket ID |
| About | Version, language/platform, policies and community-guideline status | Explicit prototype and unfinished policy status |
| Danger Zone | Search history, hidden profile preference, leave joined plans, delete-account status, reset settings | Confirmed local actions; no fabricated account deletion. Tribe membership absent, so leaving acts on joined local plans |
| Logout | Review, cancel, end/resume preview | Resets navigation to a welcome page; local data preserved; no claim of authenticated sign-out |

## Layers and ownership

1. Settings home groups preferences by purpose and provides local search and optional recent-search history (recorded only on Enter).
2. Leaf pages handle one domain; subdialogs use the shared Sheet for audience selection, unsaved drafts and sensitive action review.
3. SettingsProvider owns validated versioned preference data, sequential writes and shared persistent inline feedback. Writes complete before UI state changes.
4. Existing providers continue owning identity, DNA, Tribes, connections and duels. Retake extends LabProvider; joined-plan departure extends TribesProvider.
5. Security, moderation, notification delivery, real profile visibility, admin permissions and account lifecycle must be enforced by future backend APIs; a client preference alone is never permission enforcement.
6. Reduced motion stays in LabProvider. OS preferences take precedence. Doodles remain visible; animations stop on blur/background.
7. Frame, Action, PrimaryAction and Sheet stay canonical. SettingsUI owns rows, toggles and audience sheets. SettingsArtwork owns original reference-style SVG mascots/object stickers.

## Research and rationale

This is a synthesis for VibeCheck, not a claim that every social app uses the same menu.

- Discord documents account-wide and per-server notification settings, as well as separate OS notification controls. VibeCheck follows the account/Tribe split and separates a saved preference from actual device permission/delivery: https://support.discord.com/hc/en-us/articles/218892547--Mobile-Notifications-Settings-101
- Meta’s Instagram quiet/sleep mode supports chosen days and time ranges. This inspired an explicit schedule instead of only a generic mute switch: https://about.fb.com/news/2023/01/instagram-quiet-mode-manage-your-time-and-focus/
- Discord message requests and per-server privacy controls support separating audience preferences from acceptance of a particular request: https://support.discord.com/hc/en-us/articles/7924992471191-Message-Requests
- Meta’s abuse-protection documentation describes blocking and custom hidden words. This informed distinct blocked-account and phrase-filter tools: https://about.fb.com/news/2022/10/protecting-people-on-instagram-from-abuse/
- Meta’s security overview groups passwords, login alerts, two-factor authentication and sessions. These are planned identity-provider-backed pages here: https://www.meta.com/safety/topics/safety-basics/tools/security/
- Discord documents reduced motion that syncs with the device and can also be enabled in app. VibeCheck keeps its existing global motion owner and device precedence: https://support.discord.com/hc/en-us/articles/360040613412-Reduced-Motion-Setting
- Discord provides account data requests as a deliberate export flow. VibeCheck’s current export is clearly limited to known local preview records: https://support.discord.com/hc/en-us/articles/360004957991-Your-Discord-Data-Package

## Follow-up backend contracts

Before production, define: authenticated ownership; allowed privacy audiences and effective visibility; permission checks for Tribe admins; block semantics across requests, groups and messages; report/moderation/appeal lifecycle; identity-provider MFA and session revocation; push permission and schedule delivery; data retention/export/deletion; verified support contact and legal policies. Do not enable account-dependent controls using client-only state.

## Verification

Runtime evidence: tests/settings.cjs and qa/settings-verification.json. Also run existing Profile, DNA, Discover, connections, friend-round, Tribes and Duel suites to check shared-provider changes. Native exports are compilation checks, not installable builds or physical-device verification.
