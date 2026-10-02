# VibeCheck admin onboarding and portal

Purple and white, editable vector doodles, connected React Native screens. This milestone extends the existing Expo app; it includes its student onboarding, Tribes, Profile, DNA, Duel and Settings source.

## Run

```bash
npm ci
npm run web
# Or Expo Go / a configured Android or iOS development environment:
npm start
```

Browser entry: welcome → intro → two icebreakers → **I’m a group creator**. Use the labelled Google account preview, sample college email and sample OTP **246810**. Supply fictional admin details/ID, create a group, brand it, set access, open the portal. The account/email/OTP flows do not contact an identity provider. No password is collected.

## Reconstructed first half

The supplied Section 11 image covers steps 6–9. The missing content is inferred from supplied VibeCheck Master Project Context, AppFlow, PRD and BackendSchema DOCX files. The older documents call the creator a VP and describe Google sign-in, college email OTP, an application with college role, identity review and committee setup. The current user instruction supersedes their platform-admin approval stage: **the first group creator becomes its admin**. No missing screenshot is claimed to have been recovered, and no Notion page was needed to reconstruct this portion.

| Step | Page | Behavior |
| --- | --- | --- |
| 1 | AdminWelcome | Doodle creator introduction and setup checklist |
| 2 | EntrySignIn | Existing Google/email/phone preview, purple admin variant |
| 3 | EntryEmail | College email and six-digit sample OTP |
| 4 | AdminIdentity | Required name, phone, ID number, college role/year |
| 5 | AdminID | Camera/gallery chooser, replacement/removal, fictional ID fallback |
| 6 | AdminConfirmID | Review private draft, edit, explicit consent |
| 7 | AdminCreateGroup | Name, handle, description, city, email domain, College/Club/Other |
| 8 | AdminBranding / AdminBrandPreview | Actual logo picker, shield fallback, colors, member card preview |
| 9 | AdminAccess / AdminReady | Seven delegated permission preferences, complete setup |

## Portal pages

| Route | UI behavior |
| --- | --- |
| AdminDashboard | Group identity, local counts, links to every admin task |
| AdminRequests / AdminReview | Pending/approved/rejected filters, full fictional ID, approve/reject confirmation, required rejection reason |
| AdminMembers | Owner plus approved sample members, search, confirmed removal |
| AdminAnnouncements / AdminComposeAnnouncement | Validate, review, publish local announcement to shared member preview |
| AdminPolls / AdminComposePoll | Two different required choices, review, local publication; read-only voting preview |
| AdminGroups | Six initial topic groups, add unique local topics, links directly to the six existing Tribe rooms |
| AdminTags | Approve/reject fictional custom tag request |
| AdminAnalytics | Counts computed from local queue, member, publication and group records |
| AdminAccess | Default delegated-admin role preferences; creator ownership remains fixed |
| AdminMemberPreview | Shared logo/name/handle/description, bulletin, polls and topics |
| AdminHelp | Review, ownership, public/private data and integration guidance |

`EntryCreateGroup`, `EntryAdmin`, `EntryAdminReview` and `EntryAdminSettings` are compatibility wrappers pointing to the canonical expanded screens. Old creator progress remains navigable; incomplete new setup may need completion before the portal opens.

## Source ownership

- `src/features/admin-onboarding/screens/AdminScreens.tsx`: all admin route components and form drafts.
- `src/shared/components/AdminUI.tsx`: admin shell, vector shield crest, animated creator hero, shared public GroupBrand.
- `src/features/admin-onboarding/state/Admin.tsx`: validated bounded versioned record, serialized writes, save-before-feedback.
- `src/features/onboarding/state/Onboarding.tsx`: role, sample email checkpoint, own created group and saved entry stage. Private identity/image drafts stay in memory.
- `src/shared/components/Primitives.tsx`, `src/features/dna/screens/LabScreens.tsx`: canonical actions/shell with named admin visual variants.
- `src/features/onboarding/screens/EntryScreens.tsx`: creator routing and shared branding on created-group student discovery/detail/home.

## Public branding and private verification

The community name and logo use one shared component in the portal, member preview and created-group student pages. Logos are public image data stored locally (PNG/JPEG/WebP, about 1 MB maximum). A native gallery photo is encoded as base64, avoiding temporary URI persistence. Private ID photos, real name, phone, email and ID number are not stored; admin entry clears their memory when entering the portal. On reload, private identity steps require re-entry. The request queue uses only fictional fixtures.

Group metadata lives in the new admin record; the entry record retains the created group’s basic catalogue data. They are two separate local commits. If catalogue/stage saving fails after metadata saves, the user remains on the form with retry. A real backend must create ownership, metadata and catalogue together atomically.

Brand colors decorate the public card/crest rather than arbitrary text surfaces. Admin pages retain accessible app colors. Permission switches are defaults for future delegated roles, not controls that grant an account permission. No delegated account or server access is created.

## Animation and accessibility

Shared route entrance, staggered list entrances, a gentle floating hoodie mascot, press springs and SVG doodles. Reduced motion/system preference and pause controls stop decorative movement while preserving illustrations. All screens scroll above safe-area-aware fixed actions. Labelled inputs, text errors, native Switches, keyboard actions and the canonical focus-trapped confirmation Sheet are reused. Dirty branding, group and publication forms protect in-app Back. Browser close/reload is not guarded; unfinished private drafts are intentionally discarded.

## Backend integration still required

Google OAuth client configuration and token verification; email OTP delivery; identity document uploads with short-lived signed access; actual verification policy; uniqueness of college/group/handle; atomic first-creator ownership; server authorization by group and role; transactional membership decisions; member moderation; publication and notification delivery; voting; live analytics; admin audit history. The member bulletin is reachable from the student Home; management routes require the creator setup in the prototype. Client flags are only prototype routing. Device camera/gallery permission and installation behavior need testing on physical devices.

## Verification

`npm run typecheck`, web and native bundle exports, existing UI regression suites, `npm run test:admin`. Test code and QA evidence are included. `tests/admin.cjs` covers the creator branch, private-data persistence exclusion, actual file selection, shared branding, review decisions, local publications, storage failure/retry, restore, access preferences, keyboard, 320px width, reduced motion and WCAG scans. Native exports compile bundles; they are not device certification or an APK/IPA.

## Regenerate visuals

After `npm run export:web`, run `npm run test:admin` to produce the stills, or `npm run preview:admin` to capture 480 animated UI frames. Set `CHROMIUM_PATH` to a compatible installed Chromium when needed. Run `python scripts/make-admin-previews.py` after capturing to rebuild the overview sheets (Pillow required). Encode the animation frames with ffmpeg at 15 fps. Capture frames and browser runtimes are intentionally excluded from the source ZIP.
