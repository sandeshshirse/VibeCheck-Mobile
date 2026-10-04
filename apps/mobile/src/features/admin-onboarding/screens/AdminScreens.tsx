import { BrandHomeScreen } from "../../branding/screens/BrandScreens";
import { navigateStudentRoute } from "../../../navigation/studentRoutes.cjs";
import * as VP from "../../vp-control/screens/VPScreens";
import { useVP } from "../../vp-control/state/VP";
import { Choices } from "../../../shared/components/VPUI";
import React, { useState, useRef, useEffect } from "react";
import { View, Text, Image, Switch, TextInput, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { chooseImage, imageSelectionError } from "../../../shared/browser/imagePicker";
import { usePreventRemove } from "@react-navigation/native";
import {
  AdminFrame,
  AdminHero,
  GroupBrand,
  Crest,
} from "../../../shared/components/AdminUI";
import {
  EntryField,
  EntryLink,
  EntryNote,
  entryStyles as s,
} from "../../../shared/components/EntryUI";
import {
  Action,
  PrimaryAction,
  Sheet,
  Heading,
} from "../../../shared/components/Primitives";
import {
  EntrySticker,
  EntryMascot,
} from "../../../shared/components/EntryArtwork";
import { Avatar } from "../../../shared/components/Artwork";
import { TribeEntrance } from "../../../shared/components/TribeArtwork";
import { useAdmin, permissions } from "../state/Admin";
import { useOnboarding, EntryStage } from "../../onboarding/state/Onboarding";
import { colors as c } from "../../../shared/theme/tokens";
function useGo(n: any) {
  const e = useOnboarding();
  return async (stage: EntryStage) => {
    if (await e.save({ stage })) n.navigate(stage);
  };
}
function useDirtyGuard(n: any, dirty: boolean) {
  const [pending, setPending] = useState<any>(null);
  usePreventRemove(dirty, ({ data }) => setPending(data.action));
  return (
    <Sheet
      title="Leave your changes?"
      visible={!!pending}
      onClose={() => setPending(null)}
    >
      <Text style={s.text}>Your unsaved edits will be discarded.</Text>
      <EntryLink label="Keep editing" onPress={() => setPending(null)} />
      <EntryLink
        label="Discard changes"
        onPress={() => {
          const a = pending;
          setPending(null);
          n.dispatch(a);
        }}
      />
    </Sheet>
  );
}
export function AdminWelcomeScreen({ navigation }: any) {
  const go = useGo(navigation);
  return (
    <AdminFrame
      navigation={navigation}
      title="BUILD YOUR CAMPUS VIBE"
      step={1}
      action="Begin creator sign-in"
      onAction={() => go("EntrySignIn")}
    >
      <AdminHero
        title="Hey, campus creator!"
        body="Bring your people together. You create the group; you become its first admin."
      />
      <Heading>YOUR SETUP JOURNEY</Heading>
      {[
        "Sign in & verify your college email",
        "Review your identity",
        "Name and brand your community",
        "Set access & open your portal",
      ].map((t, i) => (
        <TribeEntrance key={t} index={i}>
          <View style={s.card}>
            <Text style={s.bold}>
              {i + 1}. {t}
            </Text>
          </View>
        </TribeEntrance>
      ))}
      <EntryNote>
        Creator ownership applies to your new group. Existing communities keep
        their own admins.
      </EntryNote>
    </AdminFrame>
  );
}
export function AdminIdentityScreen({ navigation }: any) {
  const e = useOnboarding(),
    go = useGo(navigation);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const nr = useRef<TextInput>(null);
  return (
    <AdminFrame
      navigation={navigation}
      title="YOUR ADMIN IDENTITY"
      step={4}
      action="Continue to ID review"
      onAction={() => {
        const er: Record<string, string> = {};
        if (e.draft.realName.trim().length < 3)
          er.name = "Enter your full name.";
        if (!/^\+?[\d\s-]{10,16}$/.test(e.draft.phone))
          er.phone = "Enter a valid phone number.";
        if (!e.draft.roll.trim()) er.id = "Enter your college ID number.";
        if (!e.draft.branch.trim())
          er.role = "Enter your college role or year.";
        setErrors(er);
        if (Object.keys(er).length) nr.current?.focus();
        else go("AdminID");
      }}
    >
      <AdminHero
        title="Real person. Real community."
        body="These private details are for verification, separate from your public group branding."
      />
      <EntryField
        inputRef={nr}
        label="Admin full name"
        value={e.draft.realName}
        onChange={(v) => e.setDraft((d) => ({ ...d, realName: v }))}
        error={errors.name}
      />
      <EntryField
        label="Admin phone number"
        value={e.draft.phone}
        onChange={(v) => e.setDraft((d) => ({ ...d, phone: v }))}
        keyboardType="phone-pad"
        error={errors.phone}
      />
      <EntryField
        label="College ID number"
        value={e.draft.roll}
        onChange={(v) => e.setDraft((d) => ({ ...d, roll: v }))}
        error={errors.id}
      />
      <EntryField
        label="College role or year"
        value={e.draft.branch}
        onChange={(v) => e.setDraft((d) => ({ ...d, branch: v }))}
        error={errors.role}
      />
      <EntryLink
        label="Use fictional admin details"
        onPress={() =>
          e.setDraft((d) => ({
            ...d,
            realName: "Rahul Sharma",
            phone: "9876543210",
            roll: "ICEM/ADM/2024/12345",
            branch: "Student community creator",
          }))
        }
      />
      <EntryNote>
        Private identity stays in session memory. Reloading requires re-entry.
        Google and email verification are labelled previews.
      </EntryNote>
    </AdminFrame>
  );
}
export function AdminIDScreen({ navigation }: any) {
  const e = useOnboarding(),
    go = useGo(navigation);
  const [error, setError] = useState("");
  const pick = async (camera: boolean) => {
    try {
      if (camera && Platform.OS === "web") {
        setError("Use the gallery upload in this browser.");
        return;
      }
      const permission = Platform.OS === "web" ? { granted: true } : camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError(
          "Photo access denied. Allow access in device settings or use the fictional ID.",
        );
        return;
      }
      const r = camera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            quality: 0.6,
          })
        : await chooseImage({
            mediaTypes: ["images"],
            quality: 0.6,
          });
      if (!r.canceled) {
        e.setDraft((d) => ({ ...d, photo: r.assets[0].uri }));
        setError("");
      }
    } catch (error) {
      setError(imageSelectionError(error, "Could not open photos. Try the gallery or sample ID."));
    }
  };
  return (
    <AdminFrame
      navigation={navigation}
      title="VERIFY YOUR COLLEGE ID"
      step={5}
      action="Review admin ID details"
      onAction={() => {
        if (!e.draft.photo) {
          setError("Add an ID photo or use the fictional sample.");
          return;
        }
        go("AdminConfirmID");
      }}
    >
      <AdminHero
        title="Keep it clear."
        body="Include your photo, college name and ID number. No OCR or real upload occurs in this preview."
      />
      {e.draft.photo ? (
        <View style={s.card}>
          {e.draft.photo === "sample" ? (
            <SampleID name={e.draft.realName} id={e.draft.roll} />
          ) : (
            <Image
              source={{ uri: e.draft.photo }}
              accessibilityLabel="Private ID photo preview"
              style={{ height: 220, width: "100%", resizeMode: "contain" }}
            />
          )}
          <EntryLink
            label="Remove admin ID photo"
            onPress={() => e.setDraft((d) => ({ ...d, photo: "" }))}
          />
        </View>
      ) : (
        <View style={[s.card, { alignItems: "center" }]}>
          <EntrySticker kind="id" size={140} />
          <Text style={s.text}>Your ID preview appears here</Text>
        </View>
      )}
      <EntryLink label="Capture admin ID" onPress={() => pick(true)} />
      <EntryLink label="Upload admin ID photo" onPress={() => pick(false)} />
      <EntryLink
        label="Use fictional admin ID"
        onPress={() => e.setDraft((d) => ({ ...d, photo: "sample" }))}
      />
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
    </AdminFrame>
  );
}
function SampleID({
  name = "Aarohi Patil",
  id = "SAMPLE/2026/001",
}: {
  name?: string;
  id?: string;
}) {
  return (
    <View style={[s.card, { backgroundColor: c.white }]}>
      <Text style={s.bold}>COLLEGE ID · FICTIONAL SAMPLE</Text>
      <View style={s.row}>
        <EntryMascot size={85} />
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={s.bold}>{name}</Text>
          <Text style={s.small}>{id}</Text>
          <Text style={s.small}>Campus community · sample only</Text>
        </View>
      </View>
      <View style={{ height: 9, backgroundColor: c.mint }} />
    </View>
  );
}
export function AdminConfirmIDScreen({ navigation }: any) {
  const e = useOnboarding(),
    go = useGo(navigation);
  const [consent, setConsent] = useState(false),
    [error, setError] = useState("");
  return (
    <AdminFrame
      navigation={navigation}
      title="CONFIRM ID DETAILS"
      step={6}
      action="Confirm admin identity"
      onAction={() => {
        if (!e.draft.photo || !e.draft.realName) {
          setError(
            "Your private draft was cleared. Return to identity and recapture your ID.",
          );
          return;
        }
        if (!consent) {
          setError(
            "Confirm you are using details you have permission to review.",
          );
          return;
        }
        go("AdminCreateGroup");
      }}
    >
      {e.draft.photo === "sample" ? (
        <SampleID name={e.draft.realName} id={e.draft.roll} />
      ) : e.draft.photo ? (
        <Image
          source={{ uri: e.draft.photo }}
          accessibilityLabel="Admin ID review"
          style={{ height: 220, width: "100%", resizeMode: "contain" }}
        />
      ) : (
        <EntryNote>No private ID remains after reload.</EntryNote>
      )}
      {[
        ["Name", e.draft.realName],
        ["ID number", e.draft.roll],
        ["College role", e.draft.branch],
        ["Phone", e.draft.phone],
      ].map(([k, v]) => (
        <View style={s.card} key={k}>
          <Text style={s.small}>{k}</Text>
          <Text style={s.bold}>{v || "Re-enter required"}</Text>
        </View>
      ))}
      <EntryLink
        label="Edit private identity"
        onPress={() => navigation.navigate("AdminIdentity")}
      />
      <View style={s.row}>
        <Switch
          accessibilityLabel="Confirm permission to review admin ID"
          value={consent}
          onValueChange={setConsent}
          trackColor={{ false: c.line, true: c.purple }}
          thumbColor={c.white}
          {...(Platform.OS === "web" ? { activeThumbColor: c.white } : {})}
        />
        <Text style={[s.text, { flex: 1 }]}>
          I confirm these details and permit this local review.
        </Text>
      </View>
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
    </AdminFrame>
  );
}
export function AdminCreateGroupScreen({ navigation }: any) {
  const vp = useVP();
  const a = useAdmin(),
    e = useOnboarding(),
    go = useGo(navigation);
  const [name, setName] = useState(
      a.data.name || e.data.customCollege?.name || "",
    ),
    [handle, setHandle] = useState(a.data.handle),
    [description, setDescription] = useState(a.data.description),
    [type, setType] = useState(a.data.type),
    [city, setCity] = useState(e.data.customCollege?.city || ""),
    [domain, setDomain] = useState(e.data.customCollege?.domain || ""),
    [error, setError] = useState(""),
    [committed, setCommitted] = useState(false);
  const guard = useDirtyGuard(
    navigation,
    !committed &&
      (name !== a.data.name ||
        handle !== a.data.handle ||
        description !== a.data.description),
  );
  return (
    <AdminFrame
      navigation={navigation}
      vpPermission="groups"
      title="CREATE YOUR GROUP"
      portal={a.data.ready}
      step={a.data.ready ? undefined : 7}
      action="Save group & continue"
      onAction={async () => {
        if (!vp.can("groups")) return;
        if (!e.data.verified) {
          setError("Complete creator email verification first.");
          return;
        }
        if (
          name.trim().length < 3 ||
          !/^([a-z0-9][a-z0-9._]{2,29})$/.test(handle) ||
          !description.trim() ||
          !city.trim() ||
          !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(domain)
        ) {
          setError(
            "Enter a name, unique-style handle (3–30 lowercase letters, numbers, dots or underscores), description, city and valid email domain.",
          );
          return;
        }
        if (
          !(await a.save({
            name: name.trim(),
            handle,
            description: description.trim(),
            type,
          }))
        )
          return;
        setCommitted(true);
        if (
          await e.save({
            collegeId: "created",
            customCollege: {
              id: "created",
              name: name.trim(),
              city: city.trim(),
              domain: domain.toLowerCase(),
              label: "YOUR CAMPUS",
              members: 1,
              description: description.trim(),
              creator: true,
            },
            stage: "AdminBranding",
          })
        )
          navigation.navigate("AdminBranding");
      }}
    >
      <AdminHero
        title="Make a home for your people."
        body="Your group name and logo appear together on the member-facing community page."
      />
      <EntryField
        label="Group / Community Name"
        value={name}
        onChange={setName}
        maxLength={90}
      />
      <EntryField
        label="Group Handle (unique)"
        value={handle}
        onChange={(v) => setHandle(v.toLowerCase().replace(/^@/, ""))}
        maxLength={30}
      />
      <EntryField
        label="Short Description"
        value={description}
        onChange={setDescription}
        multiline
        maxLength={120}
      />
      <EntryField
        label="Community city"
        value={city}
        onChange={setCity}
        maxLength={60}
      />
      <EntryField
        label="Community college email domain"
        value={domain}
        onChange={setDomain}
        keyboardType="email-address"
        maxLength={90}
      />
      <Heading>GROUP TYPE</Heading>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {["College", "Club", "Other"].map((t) => (
          <Action
            key={t}
            label={t}
            selected={type === t}
            onPress={() => setType(t)}
            style={[
              s.chip,
              {
                minHeight: 44,
                justifyContent: "center",
                backgroundColor: type === t ? c.lavender : c.white,
              },
            ]}
          >
            <Text style={s.bold}>
              {type === t ? "✓ " : ""}
              {t}
            </Text>
          </Action>
        ))}
      </View>
      <EntryLink
        label="Use sample community"
        onPress={() => {
          setName("ICEM Vibes");
          setHandle("icem.vibes");
          setDescription(
            "A community for campus conversations, shared plans and real connections.",
          );
          setCity("Pune");
          setDomain("icem.ac.in");
        }}
      />
      <EntryNote>
        Availability and duplicate-college checks require the backend. This
        creates a local group preview with you as its owner.
      </EntryNote>
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      {guard}
    </AdminFrame>
  );
}
export function AdminBrandingScreen(p: any) {
  const a = useAdmin();
  return a.data.ready ? (
    <BrandHomeScreen {...p} />
  ) : (
    <AdminSetupBranding {...p} />
  );
}
function AdminSetupBranding({ navigation }: any) {
  const vp = useVP();
  const a = useAdmin(),
    e = useOnboarding();
  const [logo, setLogo] = useState(a.data.logo),
    [primary, setPrimary] = useState(a.data.primary),
    [secondary, setSecondary] = useState(a.data.secondary),
    [accent, setAccent] = useState(a.data.accent),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const dirty =
    logo !== a.data.logo ||
    primary !== a.data.primary ||
    secondary !== a.data.secondary ||
    accent !== a.data.accent;
  const guard = useDirtyGuard(navigation, dirty && !saved);
  async function pick() {
    try {
      const r = await chooseImage({
        mediaTypes: ["images"],
        quality: 0.65,
        base64: true,
      });
      if (r.canceled) return;
      const v = r.assets[0];
      if (!v.base64 || v.base64.length > 1400000) {
        setError(
          "Choose an image smaller than about 1 MB, or use the shield logo.",
        );
        return;
      }
      const mime =
        v.mimeType === "image/png"
          ? "png"
          : v.mimeType === "image/webp"
            ? "webp"
            : "jpeg";
      setLogo(`data:image/${mime};base64,${v.base64}`);
      setError("");
    } catch (error) {
      setError(imageSelectionError(error, "Could not open your photos. Try again."));
    }
  }
  return (
    <AdminFrame
      navigation={navigation}
      vpPermission="branding"
      title="BRAND YOUR COMMUNITY"
      portal={a.data.ready}
      step={a.data.ready ? undefined : 8}
      action="Save & preview branding"
      onAction={async () => {
        if (!vp.can("branding")) return;
        if (
          ![primary, secondary, accent].every((v) => /^#[a-f\d]{6}$/i.test(v))
        ) {
          setError("Use six-digit hexadecimal colors, for example #7152A3.");
          return;
        }
        if (await a.save({ logo, primary, secondary, accent })) {
          setSaved(true);
          navigation.navigate("AdminBrandPreview");
        }
      }}
    >
      <AdminHero
        title="A little identity. A lot of vibe."
        body="Upload your public logo and choose your community’s colors."
      />
      <View
        style={[s.card, { alignItems: "center", backgroundColor: c.white }]}
      >
        {logo ? (
          <Image
            source={{ uri: logo }}
            accessibilityLabel="Draft community logo"
            style={{ width: 150, height: 150, resizeMode: "contain" }}
          />
        ) : (
          <Crest size={150} />
        )}
        <EntryLink label="Change community logo" onPress={pick} />
        <EntryLink label="Use shield logo" onPress={() => setLogo("")} />
      </View>
      <EntryField
        label="Primary Color"
        value={primary}
        onChange={setPrimary}
        maxLength={7}
      />
      <EntryField
        label="Secondary Color"
        value={secondary}
        onChange={setSecondary}
        maxLength={7}
      />
      <EntryField
        label="Accent Color"
        value={accent}
        onChange={setAccent}
        maxLength={7}
      />
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 20 }}>
        {[primary, secondary, accent].map((v, i) => (
          <View
            key={i}
            accessibilityRole="image"
            accessibilityLabel={`Color swatch ${i + 1}`}
            style={{
              width: 60,
              height: 30,
              borderWidth: 1,
              borderColor: c.ink,
              backgroundColor: /^#[a-f\d]{6}$/i.test(v) ? v : c.white,
            }}
          />
        ))}
      </View>
      <EntryNote>
        Brand colors decorate the community card. App text and action colors
        retain accessible contrast.
      </EntryNote>
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      {guard}
    </AdminFrame>
  );
}
export function AdminBrandPreviewScreen({ navigation }: any) {
  const a = useAdmin(),
    go = useGo(navigation);
  return (
    <AdminFrame
      navigation={navigation}
      title="YOUR BRAND, IN THE WILD"
      action={a.data.ready ? "Open member view" : "Continue to access settings"}
      onAction={() =>
        a.data.ready
          ? navigateStudentRoute(navigation, "AdminMemberPreview")
          : go("AdminAccess")
      }
    >
      <GroupBrand />
      <EntryNote>
        This exact shared card is used in your member-facing community preview.
      </EntryNote>
      <EntryLink
        label="Edit branding"
        onPress={() => navigation.navigate("AdminBranding")}
      />
    </AdminFrame>
  );
}
export function AdminAccessScreen(p: any) {
  const a = useAdmin();
  return a.data.ready ? (
    <VP.VPAccessScreen {...p} />
  ) : (
    <AdminSetupAccess {...p} />
  );
}
function AdminSetupAccess({ navigation }: any) {
  const vp = useVP();
  const a = useAdmin(),
    go = useGo(navigation);
  const [access, setAccess] = useState(a.data.access),
    [saved, setSaved] = useState(false);
  const wasReady = useRef(a.data.ready);
  const guard = useDirtyGuard(
    navigation,
    !saved && access.some((v, i) => v !== a.data.access[i]),
  );
  useEffect(() => {
    if (saved && wasReady.current) navigation.goBack();
  }, [saved, navigation]);
  return (
    <AdminFrame
      navigation={navigation}
      title="ACCESS SETTINGS"
      portal={a.data.ready}
      step={a.data.ready ? undefined : 9}
      action={a.data.ready ? "Save access settings" : "Complete setup"}
      onAction={async () => {
        const keys = [
          "members",
          "verify",
          "announcements",
          "polls",
          "analytics",
          "groups",
          "branding",
        ] as const;
        const delegated = { ...vp.data.permissions };
        keys.forEach((k, i) => (delegated[k] = access[i]));
        if (
          !(await vp.commit(
            { permissions: delegated },
            "Configured delegated VP access",
            undefined,
            true,
          ))
        )
          return;
        if (await a.save({ access, ready: true })) {
          setSaved(true);
          if (!wasReady.current) go("AdminReady");
        }
      }}
    >
      <AdminHero
        title="Give helpers the right tools."
        body="Set the default abilities for future delegated admins. You retain group ownership."
      />
      <Heading>DELEGATED ADMIN PERMISSIONS</Heading>
      <View style={s.card}>
        {permissions.map((label, i) => (
          <View key={label} style={[s.row, { paddingVertical: 9 }]}>
            <Text style={[s.text, { flex: 1 }]}>{label}</Text>
            <Switch
              accessibilityLabel={label}
              value={access[i]}
              onValueChange={(v) =>
                setAccess((x) => x.map((b, j) => (j === i ? v : b)))
              }
              trackColor={{ false: c.line, true: c.purple }}
              thumbColor={c.white}
              {...(Platform.OS === "web" ? { activeThumbColor: c.white } : {})}
            />
          </View>
        ))}
      </View>
      <EntryNote>
        These are saved role-design preferences. No delegated account is
        created. Production permissions must be enforced by the server for this
        group.
      </EntryNote>
      {guard}
    </AdminFrame>
  );
}
export function AdminReadyScreen({ navigation }: any) {
  const e = useOnboarding(),
    go = useGo(navigation);
  return (
    <AdminFrame
      navigation={navigation}
      title="YOUR CAMPUS IS READY"
      action="Open admin portal"
      onAction={() => {
        e.clearPrivate();
        go("AdminDashboard");
      }}
    >
      <TribeEntrance float>
        <View style={{ alignItems: "center", marginBottom: 24 }}>
          <EntrySticker kind="confetti" size={145} />
        </View>
      </TribeEntrance>
      <GroupBrand />
      <EntryNote>
        You are the first creator and owner of this local community. Your
        private ID draft is cleared when you enter the portal.
      </EntryNote>
    </AdminFrame>
  );
}
export function AdminDashboardScreen(p: any) {
  return <VP.VPDashboardScreen {...p} />;
}
export function AdminRequestsScreen(p: any) {
  return <VP.VPSoulsScreen {...p} />;
}
export function AdminReviewScreen(p: any) {
  return (
    <VP.VPSoulScreen
      {...p}
      route={{
        ...p.route,
        params: { ...p.route?.params, id: p.route?.params?.id },
      }}
    />
  );
}
export function AdminMembersScreen(p: any) {
  return <VP.VPSoulsScreen {...p} />;
}

export function AdminAnnouncementsScreen(p: any) {
  return <VP.VPAnnouncementsScreen {...p} />;
}
export function AdminPollsScreen(p: any) {
  return <VP.VPPollsScreen {...p} />;
}

export function AdminComposeAnnouncementScreen(p: any) {
  return <VP.VPComposeAnnouncementScreen {...p} />;
}
export function AdminComposePollScreen(p: any) {
  return <VP.VPComposePollScreen {...p} />;
}
export function AdminGroupsScreen(p: any) {
  return <VP.VPGroupsScreen {...p} />;
}
export function AdminTagsScreen({ navigation }: any) {
  const vp = useVP();
  const a = useAdmin();
  return (
    <AdminFrame
      navigation={navigation}
      title="TAG REQUESTS"
      portal
      vpPermission="dna"
    >
      <AdminHero
        title="New interests are welcome."
        body="Review the fictional custom-tag request. Decisions stay in this local queue."
      />
      {a.data.tags.map((t) => (
        <View style={s.card} key={t.name}>
          <Text style={s.bold}>#{t.name}</Text>
          <Text style={s.text}>Status: {t.status}</Text>
          {t.status === "pending" &&
            ["approved", "rejected"].map((v) => (
              <EntryLink
                key={v}
                label={`${v === "approved" ? "Approve" : "Reject"} sample tag`}
                disabled={a.busy}
                onPress={() => {
                  if (vp.can("dna")) a.save({ tags: [{ ...t, status: v }] });
                }}
              />
            ))}
        </View>
      ))}
    </AdminFrame>
  );
}
export function AdminAnalyticsScreen(p: any) {
  return <VP.VPAnalyticsScreen {...p} />;
}
export function AdminMemberPreviewScreen({ navigation }: any) {
  const a = useAdmin(),
    vp = useVP(),
    e = useOnboarding();
  const [audience, setAudience] = useState("All Souls");
  const posts = vp.data.announcements.filter(
    (p) => p.audience === "All Souls" || p.audience === audience,
  );
  const polls = vp.data.polls.filter(
    (p) => p.audience === "All Souls" || p.audience === audience,
  );
  if (e.data.collegeId !== "created" || !e.data.customCollege)
    return (
      <AdminFrame
        navigation={navigation}
        publicView
        title="COMMUNITY UNAVAILABLE"
      >
        <EntryNote>
          Join your own created-college preview to view this bulletin.
        </EntryNote>
      </AdminFrame>
    );
  return (
    <AdminFrame
      navigation={navigation}
      publicView
      title="YOUR COMMUNITY / MEMBER VIEW"
    >
      <GroupBrand />
      <Choices
        label="Member preview audience"
        value={audience}
        options={["All Souls", ...a.data.zones]}
        onChange={setAudience}
      />
      <Text style={s.small}>
        Read-only local preview; selecting a topic does not grant membership.
      </Text>
      <Heading>CAMPUS BULLETIN</Heading>
      {posts.map((p) => (
        <View key={p.id} style={s.card}>
          <Text style={s.bold}>{p.title}</Text>
          <Text style={s.text}>{p.body}</Text>
          <Text style={s.small}>{p.audience}</Text>
          {!!p.media && (
            <Image
              source={{ uri: p.media }}
              accessibilityLabel="Published announcement image"
              style={{ width: "100%", height: 180, borderRadius: 14 }}
            />
          )}
        </View>
      ))}
      {a.data.announcements.map((r, i) => (
        <View key={i} style={s.card}>
          <Text style={s.bold}>{r.title}</Text>
          <Text style={s.text}>{r.body}</Text>
        </View>
      ))}
      {!a.data.announcements.length && !posts.length && (
        <EntryNote>Your campus announcements will appear here.</EntryNote>
      )}
      <Heading>COMMUNITY POLLS</Heading>
      {polls.map((p) => (
        <View key={p.id} style={s.card}>
          <Text style={s.bold}>{p.question}</Text>
          {p.options.map((o) => (
            <Text key={o} style={s.text}>
              ○ {o}
            </Text>
          ))}
          <Text style={s.small}>
            {p.audience} ·{" "}
            {p.closed
              ? "Closed"
              : p.ends < Date.now()
                ? "Closing time passed"
                : "Open preview"}{" "}
            · voting not connected
          </Text>
        </View>
      ))}
      <EntryLink
        label="Explore community DNA categories"
        onPress={() => navigation.navigate("VPCommunityDNA")}
      />
      {a.data.polls.map((r, i) => (
        <View key={i} style={s.card}>
          <Text style={s.bold}>{r.question}</Text>
          {r.options.map((o) => (
            <Text key={o} style={s.text}>
              ○ {o}
            </Text>
          ))}
          <Text style={s.small}>
            Read-only poll preview · voting not connected
          </Text>
        </View>
      ))}
      <Heading>FIND YOUR TRIBE</Heading>
      {a.data.zones.map((z) => (
        <Text style={[s.text, { marginBottom: 10 }]} key={z}>
          ✦ {z}
        </Text>
      ))}
      <EntryLink
        label="Browse connected Tribes"
        onPress={() => navigateStudentRoute(navigation, "Tribes")}
      />
    </AdminFrame>
  );
}
export function AdminHelpScreen(p: any) {
  return <VP.VPHelpScreen {...p} />;
}
