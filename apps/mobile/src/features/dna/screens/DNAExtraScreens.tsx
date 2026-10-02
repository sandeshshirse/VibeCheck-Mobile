import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { usePreventRemove } from "@react-navigation/native";
import Svg, { Circle } from "react-native-svg";
import { Frame } from "./LabScreens";
import {
  Action,
  PrimaryAction,
  Heading,
  Sheet,
} from "../../../shared/components/Primitives";
import { Avatar, Icon } from "../../../shared/components/Artwork";
import { TribeEntrance } from "../../../shared/components/TribeArtwork";
import { DNACard } from "../../../shared/components/DNACard";
import { useProfileSnapshot } from "../../../shared/hooks/useProfileSnapshot";
import { navigateStudentRoute } from "../../../navigation/studentRoutes.cjs";
import {
  useDNADetails,
  qualities,
  Quality,
  Ratings,
  ratingLabels,
} from "../state/DNADetails";
import { useLab } from "../state/LabState";
import { categories, levels } from "../data/lab";
import { students } from "../../discovery/data/students";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
function Tip({ children }: { children: React.ReactNode }) {
  return (
    <View style={[s.card, { backgroundColor: c.lavender }]}>
      <View style={s.row}>
        <Icon name="spark" size={28} />
        <Text style={[s.body, { flex: 1 }]}>{children}</Text>
      </View>
    </View>
  );
}
function Link({
  label,
  onPress,
  icon = "arrow",
}: {
  label: string;
  onPress: () => void;
  icon?: any;
}) {
  return (
    <Action label={label} onPress={onPress} style={s.link}>
      <Icon name={icon} size={23} />
      <Text style={[s.body, { flex: 1 }]}>{label}</Text>
      <Icon name="arrow" size={18} />
    </Action>
  );
}
export function DNAOverviewScreen({ navigation }: any) {
  const { profile } = useProfileSnapshot(),
    { data } = useLab(),
    details = useDNADetails();
  const answered = categories.reduce(
    (sum, cat) => sum + Object.keys(data[cat.id]?.answers || {}).length,
    0,
  );
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / MY DNA"
      title={"KNOW YOUR VIBE.\nOWN YOUR MAGIC."}
      subtitle="Your interests, your words, your evolving web."
      footer={
        <PrimaryAction
          label="Back to my DNA card"
          onPress={() => navigation.popTo("ProfileDNA")}
        />
      }
    >
      <TribeEntrance float>
        <View style={[s.hero, { backgroundColor: c.lavender }]}>
          <Avatar variant={profile.avatar} size={90} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={s.title}>{profile.name}</Text>
            <Text style={s.body}>One of a kind. Still becoming.</Text>
          </View>
        </View>
      </TribeEntrance>
      <View style={[s.card, { backgroundColor: c.yellow }]}>
        <Text style={s.kicker}>EXPLORATION COVERAGE</Text>
        <Text style={s.title}>{answered} / 12 sample questions answered</Text>
        <Text style={s.small}>
          Coverage records explored questions, not personality strength.
        </Text>
        <Text style={s.small}>
          Self-descriptions updated:{" "}
          {details.updated
            ? new Intl.DateTimeFormat("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Kolkata",
              }).format(details.updated)
            : "Not added yet"}
        </Text>
      </View>
      <Heading>In your own words</Heading>
      <View style={s.wrap}>
        {qualities
          .filter(
            (q) => details.ratings[q] !== undefined && details.ratings[q]! >= 3,
          )
          .map((q) => (
            <View key={q} style={s.pill}>
              <Text style={s.small}>{q}</Text>
            </View>
          ))}
      </View>
      {!Object.values(details.ratings).some(
        (v) => v !== undefined && v >= 3,
      ) && (
        <Text style={s.small}>
          Add your self-descriptions to personalise this summary.
        </Text>
      )}
      <View style={{ marginTop: 22 }}>
        <Link
          label="View my DNA web"
          icon="dna"
          onPress={() => navigation.navigate("ProfileDNA")}
        />
        <Link
          label="See interest tags"
          icon="tag"
          onPress={() => navigation.navigate("ExploreTags")}
        />
        <Link
          label="Explore compatibility rings"
          icon="heart"
          onPress={() => navigation.navigate("DNARings")}
        />
        <Link
          label="Edit my DNA descriptions"
          icon="edit"
          onPress={() => navigation.navigate("EditDNA")}
        />
        <Link
          label="View DNA by category"
          icon="menu"
          onPress={() => navigation.navigate("DNACategoryView")}
        />
        <Link
          label="Open mini DNA preview"
          icon="profile"
          onPress={() => navigation.navigate("DNAMini")}
        />
      </View>
    </Frame>
  );
}
export function EditDNAScreen({ navigation }: any) {
  const { ratings, ready, notice, save } = useDNADetails();
  const [draft, setDraft] = useState<Ratings>({}),
    [loaded, setLoaded] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [exit, setExit] = useState<any>(null),
    [done, setDone] = useState(false),
    [discard, setDiscard] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    if (ready && !loaded) {
      setDraft({ ...ratings });
      setLoaded(true);
    }
  }, [ready, loaded, ratings]);
  const dirty = loaded && JSON.stringify(draft) !== JSON.stringify(ratings);
  usePreventRemove(dirty && !done && !discard, ({ data }) =>
    setExit(data.action),
  );
  useEffect(() => {
    if (done) navigation.goBack();
    else if (discard && exit) navigation.dispatch(exit);
  }, [done, discard, exit, navigation]);
  async function commit() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await save(draft);
      setDone(true);
    } catch {
      setError(
        "Could not save your descriptions. Your changes are still here. Try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / EDIT DNA"
      title={"YOU’RE EVOLVING.\nEDIT YOUR VIBE."}
      subtitle="Self-descriptions, in your own words."
      footer={
        <PrimaryAction
          label={busy ? "Saving…" : "Save DNA descriptions"}
          disabled={!loaded || busy}
          onPress={commit}
        />
      }
    >
      <Tip>
        These are your own descriptions, not measured traits. Leave any trait
        unset.
      </Tip>
      {notice && <Text style={s.small}>{notice}</Text>}
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {!loaded ? (
        <ActivityIndicator color={c.purple} />
      ) : (
        qualities.map((q, i) => (
          <TribeEntrance key={q} index={i}>
            <View style={s.card}>
              <View style={s.row}>
                <Icon name={i % 2 ? "heart" : "star"} size={25} />
                <Text style={[s.title, { flex: 1 }]}>{q}</Text>
              </View>
              <Text style={s.small}>
                {draft[q] === undefined ? "Not set" : ratingLabels[draft[q]!]}
              </Text>
              <View style={s.steps}>
                {ratingLabels.map((label, n) => (
                  <Action
                    stretch
                    key={n}
                    label={`${q}: ${label}`}
                    selected={draft[q] === n}
                    disabled={busy}
                    onPress={() => setDraft({ ...draft, [q]: n })}
                    style={[
                      s.step,
                      draft[q] === n && { backgroundColor: c.yellow },
                    ]}
                  >
                    <Text style={s.small}>{n + 1}</Text>
                  </Action>
                ))}
              </View>
              <Action
                label={`Clear ${q} description`}
                disabled={busy || draft[q] === undefined}
                onPress={() => {
                  const next = { ...draft };
                  delete next[q];
                  setDraft(next);
                }}
                style={s.clear}
              >
                <Text style={s.small}>Leave unset</Text>
              </Action>
            </View>
          </TribeEntrance>
        ))
      )}
      <Text style={s.small}>
        1 = Less like me · 3 = Sometimes me · 5 = Very like me. These
        descriptions do not change your matching score.
      </Text>
      <Sheet
        visible={!!exit && !discard}
        title="Keep your DNA changes?"
        onClose={() => setExit(null)}
      >
        <Text style={s.body}>
          Your self-description edits have not been saved.
        </Text>
        <PrimaryAction label="Keep editing DNA" onPress={() => setExit(null)} />
        <Link label="Discard DNA changes" onPress={() => setDiscard(true)} />
      </Sheet>
    </Frame>
  );
}
export function DNACategoryViewScreen({ navigation }: any) {
  const [group, setGroup] = useState("Interests");
  const { data } = useLab(),
    { ratings } = useDNADetails();
  const groups: Record<string, Quality[]> = {
    Personality: ["Creativity", "Logic", "Humour"],
    Lifestyle: ["Adventure", "Ambition"],
    Values: ["Empathy"],
  };
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / CATEGORY VIEW"
      title={"DIFFERENT SIDES.\nALL YOU."}
      subtitle="Explore your DNA one layer at a time."
    >
      <View style={s.wrap}>
        {["Personality", "Interests", "Lifestyle", "Values"].map((g) => (
          <Action
            key={g}
            label={`View ${g} DNA`}
            selected={group === g}
            onPress={() => setGroup(g)}
            style={[s.filter, group === g && { backgroundColor: c.yellow }]}
          >
            <Text style={s.small}>{g}</Text>
          </Action>
        ))}
      </View>
      <Link
        label="Explore community DNA categories"
        onPress={() => navigation.navigate("VPCommunityDNA")}
      />
      <Tip>
        {group === "Interests"
          ? "Your chosen tags and interest levels."
          : "Your self-descriptions. These are not a psychological assessment."}
      </Tip>
      {group === "Interests"
        ? categories.map((cat) => (
            <Action
              key={cat.id}
              label={`Open ${cat.title} DNA category`}
              onPress={() => navigation.navigate("Category", { id: cat.id })}
              style={[s.card, { backgroundColor: cat.color }]}
            >
              <Text style={s.title}>{cat.title}</Text>
              <Text style={s.body}>
                {data[cat.id] ? levels[data[cat.id].level] : "Unexplored"}
              </Text>
              <Text style={s.small}>
                {data[cat.id]?.tags.length || 0} tags ·{" "}
                {Object.keys(data[cat.id]?.answers || {}).length}/3 answers
              </Text>
              <Icon name="arrow" size={20} />
            </Action>
          ))
        : groups[group].map((q) => (
            <View key={q} style={s.card}>
              <Text style={s.title}>{q}</Text>
              <Text style={s.body}>
                {ratings[q] === undefined
                  ? "Not set"
                  : ratingLabels[ratings[q]!]}
              </Text>
              <View style={s.track}>
                <View
                  style={[
                    s.fill,
                    {
                      width:
                        ratings[q] === undefined
                          ? "0%"
                          : `${(ratings[q]! + 1) * 20}%`,
                    },
                  ]}
                />
              </View>
              <Link
                label={`Edit ${q} self-description`}
                onPress={() => navigation.navigate("EditDNA")}
              />
            </View>
          ))}
    </Frame>
  );
}
export function DNARingsScreen({ navigation }: any) {
  const { profile } = useProfileSnapshot(),
    { data } = useLab();
  const active = categories
    .filter((cat) => data[cat.id] && data[cat.id].level > 0)
    .map((cat) => cat.id);
  const matches = students
    .map((student) => ({
      ...student,
      shared: student.tags.filter((t) =>
        profile.tags.some((p) => p.toLowerCase() === t.toLowerCase()),
      ),
      worldsShared: student.worlds.filter((w) => active.includes(w)),
    }))
    .sort((a, b) => b.shared.length - a.shared.length);
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / COMPATIBILITY RINGS"
      title={"SHARED INTERESTS.\nNEW POSSIBILITIES."}
      subtitle="See what could start a conversation."
      footer={
        <PrimaryAction
          label="View sample matches"
          onPress={() => navigateStudentRoute(navigation, "Discover")}
        />
      }
    >
      <Tip>
        Rings represent layers of connection, not measured compatibility.
        Friend-round results are separate.
      </Tip>
      <TribeEntrance float>
        <View style={s.rings}>
          <Svg
            width={280}
            height={280}
            viewBox="0 0 280 280"
            accessible={false}
          >
            <Circle
              cx={140}
              cy={140}
              r={125}
              fill={c.lavender}
              stroke={c.ink}
              strokeWidth={1.5}
            />
            <Circle
              cx={140}
              cy={140}
              r={95}
              fill={c.yellow}
              stroke={c.ink}
              strokeWidth={1.5}
            />
            <Circle
              cx={140}
              cy={140}
              r={65}
              fill={c.mint}
              stroke={c.ink}
              strokeWidth={1.5}
            />
          </Svg>
          <View style={s.ringAvatar}>
            <Avatar variant={profile.avatar} size={80} />
          </View>
        </View>
      </TribeEntrance>
      <View style={s.card}>
        <Text style={s.small}>
          Outer: Shared profile tags · Middle: Shared category interests ·
          Inner: You
        </Text>
      </View>
      {matches.map((m) => (
        <Action
          key={m.id}
          label={`Explore ${m.name} from compatibility rings`}
          onPress={() =>
            navigateStudentRoute(navigation, "Student", { id: m.id })
          }
          style={s.card}
        >
          <Text style={s.title}>{m.name}</Text>
          <Text style={s.body}>
            {m.shared.length} shared profile tags · {m.worldsShared.length}{" "}
            shared explored categories
          </Text>
          <Text style={s.small}>
            {m.shared.length
              ? m.shared.join(" · ")
              : "No shared profile tags yet. A different interest could be a conversation starter."}
          </Text>
          <Text style={s.small}>
            Fictional student · no compatibility percentage calculated
          </Text>
        </Action>
      ))}
    </Frame>
  );
}
export function DNAMiniScreen({ navigation }: any) {
  const { profile } = useProfileSnapshot(),
    { ratings } = useDNADetails(),
    { data } = useLab();
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / MINI PREVIEW"
      title={"YOUR VIBE.\nAT A GLANCE."}
      subtitle="A compact version of your DNA."
      footer={
        <PrimaryAction
          label="View full DNA web"
          onPress={() => navigation.navigate("ProfileDNA")}
        />
      }
    >
      <Tip>
        A personal preview. Public sharing and share-card export will come
        later.
      </Tip>
      <TribeEntrance float>
        <View style={[s.card, { backgroundColor: c.yellow }]}>
          <Avatar variant={profile.avatar} size={90} />
          <Text style={s.title}>{profile.name}</Text>
          <Text style={s.body}>{profile.headline}</Text>
          <Text style={s.kicker}>SELF-DESCRIBED</Text>
          <View style={s.wrap}>
            {qualities
              .filter((q) => ratings[q] !== undefined && ratings[q]! >= 3)
              .map((q) => (
                <View key={q} style={s.pill}>
                  <Text style={s.small}>{q}</Text>
                </View>
              ))}
          </View>
          {!Object.keys(ratings).length && (
            <Text style={s.small}>
              Your self-descriptions will appear after editing DNA.
            </Text>
          )}
          <Text style={s.kicker}>PROFILE INTERESTS</Text>
          <View style={s.wrap}>
            {profile.tags.map((t) => (
              <View key={t} style={s.pill}>
                <Text style={s.small}>{t}</Text>
              </View>
            ))}
          </View>
        </View>
      </TribeEntrance>
      <View style={[s.card, { backgroundColor: c.lavender }]}>
        <DNACard
          owner="my mini"
          size={260}
          seed={profile.avatar}
          worlds={categories.map((cat) => ({
            id: cat.id,
            title: cat.title,
            color: cat.color,
            ...(data[cat.id] ? { level: data[cat.id].level } : {}),
          }))}
        />
      </View>
      <Link
        label="Edit mini preview descriptions"
        icon="edit"
        onPress={() => navigation.navigate("EditDNA")}
      />
    </Frame>
  );
}
const s = StyleSheet.create({
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 22, color: c.ink },
  small: { fontFamily: f.medium, fontSize: 12, lineHeight: 19, color: c.ink },
  kicker: {
    fontFamily: f.bold,
    fontSize: 10,
    lineHeight: 17,
    color: c.ink,
    letterSpacing: 0.7,
  },
  title: { fontFamily: f.display, fontSize: 24, lineHeight: 32, color: c.ink },
  error: {
    fontFamily: f.medium,
    fontSize: 13,
    lineHeight: 21,
    color: c.error,
    marginBottom: 16,
  },
  card: {
    padding: 18,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 20,
    gap: 12,
    marginBottom: 18,
  },
  hero: {
    flexDirection: "row",
    gap: 15,
    alignItems: "center",
    padding: 20,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    marginBottom: 22,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  link: {
    minHeight: 54,
    padding: 14,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 },
  pill: {
    padding: 10,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 12,
    backgroundColor: c.paper,
  },
  steps: { flexDirection: "row", gap: 7, minHeight: 44 },
  step: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 10,
  },
  clear: { minHeight: 44, alignItems: "flex-end", justifyContent: "center" },
  filter: {
    minHeight: 44,
    padding: 11,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 12,
  },
  track: { height: 9, borderRadius: 5, backgroundColor: c.line },
  fill: { height: 9, borderRadius: 5, backgroundColor: c.purple },
  rings: { alignItems: "center", marginBottom: 22 },
  ringAvatar: { position: "absolute", top: 100, left: "50%", marginLeft: -40 },
});
