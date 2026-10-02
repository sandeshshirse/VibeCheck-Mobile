# VibeCheck — Branding and group management

This extends the complete Expo/React Native/TypeScript app with 22 connected pages. It keeps the purple-and-white VP panel, existing onboarding, student flows and privacy boundaries.

```sh
npm ci
npm run web
npm run typecheck
npm run export:web
npm run test:admin
npm run test:branding
```

Use Playwright Chromium for browser tests; set CHROMIUM_PATH if using another executable. `test:admin` prepares the fictional campus fixture. `dist/` includes the browser build: serve it with `python -m http.server 8081 --directory dist` and open http://localhost:8081. This source ZIP is not an APK/IPA.

## Connected pages

| Branding | Group management |
| --- | --- |
| Branding landing | Managed groups with search/category filters |
| Logo upload and 7 editable presets | Create campus club/department/interest group |
| Colour picker with hex fields | Group details and local counts |
| Group name, tagline and icon | Members with original name/username/role filters |
| Light/dark, bold/soft/minimal style | Add verified students / restore approved fixtures |
| Member/VP live preview | Promote moderator or VP |
| More screen previews | Remove member with reason/review note |
| Branding summary | Group settings and individual group mark |
| Publish confirmation | Edit topic name |
| Published state | Group events |
| College information | Create a local event |

The clock-tower school doodle follows the supplied reference: cream facade, gabled roof, two wings, yellow flag, windows, trees, bushes, clouds and stars. It appears on branding landing, identity, preview, college information, managed-group landing and details. CampusArtwork.tsx owns editable school/flag/preset SVGs. A standalone school SVG is included with the previews. Presets: shield, laurel, book, torch, lion, columns and tree. Group identity icons: shield, peace, bolt and heart.

## Main decisions

- The previous five VP tabs remain canonical: Dashboard, Souls, Groups, Analytics, Settings. Branding is accessible from Dashboard, Groups and Settings.
- Branding steps save a draft. The public name/logo/tagline/palette/card theme change only after the final publishing confirmation. Publish is one local AdminProvider write, clearing the draft.
- Light/dark and bold/soft/minimal style apply to public branded community cards. VP panel and the student's global appearance controls retain their separate ownership. Preview theme buttons are temporary; choose the saved default in Theme & style.
- Public surface foregrounds are calculated for contrast. VP primary actions stay the standard accessible purple. Custom colours do not recolour every control.
- PNG/JPEG/WebP logo selection is real and local, about 1 MB maximum. SVG presets are code-owned rather than uploaded untrusted SVG. Reference 5 MB/SVG upload wording is adapted to the existing mobile preview storage limit.
- There is one locally created college community, with up to twenty campus topic groups. All managed groups stay within that college.
- Topic membership and campus membership are distinct. Removing a student from a topic does not remove college membership. Effective topic rosters filter out students removed from the college.
- Add students selects approved active campus fixtures; pending students go through the existing ID-review flow. Campus additions restore previously removed approved fixtures. This UI does not bypass verification, send invites or manufacture real users.
- Creator retains a permanent VP seat. Maximum three VPs includes the creator. Only the creator appoints/removes delegated VPs. Member-removal controls protect every current VP; remove a delegated seat through Manage VPs first. The reference's twelve admins is superseded by the user's three-VP rule.
- Moderator labels apply to future public-group moderation. They do not grant DM access. Their live permissions require backend enforcement. Moderator appointment and member/VP removal confirm first.
- Removal notes are reviewed in the confirmation UI; campus removal reasons appear in the bounded local VP activity message. A full structured moderation audit remains backend work.
- Group settings persist description, category, group mark, posting/invite preferences, public-post approval and notification mute. Actual posting/approval/notification enforcement is not connected. Student invitations never replace ID verification.
- Event cards persist title, descriptive timing (including IST) and venue. They do not schedule notifications or RSVP delivery. Event list is bounded to thirty.

## Source owners

- `src/shared/components/CampusArtwork.tsx`: school, flag, reusable campus marks.
- `src/shared/components/BrandUI.tsx`: public mark/surface, contrast, saved-draft hook.
- `src/features/branding/screens/BrandScreens.tsx`: ten branding pages and college information.
- `src/features/group-management/screens/GroupScreens.tsx`: canonical managed-group and membership pages.
- `src/features/admin-onboarding/state/Admin.tsx`: versioned branding draft/publication, preferences, topic assignments and events; older records migrate with defaults.
- `src/features/vp-control/state/VP.tsx`: protected seats, moderator labels and approval/removal state.
- `src/shared/components/VPDirty.tsx`: shared unsaved-navigation confirmation.

Old VPGroups/VPGroup routes wrap the new group owners. AdminBranding retains its original onboarding page before setup, and opens BrandHome thereafter. GroupBrand/Crest delegate to the public shared BrandSurface/BrandMark. Existing student member previews read the same published branding record.

## Motion and verification

Shared page entrances, press springs, staggered elements, gentle school/flag floating and connected navigation. Artwork stays visible when motion is paused; loops respect OS reduced motion and stop on blur/background. Fixed safe-area footer, scrolling forms, labelled fields, native switches and the shared accessible confirmation sheet are preserved.

Browser coverage includes saved drafts/publishing, invalid fields, failure/retry, public identity, group search/create, membership scope, moderator/VP roles, creator protection, three-seat limit, removal confirmation, settings/event reload, keyboard, 320px and automated WCAG scans. Existing student, admin and VP suites remain required. Android/iOS exports verify compilation; physical-device camera/keyboard behavior remains untested.

Real authentication, institutional verification, authorization rules, live publishing/delivery, scheduled events, analytics and E2EE are not implemented. Private personal messages have no VP viewing/search/export/decryption controls. Backend must enforce these limits before production use.
