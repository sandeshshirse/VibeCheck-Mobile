import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { usePreventRemove } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Frame } from "../../dna/screens/LabScreens";
import {
  Action,
  PrimaryAction,
  Heading,
  Sheet,
  CircleButton,
} from "../../../shared/components/Primitives";
import { Avatar, Icon } from "../../../shared/components/Artwork";
import { DNACard } from "../../../shared/components/DNACard";
import { TribeEntrance } from "../../../shared/components/TribeArtwork";
import {
  useProfileSnapshot,
  PROFILE_KEY,
} from "../../../shared/hooks/useProfileSnapshot";
import { useLab } from "../../dna/state/LabState";
import { availableTags } from "../data/profile";
import { categories, levels } from "../../dna/data/lab";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
function ProfileDNA({
  navigation,
  peek = false,
}: {
  navigation: any;
  peek?: boolean;
}) {
  const { profile, ready, error } = useProfileSnapshot(),
    { data } = useLab();
  return (
    <Frame
      navigation={navigation}
      brand={peek ? "VIBECHECK / MY VIBE PEEK" : "VIBECHECK / DNA CARD"}
      title={peek ? "THIS IS MY VIBE." : "YOUR VIBE.\nYOUR OWN WEB."}
      subtitle={
        peek
          ? "Preview how your identity could appear to another student."
          : "A living map of your interests."
      }
      footer={
        <PrimaryAction
          label={peek ? "Back to my profile" : "Open my DNA Lab"}
          onPress={() =>
            peek ? navigation.popTo("Profile") : navigation.navigate("Lab")
          }
        />
      }
    >
      {!peek && (
        <Action
          label="Open DNA overview and tools"
          onPress={() => navigation.navigate("DNAOverview")}
          style={s.option}
        >
          <Text style={s.body}>DNA overview & tools →</Text>
        </Action>
      )}
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {!ready ? (
        <ActivityIndicator color={c.purple} />
      ) : (
        <>
          <TribeEntrance float>
            <View style={s.identity}>
              <Avatar variant={profile.avatar} size={90} />
              <Text style={s.title}>{profile.name}</Text>
              <Text style={s.body}>{profile.headline}</Text>
              <Text style={s.small}>Indira College · Pune · local preview</Text>
            </View>
          </TribeEntrance>
          {peek && (
            <View style={s.card}>
              <Heading>My story</Heading>
              <Text style={s.body}>{profile.bio}</Text>
              <View style={s.wrap}>
                {profile.tags.map((t) => (
                  <View key={t} style={s.pill}>
                    <Text style={s.small}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          <View style={[s.card, { backgroundColor: c.lavender }]}>
            <Text style={[s.banner, { backgroundColor: c.yellow }]}>
              YOUR VIBE DNA
            </Text>
            <DNACard
              owner="my"
              size={280}
              seed={profile.avatar}
              worlds={categories.map((cat) => ({
                id: cat.id,
                title: cat.title,
                color: cat.color,
                ...(data[cat.id] ? { level: data[cat.id].level } : {}),
              }))}
              onSelect={
                peek
                  ? undefined
                  : (world) => navigation.navigate("Category", { id: world })
              }
            />
          </View>
          <View style={[s.card, { backgroundColor: c.mint }]}>
            <View style={s.row}>
              <Icon name="dna" size={32} />
              <Text style={s.title}>The little things that make you.</Text>
            </View>
            <Text style={s.body}>
              Your web holds interests and preferences. Hold or double-tap it to
              see your categories.
            </Text>
            <Text style={s.small}>
              Unexplored means unknown. Answering more questions does not mean
              stronger interest.
            </Text>
          </View>
          {!peek && (
            <>
              <PrimaryAction
                label="Explore tags and categories"
                onPress={() => navigation.navigate("ExploreTags")}
              />
              <Action
                label="Preview my vibe"
                onPress={() => navigation.navigate("VibePeek")}
                style={s.option}
              >
                <Text style={s.body}>See my Vibe Peek →</Text>
              </Action>
            </>
          )}
          <Text style={s.caption}>
            Device-only preview. No public card or sharing link has been
            created.
          </Text>
        </>
      )}
    </Frame>
  );
}
export const ProfileDNAScreen = ({ navigation }: any) => (
  <ProfileDNA navigation={navigation} />
);
export const VibePeekScreen = ({ navigation }: any) => (
  <ProfileDNA navigation={navigation} peek />
);
export function ExploreTagsScreen({ navigation }: any) {
  const { profile, ready, error: loadError } = useProfileSnapshot();
  const { data } = useLab();
  const [tags, setTags] = useState<string[]>([]),
    [query, setQuery] = useState(""),
    [sheet, setSheet] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [exitAction, setExitAction] = useState<any>(null);
  const [committed, setCommitted] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [customOpen, setCustomOpen] = useState(false),
    [custom, setCustom] = useState(""),
    [customError, setCustomError] = useState("");
  const customInput = useRef<TextInput>(null);
  const lock = useRef(false),
    search = useRef<TextInput>(null),
    loaded = useRef(false);
  const dirty =
    ready &&
    loaded.current &&
    JSON.stringify(tags) !== JSON.stringify(profile.tags);
  usePreventRemove(dirty && !committed && !discard, ({ data }) =>
    setExitAction(data.action),
  );
  useEffect(() => {
    if (committed) navigation.popTo("Profile");
    else if (discard && exitAction) navigation.dispatch(exitAction);
  }, [committed, discard, exitAction, navigation]);
  useEffect(() => {
    if (ready && !loaded.current) {
      setTags(profile.tags);
      loaded.current = true;
    }
  }, [profile, ready]);
  const toggle = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
      setError("");
    } else if (tags.length < 6) {
      setTags([...tags, tag]);
      setError("");
    } else setError("Choose up to six profile tags. Remove one to make space.");
  };
  async function save() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await AsyncStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({ ...profile, tags }),
      );
      setCommitted(true);
    } catch {
      setError(
        "Could not save your tags. Your selection is still here. Try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const addCustom = () => {
    const raw = custom.trim();
    if (
      raw.length < 2 ||
      raw.length > 24 ||
      tags.some((t) => t.toLowerCase() === raw.toLowerCase()) ||
      tags.length >= 6
    ) {
      setCustomError(
        "Use a new tag of 2–24 characters, with room in your six tags.",
      );
      customInput.current?.focus();
      return;
    }
    const normalized =
      availableTags.find((t) => t.toLowerCase() === raw.toLowerCase()) || raw;
    setTags([...tags, normalized]);
    setCustomOpen(false);
    setCustom("");
    setCustomError("");
  };
  const filtered = availableTags.filter((t) =>
    t.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const catList = categories.filter((cat) =>
    (cat.title + " " + cat.tags.join(" "))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const tile = (t: string, top = false) => (
    <Action
      key={t}
      label={top ? `Remove ${t} from top tags` : `Select ${t}`}
      selected={tags.includes(t)}
      disabled={busy || (tags.length >= 6 && !tags.includes(t))}
      onPress={() => toggle(t)}
      style={[s.tile, tags.includes(t) && { backgroundColor: c.yellow }]}
    >
      <Icon
        name={t === "Coffee" ? "heart" : t === "Gaming" ? "bolt" : "tag"}
        size={22}
      />
      <Text style={s.small}>{t}</Text>
      {tags.includes(t) && <Icon name="check" size={14} />}
    </Action>
  );
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / EXPLORE TAGS"
      title={"YOUR INTERESTS\nHAVE RANGE."}
      subtitle="Pick your profile tags. Dive deeper by category."
      footer={
        <PrimaryAction
          label={busy ? "Saving…" : "Save my interests"}
          disabled={!ready || busy}
          onPress={save}
        />
      }
    >
      <Text style={s.caption}>
        Local preview · changes commit when you save. Back discards unsaved tag
        choices.
      </Text>
      <View style={s.search}>
        <Icon name="search" size={21} />
        <TextInput
          ref={search}
          accessibilityLabel="Search tags or interests"
          value={query}
          onChangeText={setQuery}
          placeholder="Search tags or interests…"
          placeholderTextColor={c.muted}
          style={s.input}
        />
        {query && (
          <CircleButton
            label="Clear tag search"
            icon="close"
            onPress={() => {
              setQuery("");
              search.current?.focus();
            }}
          />
        )}
      </View>
      {(loadError || error) && (
        <Text accessibilityRole="alert" style={s.error}>
          {error || loadError}
        </Text>
      )}
      <Heading aside={`${tags.length} / 6`}>Your top tags</Heading>
      <View style={[s.card, { backgroundColor: c.lavender }]}>
        <View style={s.wrap}>
          {tags.length ? (
            tags.map((t) => tile(t, true))
          ) : (
            <Text style={s.body}>Choose the things you enjoy below.</Text>
          )}
        </View>
      </View>
      <TribeEntrance>
        <Heading>Find your favourites</Heading>
        <View style={[s.wrap, { marginBottom: 25 }]}>
          {filtered.map((t) => tile(t))}
        </View>
      </TribeEntrance>
      <Action
        label="Add custom profile tag"
        disabled={busy || tags.length >= 6}
        onPress={() => {
          setCustomOpen(true);
          setCustomError("");
        }}
        style={s.option}
      >
        <Text style={s.body}>+ Add custom tag</Text>
      </Action>
      <Text style={s.caption}>
        Custom tags stay in your draft until you save interests.
      </Text>
      <PrimaryAction label="Choose a category" onPress={() => setSheet(true)} />
      <View style={{ marginTop: 25 }}>
        <Heading>Explore by category</Heading>
        <View style={s.wrap}>
          {catList.map((cat, i) => (
            <View key={cat.id} style={{ width: "47%" }}>
              <TribeEntrance index={i}>
                <Action
                  label={`Explore ${cat.title} category`}
                  onPress={() =>
                    navigation.navigate("Category", { id: cat.id })
                  }
                  style={[s.category, { backgroundColor: cat.color }]}
                >
                  <Icon name={cat.icon} size={32} />
                  <Text style={s.title}>{cat.title}</Text>
                  <Text style={s.small}>
                    {data[cat.id]
                      ? `${data[cat.id].tags.length} category tags · ${levels[data[cat.id].level]}`
                      : "Not explored yet"}
                  </Text>
                </Action>
              </TribeEntrance>
            </View>
          ))}
        </View>
      </View>
      {!filtered.length && !catList.length && (
        <View style={s.card}>
          <Text style={s.body}>No tags or categories match.</Text>
          <PrimaryAction label="Show all tags" onPress={() => setQuery("")} />
        </View>
      )}
      <Text style={s.caption}>
        Four sample categories for now. Profile tags and deeper category answers
        are separate selections. Popularity-based trending suggestions come
        later.
      </Text>
      <Sheet
        visible={customOpen}
        title="Add custom tag"
        onClose={() => setCustomOpen(false)}
      >
        <Text style={s.body}>
          A short interest label for your local profile.
        </Text>
        <TextInput
          ref={customInput}
          accessibilityLabel="Custom profile tag"
          value={custom}
          onChangeText={setCustom}
          maxLength={24}
          placeholder="Example: Stargazing"
          style={[
            s.search,
            { minHeight: 54, fontFamily: f.body, fontSize: 14, color: c.ink },
          ]}
          aria-describedby={customError ? "custom-tag-help" : undefined}
          aria-invalid={!!customError}
        />
        {customError && (
          <Text
            nativeID="custom-tag-help"
            accessibilityRole="alert"
            style={s.error}
          >
            {customError}
          </Text>
        )}
        <PrimaryAction label="Add tag to my draft" onPress={addCustom} />
      </Sheet>
      <Sheet
        visible={!!exitAction && !discard}
        title="Keep your tag changes?"
        onClose={() => setExitAction(null)}
      >
        <Text style={s.body}>These tag choices have not been saved.</Text>
        <PrimaryAction
          label="Keep editing tags"
          onPress={() => setExitAction(null)}
        />
        <Action
          label="Discard tag changes"
          onPress={() => setDiscard(true)}
          style={s.option}
        >
          <Text style={s.body}>Discard changes</Text>
        </Action>
      </Sheet>
      <Sheet
        visible={sheet}
        title="Choose a category"
        onClose={() => setSheet(false)}
      >
        <Text style={s.body}>
          Pick a world, then explore its tags and short questions.
        </Text>
        <View style={s.wrap}>
          {categories.map((cat) => (
            <View style={{ width: "47%" }} key={cat.id}>
              <Action
                label={`Choose ${cat.title} category`}
                onPress={() => {
                  setSheet(false);
                  navigation.navigate("Category", { id: cat.id });
                }}
                style={[s.category, { backgroundColor: cat.color }]}
              >
                <Icon name={cat.icon} size={38} />
                <Text style={s.title}>{cat.title}</Text>
                <Text style={s.small}>{cat.tags.length} sample tags</Text>
              </Action>
            </View>
          ))}
        </View>
      </Sheet>
    </Frame>
  );
}
const s = StyleSheet.create({
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 22, color: c.ink },
  small: { fontFamily: f.medium, fontSize: 12, lineHeight: 19, color: c.ink },
  caption: {
    fontFamily: f.body,
    fontSize: 12,
    lineHeight: 19,
    color: c.muted,
    marginVertical: 18,
  },
  title: { fontFamily: f.display, fontSize: 24, lineHeight: 32, color: c.ink },
  error: {
    fontFamily: f.medium,
    fontSize: 13,
    lineHeight: 21,
    color: c.error,
    marginBottom: 18,
  },
  identity: { alignItems: "center", gap: 8, marginBottom: 24 },
  card: {
    padding: 18,
    gap: 13,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 20,
    marginBottom: 22,
  },
  banner: {
    padding: 12,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 12,
    fontFamily: f.display,
    fontSize: 21,
    color: c.ink,
    textAlign: "center",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: {
    minHeight: 62,
    minWidth: 94,
    maxWidth: 145,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 12,
    padding: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 7,
    backgroundColor: c.paper,
  },
  pill: {
    padding: 10,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 12,
    backgroundColor: c.yellow,
  },
  option: {
    padding: 16,
    minHeight: 50,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    marginTop: 15,
  },
  search: {
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    paddingHorizontal: 12,
    backgroundColor: c.white,
    marginBottom: 24,
  },
  input: {
    minHeight: 52,
    flex: 1,
    fontFamily: f.body,
    fontSize: 13,
    color: c.ink,
  },
  category: {
    minHeight: 150,
    padding: 15,
    gap: 10,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 16,
    marginBottom: 12,
  },
});
