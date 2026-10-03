# onboarding

Status: the existing preview journey remains local. Firebase Auth/session routing is connected separately. Local onboarding callables now exist in `backend/functions`, but the student application and VP review screens are not yet connected to them. Firebase mode cannot use local preview approvals to obtain membership.

## Files

- `screens/EntryScreens.tsx`
- `state/Onboarding.tsx`
- `data/onboarding.ts`

## Screen exports

- `EntrySplashScreen`
- `EntryWelcomeScreen`
- `EntryIntroScreen`
- `EntryIcebreakersScreen`
- `EntryRoleScreen`
- `EntrySignInScreen`
- `EntryAlternativeScreen`
- `EntryEmailScreen`
- `EntryCollegesScreen`
- `EntryGroupScreen`
- `EntryIDScreen`
- `EntryConfirmScreen`
- `EntryPendingScreen`
- `EntryRejectedScreen`
- `EntryApprovedScreen`
- `EntryHypeScreen`
- `EntryProfileScreen`
- `EntryAvatarScreen`
- `EntryProfilePreviewScreen`
- `EntryCreatedScreen`
- `EntryVibeIntroScreen`
- `EntryVibeQuestionScreen`
- `EntryVibeResultScreen`
- `EntryHomeScreen`
- `EntryCreateGroupScreen`
- `EntryAdminScreen`
- `EntryAdminReviewScreen`
- `EntryAdminSettingsScreen`
- `EntryHelpScreen`
- `EntryPoliciesScreen`
- `EntryMissingCollegeScreen`

Shared artwork/controls: `../../shared/components`. App route registration: `../../../../App.tsx`.
