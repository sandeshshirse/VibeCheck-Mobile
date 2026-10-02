import { SettingsArt } from "../../../shared/components/SettingsArtwork";
export const settingSections: {
  label: string;
  route: string;
  art: SettingsArt;
  detail: string;
}[] = [
  {
    label: "Account & security",
    route: "SettingsAccount",
    art: "lock",
    detail: "Identity, sign-in and devices",
  },
  {
    label: "Privacy",
    route: "SettingsPrivacy",
    art: "shield",
    detail: "Your profile and interactions",
  },
  {
    label: "Notifications",
    route: "SettingsNotifications",
    art: "bell",
    detail: "Choose what gets your attention",
  },
  {
    label: "Personality Lab",
    route: "SettingsLab",
    art: "flask",
    detail: "DNA, self-descriptions and insights",
  },
  {
    label: "Retake Test",
    route: "SettingsRetake",
    art: "clipboard",
    detail: "Revisit a sample category",
  },
  {
    label: "Tribe Settings",
    route: "SettingsTribes",
    art: "people",
    detail: "Room alerts and community controls",
  },
  {
    label: "Safety & hidden words",
    route: "SettingsSafety",
    art: "eye",
    detail: "Blocked accounts, mute preferences and filters",
  },
  {
    label: "Appearance & accessibility",
    route: "SettingsAppearance",
    art: "screen",
    detail: "Doodles, motion and readable text",
  },
  {
    label: "Time & wellbeing",
    route: "SettingsWellbeing",
    art: "leaf",
    detail: "Quiet hours and reminder preferences",
  },
  {
    label: "Data & storage",
    route: "SettingsData",
    art: "storage",
    detail: "Local export, permissions and data use",
  },
  {
    label: "Support",
    route: "SettingsSupport",
    art: "headset",
    detail: "Help topics and feedback drafts",
  },
  {
    label: "About VibeCheck",
    route: "SettingsAbout",
    art: "gear",
    detail: "Version and planned policies",
  },
  {
    label: "Danger Zone",
    route: "SettingsDanger",
    art: "warning",
    detail: "Review sensitive actions",
  },
  {
    label: "Logout",
    route: "SettingsLogout",
    art: "exit",
    detail: "End the local preview or signed-in account session",
  },
];
export const helpTopics: Record<
  string,
  { title: string; art: SettingsArt; body: string[] }
> = {
  start: {
    title: "Getting started",
    art: "clipboard",
    body: [
      "Start with your profile and a few interests. Open My Vibe DNA to explore four sample worlds.",
      "Discover shows fictional students. Connection requests and mutual friendships stay on this device.",
      "Tribes are topic-based rooms: travel, films, study, campus chat, coding and games. Your messages and plans are local previews.",
    ],
  },
  profile: {
    title: "Account & Profile",
    art: "lock",
    body: [
      "Edit your name, headline, biography and illustrated avatar on Profile. Choose up to six top interest tags.",
      "A real account will need the college verification and sign-in flows. They are not active in this prototype.",
    ],
  },
  tribes: {
    title: "Tribes & Connections",
    art: "people",
    body: [
      "Use a topic room to meet people through a shared interest. Keep posts respectful and avoid sharing another person’s private details.",
      "You can create and join sample plans. Leaving a plan updates the local preview; no other person is notified.",
      "Membership rules and member management belong to the tribe’s authorised admins in the future account system.",
    ],
  },
  vibe: {
    title: "Vibe & Compatibility",
    art: "flask",
    body: [
      "DNA exploration records your selected interests and questionnaire answers. Self-descriptions are your own words, not measured traits.",
      "Duel scores compare choices in a particular question pack. They do not measure the quality of a friendship.",
      "Double tap or long press your DNA card to reveal categories. The visible Reveal control works with keyboard and assistive technology.",
    ],
  },
  tools: {
    title: "Features & Tools",
    art: "gear",
    body: [
      "Explore DNA, send a sample request, create a Tribe plan or start a local Duel.",
      "The in-app motion control pauses decorative animation throughout the prototype. Doodles remain visible.",
      "Use Data & storage to inspect and export your local preview records.",
    ],
  },
  security: {
    title: "Password & login",
    art: "lock",
    body: [
      "This build has no authenticated login or password. No credentials are requested or stored.",
      "A production account screen should use reauthentication before password, email or phone changes, and provide recovery options through the identity provider.",
    ],
  },
  twofactor: {
    title: "Two-factor authentication",
    art: "shield",
    body: [
      "Planned sign-in protection: authenticator or passkey enrollment, verification and recovery codes.",
      "Requires a real authenticated account and a supported identity-provider contract. It cannot be enabled in this prototype.",
      "Never share verification codes or recovery codes with another person. No sample security codes are generated here.",
    ],
  },
  devices: {
    title: "Devices & sessions",
    art: "screen",
    body: [
      "This is a local app preview, not a server-backed session. There are no verified devices or login locations to display.",
      "The production screen will list account sessions with device, last-active time, current-device status and a revoke action that requires confirmation.",
    ],
  },
  permissions: {
    title: "Device permissions",
    art: "shield",
    body: [
      "Notifications: needed for future push alerts. Push delivery is not connected.",
      "Photos or camera: would be requested only when choosing or taking a photo. This build uses illustrated avatars.",
      "Location: would be optional for nearby features. Exact location is not collected in this preview.",
      "The app should ask when a feature needs a permission, explain why, and allow you to continue without optional access.",
    ],
  },
  admin: {
    title: "Tribe membership & admins",
    art: "people",
    body: [
      "Who can join: open membership or approval by the tribe admin.",
      "Approvals: review pending requests before someone joins a private tribe.",
      "Tribe privacy: public discovery or private membership.",
      "Manage members: view roles, appoint authorised moderators and remove members with a reason and confirmation.",
      "These controls require a verified admin role and server enforcement. The local preview has no admin privileges. Personal notification preferences are available now.",
    ],
  },
  privacyPolicy: {
    title: "Privacy policy",
    art: "shield",
    body: [
      "The final policy must describe collected data, purpose, retention, sharing, deletion and contact channels.",
      "No final legal policy has been supplied for VibeCheck. This screen is a placeholder, not a legal agreement.",
      "Local preview records stay on this device unless you explicitly export them.",
    ],
  },
  terms: {
    title: "Terms & community rules",
    art: "clipboard",
    body: [
      "Respect people and their boundaries. Do not target someone with harassment, share private information or impersonate another student.",
      "Use content warnings for spoilers and report harmful behaviour through the future reporting system.",
      "Final terms and moderation/appeal policies are still to be supplied. These draft guidelines are not a legal agreement.",
    ],
  },
  deletion: {
    title: "Delete account",
    art: "trash",
    body: [
      "Account deletion needs an authenticated account, identity verification, server deletion rules and a documented retention policy.",
      "There is no online account to delete in this prototype. Your local preview records are not removed by opening this screen.",
      "Data & storage offers an export of local preview data. Reset settings in Danger Zone affects settings only, preserving profile, DNA, connections and plans.",
    ],
  },
  supportChat: {
    title: "Chat with support",
    art: "headset",
    body: [
      "Live support is not connected in this build. No response time is promised.",
      "You can save a local issue draft from Support. It is not transmitted to a team or given a support-ticket number.",
    ],
  },
  supportEmail: {
    title: "Email support",
    art: "headset",
    body: [
      "A verified VibeCheck support address has not been supplied. No email is sent from this prototype.",
      "Save a feedback draft now; the production support screen can connect it to the verified support channel later.",
    ],
  },
};
