import React, { useState, useRef } from "react";
import { navigateStudentRoute } from "../../../navigation/studentRoutes.cjs";
import { View, Text, TextInput } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { chooseImage, imageSelectionError } from "../../../shared/browser/imagePicker";
import { VPFrame, Choices } from "../../../shared/components/VPUI";
import {
  EntryField,
  EntryLink,
  EntryNote,
  entryStyles as s,
} from "../../../shared/components/EntryUI";
import {
  Sheet,
  PrimaryAction,
  Action,
  Heading,
} from "../../../shared/components/Primitives";
import {
  SchoolHero,
  CampusFlag,
  CampusMark,
} from "../../../shared/components/CampusArtwork";
import {
  BrandMark,
  BrandSurface,
  useBrandStep,
  currentBrand,
} from "../../../shared/components/BrandUI";
import { useAdmin, BrandConfig } from "../../admin-onboarding/state/Admin";
import { useVP } from "../../vp-control/state/VP";
import { useCampusSouls } from "../../../shared/components/VPUI";
import { useOnboarding } from "../../onboarding/state/Onboarding";
import { VPHero } from "../../../shared/components/VPArtwork";
import { colors as c } from "../../../shared/theme/tokens";
export function BrandHomeScreen({ navigation }: any) {
  const a = useAdmin();
  const [reset, setReset] = useState(false);
  return (
    <VPFrame
      navigation={navigation}
      title="YOUR CAMPUS, YOUR VIBE"
      permission="branding"
    >
      <SchoolHero body="Build a campus identity your people recognize." />
      {[
        [
          "BrandLogo",
          "Logo & identity",
          "Upload a logo or choose a campus mark.",
        ],
        ["BrandColors", "Colours & theme", "Choose your campus palette."],
        [
          "BrandIdentity",
          "Group identity",
          "Set the name, tagline and group icon.",
        ],
        [
          "BrandStyle",
          "Theme & style",
          "Try light, dark, bold, soft or minimal.",
        ],
        [
          "BrandPreview",
          "Live preview",
          "See the current draft in member and VP views.",
        ],
        [
          "BrandSummary",
          "Review & publish",
          "Confirm what changes for your community.",
        ],
      ].map(([route, title, body], i) => (
        <View
          key={route}
          style={[
            s.card,
            { backgroundColor: [c.lavender, c.yellow, c.mint][i % 3] },
          ]}
        >
          <EntryLink label={title} onPress={() => navigation.navigate(route)} />
          <Text style={s.text}>{body}</Text>
        </View>
      ))}
      <Text style={s.small}>
        {a.data.brandDraft
          ? "A branding draft is saved on this device. Published branding stays unchanged until you publish."
          : "No unpublished branding draft."}
      </Text>
      {a.data.brandDraft && (
        <EntryLink
          label="Discard saved branding draft"
          onPress={() => setReset(true)}
        />
      )}
      <EntryLink
        label="College information"
        onPress={() => navigation.navigate("CollegeInfo")}
      />
      <Sheet
        title="Discard this branding draft?"
        visible={reset}
        onClose={() => setReset(false)}
      >
        <Text style={s.text}>
          Your published community identity stays as it is. The saved draft will
          be removed.
        </Text>
        <PrimaryAction
          tone="admin"
          label="Discard branding draft"
          onPress={async () => {
            if (await a.save({ brandDraft: null })) setReset(false);
          }}
        />
      </Sheet>
    </VPFrame>
  );
}
export function BrandLogoScreen({ navigation }: any) {
  const x = useBrandStep(navigation, "BrandColors");
  async function pick() {
    try {
      const r = await chooseImage({
        mediaTypes: ["images"],
        base64: true,
        quality: 0.65,
      });
      if (r.canceled) return;
      const a = r.assets[0];
      if (
        !a.base64 ||
        a.base64.length > 1400000 ||
        (a.mimeType &&
          !["image/png", "image/jpeg", "image/webp"].includes(a.mimeType))
      ) {
        x.setError("Choose a PNG, JPEG or WebP image smaller than about 1 MB.");
        return;
      }
      x.setDraft({
        ...x.draft,
        logo: `data:${a.mimeType || "image/jpeg"};base64,${a.base64}`,
      });
      x.setError("");
    } catch (error) {
      x.setError(imageSelectionError(error, "Could not open your photos. Try again."));
    }
  }
  return (
    <VPFrame
      navigation={navigation}
      title="YOUR CAMPUS LOGO"
      permission="branding"
      action="Save logo & continue"
      onAction={x.save}
    >
      <VPHero
        kind="shield"
        title="Give your campus a signature."
        body="Choose a permanent illustrated mark or upload your public college logo."
      />
      <View
        style={[
          s.card,
          { alignItems: "center", borderStyle: "dashed", padding: 30 },
        ]}
      >
        <BrandMark config={x.draft} size={140} />
      </View>
      <EntryLink label="Upload campus logo" onPress={pick} />
      {x.draft.logo && (
        <EntryLink
          label="Remove uploaded campus logo"
          onPress={() => x.setDraft({ ...x.draft, logo: "" })}
        />
      )}
      <EntryNote>
        PNG, JPEG or WebP · about 1 MB maximum in this local preview. SVG
        presets below remain crisp at every size.
      </EntryNote>
      <Heading>OR CHOOSE A PRESET</Heading>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {["shield", "laurel", "book", "torch", "lion", "columns", "tree"].map(
          (p) => (
            <Action
              key={p}
              label={`Logo preset ${p}`}
              selected={!x.draft.logo && x.draft.preset === p}
              onPress={() =>
                x.setDraft({ ...x.draft, preset: p, icon: "shield", logo: "" })
              }
              style={[
                s.card,
                {
                  width: "47%",
                  alignItems: "center",
                  backgroundColor:
                    !x.draft.logo && x.draft.preset === p
                      ? c.lavender
                      : c.white,
                },
              ]}
            >
              <CampusMark preset={p} />
              <Text style={s.bold}>{p}</Text>
            </Action>
          ),
        )}
      </View>
      {x.error && (
        <Text role="alert" style={s.error}>
          {x.error}
        </Text>
      )}
      {x.guard}
    </VPFrame>
  );
}
export function BrandColorsScreen({ navigation }: any) {
  const refs = {
    primary: useRef<TextInput>(null),
    secondary: useRef<TextInput>(null),
    accent: useRef<TextInput>(null),
  };
  const x = useBrandStep(navigation, "BrandIdentity");
  return (
    <VPFrame
      navigation={navigation}
      title="COLOURS OF YOUR CAMPUS"
      permission="branding"
      action="Save colours & continue"
      onAction={async () => {
        const invalid = (["primary", "secondary", "accent"] as const).find(
          (k) => !/^#[a-f\d]{6}$/i.test(x.draft[k]),
        );
        if (invalid) {
          x.setError("Use six-digit hex colours, for example #7152A3.");
          refs[invalid].current?.focus();
          return;
        }
        await x.save();
      }}
    >
      <VPHero
        kind="campus"
        title="Make the campus feel like yours."
        body="Colours style public cards and the brand mark. VP action colours remain accessible and consistent."
      />
      {(["primary", "secondary", "accent"] as const).map((k) => (
        <View key={k}>
          <Heading>{k.toUpperCase()} COLOUR</Heading>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 14,
            }}
          >
            {[
              c.purple,
              c.yellow,
              "#EF879C",
              "#6D9E45",
              "#559BCE",
              c.lavender,
              c.mint,
              "#EFA86E",
            ].map((color) => (
              <Action
                key={color}
                label={`${k} colour ${color}`}
                selected={x.draft[k] === color}
                onPress={() => x.setDraft({ ...x.draft, [k]: color })}
                style={{
                  borderWidth: 2,
                  borderColor: x.draft[k] === color ? c.ink : c.line,
                  borderRadius: 24,
                  padding: 8,
                  minHeight: 48,
                  backgroundColor: c.white,
                }}
              >
                <View
                  style={{
                    backgroundColor: color,
                    width: 25,
                    height: 25,
                    borderRadius: 20,
                  }}
                />
                <Text style={s.small}>
                  {x.draft[k] === color ? "✓ " : ""}
                  {color}
                </Text>
              </Action>
            ))}
          </View>
          <EntryField
            label={`Brand ${k} hex colour`}
            inputRef={refs[k]}
            error={
              x.error && !/^#[a-f\d]{6}$/i.test(x.draft[k])
                ? x.error
                : undefined
            }
            value={x.draft[k]}
            onChange={(val) => x.setDraft({ ...x.draft, [k]: val })}
            maxLength={7}
          />
        </View>
      ))}
      <BrandMark config={x.draft} />
      <EntryNote>
        Use six-digit hex colours. Arbitrary colours appear only on surfaces
        with computed readable foregrounds.
      </EntryNote>
      <EntryLink
        label="Validate custom colours"
        onPress={() => {
          x.setError(
            [x.draft.primary, x.draft.secondary, x.draft.accent].every((h) =>
              /^#[a-f\d]{6}$/i.test(h),
            )
              ? ""
              : "Use six-digit hex colours, for example #7152A3.",
          );
        }}
      />
      {x.error && (
        <Text role="alert" style={s.error}>
          {x.error}
        </Text>
      )}
      {x.guard}
    </VPFrame>
  );
}
export function BrandIdentityScreen({ navigation }: any) {
  const x = useBrandStep(navigation, "BrandStyle"),
    input = useRef<TextInput>(null);
  const a = useAdmin();
  const [type, setType] = useState(a.data.type);
  return (
    <VPFrame
      navigation={navigation}
      title="GROUP IDENTITY"
      permission="branding"
      action="Save identity & continue"
      onAction={async () => {
        if (x.draft.name.trim().length < 3) {
          x.setError("Enter a group name of at least 3 characters.");
          input.current?.focus();
          return;
        }
        x.setDraft({ ...x.draft, name: x.draft.name.trim() });
        await x.save();
      }}
    >
      <SchoolHero
        title="One campus. One identity."
        body="The name, logo and tagline appear in member views after publishing."
      />
      <EntryField
        label="Brand group name"
        error={x.error || undefined}
        value={x.draft.name}
        onChange={(name) => x.setDraft({ ...x.draft, name })}
        maxLength={90}
        inputRef={input}
      />
      <EntryField
        label="Brand tagline (optional)"
        value={x.draft.tagline}
        onChange={(tagline) => x.setDraft({ ...x.draft, tagline })}
        maxLength={80}
      />
      <Text style={s.small}>{x.draft.tagline.length}/80</Text>
      <Heading>GROUP ICON</Heading>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 20,
        }}
      >
        {["shield", "peace", "bolt", "heart"].map((icon) => (
          <Action
            key={icon}
            label={`Group icon ${icon}`}
            selected={x.draft.icon === icon}
            onPress={() => x.setDraft({ ...x.draft, icon })}
            style={[
              s.card,
              {
                width: "47%",
                alignItems: "center",
                backgroundColor: x.draft.icon === icon ? c.lavender : c.white,
              },
            ]}
          >
            <CampusMark icon={icon} />
            <Text style={s.bold}>{icon}</Text>
          </Action>
        ))}
      </View>
      <EntryNote>
        Community type: {a.data.type}. Edit membership category and posting
        rules in Group settings.
      </EntryNote>
      {x.error && (
        <Text role="alert" style={s.error}>
          {x.error}
        </Text>
      )}
      {x.guard}
    </VPFrame>
  );
}
export function BrandStyleScreen({ navigation }: any) {
  const x = useBrandStep(navigation, "BrandPreview");
  return (
    <VPFrame
      navigation={navigation}
      title="THEME & STYLE"
      permission="branding"
      action="Save style & continue"
      onAction={x.save}
    >
      <VPHero
        kind="bolt"
        title="Choose the mood of your community."
        body="Public card styling is independent of the VP control panel and personal accessibility settings."
      />
      <Choices
        label="Brand theme"
        value={x.draft.mode}
        options={["Light", "Dark"]}
        onChange={(mode) =>
          x.setDraft({ ...x.draft, mode: mode as BrandConfig["mode"] })
        }
      />
      <Choices
        label="Brand style"
        value={x.draft.style}
        options={["Bold", "Soft", "Minimal"]}
        onChange={(style) =>
          x.setDraft({ ...x.draft, style: style as BrandConfig["style"] })
        }
      />
      <Heading>UI STYLE PREVIEW</Heading>
      <BrandSurface config={x.draft} compact />
      {x.guard}
    </VPFrame>
  );
}
export function BrandPreviewScreen({ navigation }: any) {
  const a = useAdmin(),
    v = useVP(),
    members = useCampusSouls();
  const config = a.data.brandDraft || currentBrand(a.data);
  const [view, setView] = useState("Member view"),
    [mode, setMode] = useState(config.mode);
  return (
    <VPFrame
      navigation={navigation}
      title="YOUR BRAND, IN CONTEXT"
      permission="branding"
      action="Review branding summary"
      onAction={() => navigation.navigate("BrandSummary")}
    >
      <Choices
        label="Brand preview view"
        value={view}
        options={["Member view", "VP view"]}
        onChange={setView}
      />
      <Choices
        label="Preview theme"
        value={mode}
        options={["Light", "Dark"]}
        onChange={(mode) => setMode(mode as BrandConfig["mode"])}
      />
      <BrandSurface
        config={{ ...config, mode }}
        admin={view === "VP view"}
        stats={[
          ["Groups", a.data.zones.length],
          ["Souls", members.length],
          ["Polls", v.data.polls.length],
          ["Events", a.data.events.length],
        ]}
      />
      <EntryLink
        label="Preview more screens"
        onPress={() => navigation.navigate("BrandMorePreview")}
      />
      <EntryNote>
        This preview uses the saved draft. Theme buttons here are temporary;
        save your chosen default on Theme & style.
      </EntryNote>
    </VPFrame>
  );
}
export function BrandMorePreviewScreen({ navigation }: any) {
  const a = useAdmin();
  const d = a.data.brandDraft || currentBrand(a.data);
  return (
    <VPFrame
      navigation={navigation}
      title="A BRAND ACROSS YOUR CAMPUS"
      permission="branding"
    >
      <BrandSurface config={d} compact />
      <SchoolHero
        title="Same campus. Every screen."
        body="Member bulletin, group detail and event cards share your brand."
      />
      <View style={[s.card, { borderColor: d.primary }]}>
        <Text style={s.bold}>Campus bulletin</Text>
        <Text style={s.text}>{d.tagline}</Text>
      </View>
      <View style={[s.card, { borderColor: d.primary }]}>
        <Text style={s.bold}>Group & event card</Text>
        <BrandMark config={d} />
        <Text style={s.text}>{d.name}</Text>
      </View>
      <EntryLink
        label="Back to live brand preview"
        onPress={() => navigation.goBack()}
      />
    </VPFrame>
  );
}
export function BrandSummaryScreen({ navigation }: any) {
  const a = useAdmin();
  const d = a.data.brandDraft || currentBrand(a.data);
  return (
    <VPFrame
      navigation={navigation}
      title="BRANDING SUMMARY"
      permission="branding"
      action="Continue to branding publish"
      onAction={() => navigation.navigate("BrandPublish")}
    >
      <BrandSurface config={d} compact />
      {[
        [
          "Logo & identity",
          d.logo ? "Uploaded image" : `${d.preset} preset / ${d.icon} icon`,
        ],
        ["Name", d.name],
        ["Tagline", d.tagline || "None"],
        ["Colours", `${d.primary} · ${d.secondary} · ${d.accent}`],
        ["App theme", d.mode],
        ["UI style", d.style],
      ].map(([title, value]) => (
        <View key={title} style={s.card}>
          <Text style={s.bold}>{title}</Text>
          <Text style={s.text}>{value}</Text>
        </View>
      ))}
      <EntryLink
        label="Edit brand identity"
        onPress={() => navigation.navigate("BrandIdentity")}
      />
      <EntryLink
        label="Edit brand colours"
        onPress={() => navigation.navigate("BrandColors")}
      />
      <EntryNote>
        Published colours affect community surfaces and the brand mark. The VP
        panel and student global theme stay under their existing accessibility
        controls.
      </EntryNote>
    </VPFrame>
  );
}
export function BrandPublishScreen({ navigation }: any) {
  const a = useAdmin(),
    v = useVP();
  const [confirm, setConfirm] = useState(false),
    [error, setError] = useState("");
  const d = a.data.brandDraft || currentBrand(a.data);
  return (
    <VPFrame
      navigation={navigation}
      title="READY TO SHARE YOUR BRAND?"
      permission="branding"
      action="Review branding publication"
      onAction={() => {
        if (d.name.trim().length < 3) {
          setError("Add a group name before publishing.");
          return;
        }
        setConfirm(true);
      }}
    >
      <CampusFlag />
      <Text
        style={[
          s.bold,
          { textAlign: "center", fontSize: 25, marginBottom: 20 },
        ]}
      >
        Make it yours.
      </Text>
      <EntryNote tint={c.yellow}>
        Updates the public community name, logo, tagline, colours and card style
        on this device. No external publication or notification is sent.
      </EntryNote>
      <BrandSurface config={d} compact />
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Sheet
        title="Publish this campus branding?"
        visible={confirm}
        onClose={() => setConfirm(false)}
      >
        <Text style={s.text}>
          Apply {d.name} to the shared campus cards. The saved draft will be
          cleared.
        </Text>
        <PrimaryAction
          tone="admin"
          label="Publish campus branding"
          disabled={a.busy}
          onPress={async () => {
            if (!v.can("branding")) return;
            if (
              await a.save({
                ...d,
                name: d.name.trim(),
                brandDraft: null,
                brandPublishedAt: Date.now(),
              })
            ) {
              setConfirm(false);
              navigation.navigate("BrandPublished");
            }
          }}
        />
        {a.error && (
          <Text role="alert" style={s.error}>
            {a.error}
          </Text>
        )}
      </Sheet>
    </VPFrame>
  );
}
export function BrandPublishedScreen({ navigation }: any) {
  return (
    <VPFrame
      navigation={navigation}
      title="YOUR BRANDING IS PUBLISHED"
      permission="branding"
      action="Go to VP dashboard"
      onAction={() => navigation.navigate("VPDashboard")}
    >
      <CampusFlag />
      <Text
        style={[
          s.bold,
          { textAlign: "center", fontSize: 28, marginBottom: 16 },
        ]}
      >
        All set!
      </Text>
      <EntryNote tint={c.mint}>
        Your local member preview now uses the new campus identity. Group
        information remains connected.
      </EntryNote>
      <EntryLink
        label="View published campus branding"
        onPress={() => navigateStudentRoute(navigation, "AdminMemberPreview")}
      />
      <EntryLink
        label="Open group management"
        onPress={() => navigation.navigate("GMGroups")}
      />
    </VPFrame>
  );
}
export function CollegeInfoScreen({ navigation }: any) {
  const a = useAdmin(),
    e = useOnboarding(),
    members = useCampusSouls();
  return (
    <VPFrame navigation={navigation} title="YOUR COLLEGE & COMMUNITY">
      <SchoolHero title={a.data.name} body={a.data.tagline} />
      {[
        [
          "College / campus record",
          e.data.customCollege?.name || "Your college",
        ],
        ["City", e.data.customCollege?.city || "Not set"],
        ["College email domain", e.data.customCollege?.domain || "Not set"],
        ["Community handle", "@" + a.data.handle],
        [
          "Description",
          a.data.groupPrefs.campus?.description ?? a.data.description,
        ],
        ["Members", String(members.length)],
        ["Topic groups", String(a.data.zones.length)],
      ].map(([title, value]) => (
        <View key={title} style={s.card}>
          <Text style={s.small}>{title}</Text>
          <Text style={s.bold}>{value}</Text>
        </View>
      ))}
      <EntryLink
        label="Manage campus branding"
        onPress={() => navigation.navigate("BrandHome")}
      />
      <EntryLink
        label="Manage campus members"
        onPress={() => navigation.navigate("GMMembers", { id: "campus" })}
      />
      <EntryNote>
        College metadata comes from your local creator setup. It does not imply
        institutional approval.
      </EntryNote>
    </VPFrame>
  );
}
