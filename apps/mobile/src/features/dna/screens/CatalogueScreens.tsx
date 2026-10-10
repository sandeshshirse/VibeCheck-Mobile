import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Frame } from "./LabScreens";
import {
  Action,
  CircleButton,
  PrimaryAction,
  Heading,
  Sheet,
} from "../../../shared/components/Primitives";
import { Icon, Scribble } from "../../../shared/components/Artwork";
import { DNACard } from "../../../shared/components/DNACard";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
import {
  catalogue,
  catalogueVersion,
  clusters,
  allTags,
  findCategory,
  optionsFor,
  emptyResponse,
  progress,
  Response,
  Prompt,
} from "../data/catalogue";
import { useCatalogue, useCatalogueWorlds } from "../state/CatalogueState";
import { useConnections } from "../../connections/state/Connections";

function Note() {
  const session = useCatalogue();
  return (
    <Text style={s.caption}>
      {session.modeLabel}.{" "}
      {session.connected
        ? "Saved answers and highlights restore after refresh. Unsaved edits stay in this session only."
        : "Refresh clears drafts. This preview never saves or shares account answers."}
    </Text>
  );
}
function Search({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
}) {
  const input = useRef<TextInput>(null);
  return (
    <View style={s.search}>
      <Icon name="search" size={20} />
      <TextInput
        ref={input}
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        placeholder={label}
        placeholderTextColor={c.muted}
        style={s.input}
      />
      {value ? (
        <CircleButton
          icon="close"
          label={`Clear ${label.toLowerCase()}`}
          onPress={() => {
            change("");
            input.current?.focus();
          }}
        />
      ) : null}
    </View>
  );
}
function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Action
      label={label}
      selected={selected}
      onPress={onPress}
      style={[s.choice, selected && { backgroundColor: c.yellow }]}
    >
      <Text style={s.body}>
        {selected ? "✓ " : ""}
        {label}
      </Text>
    </Action>
  );
}
export function CatalogueHighlights() {
  const session = useCatalogue();
  const { highlights } = session;
  if (session.status !== "ready") return <CatalogueStatus />;
  return (
    <View style={s.wrap}>
      {highlights.length ? (
        highlights.map((id) => (
          <View key={id} style={s.pill}>
            <Text style={s.body}>
              {allTags.find((t) => t.id === id)!.label}
            </Text>
          </View>
        ))
      ) : (
        <Text style={s.caption}>
          No highlights chosen. Pick up to four; answers are never added
          automatically.
        </Text>
      )}
    </View>
  );
}
function CatalogueStatus() {
  const session = useCatalogue();
  return (
    <View style={s.card}>
      {session.status === "loading" ? (
        <>
          <ActivityIndicator color={c.purple} />
          <Text style={s.body}>Loading private DNA…</Text>
        </>
      ) : (
        <Text accessibilityRole="alert" style={s.error}>
          {session.error || "DNA is unavailable for this account."}
        </Text>
      )}
      <PrimaryAction label="Retry DNA loading" onPress={session.retry} />
    </View>
  );
}
function Unavailable({ navigation }: any) {
  return (
    <Frame navigation={navigation} title="YOUR PRIVATE DNA">
      <CatalogueStatus />
    </Frame>
  );
}
export function CatalogueHomeScreen({ navigation, route }: any) {
  const session = useCatalogue(),
    worlds = useCatalogueWorlds();
  const [query, setQuery] = useState("");
  const [cluster, setCluster] = useState<string | null>(
    route?.params?.cluster || null,
  );
  const categories = catalogue.categories.filter(
    (cat) =>
      (!cluster || cat.cluster === cluster) &&
      `${cat.title} ${cat.description}`
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  if (session.status !== "ready")
    return <Unavailable navigation={navigation} />;
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / MY DNA"
      title="YOUR VIBE. YOUR CHOICE."
      subtitle="28 optional worlds. Explore one at a time."
      keyboard
    >
      <View style={[s.card, { backgroundColor: c.lavender }]}>
        <DNACard worlds={worlds} onSelect={(id) => setCluster(id)} />
        <Scribble />
        <Text style={s.caption}>
          A category map with answered coverage, not personality strength or a
          scored assessment.
        </Text>
      </View>
      <Note />
      <Search label="Search DNA categories" value={query} change={setQuery} />
      <View style={s.wrap}>
        <Choice
          label="All categories"
          selected={!cluster}
          onPress={() => setCluster(null)}
        />
        {clusters.map((group) => (
          <Choice
            key={group}
            label={group}
            selected={group === cluster}
            onPress={() => setCluster(group)}
          />
        ))}
      </View>
      <Heading>Choose your next category</Heading>
      {!categories.length && (
        <Text role="status" accessibilityLiveRegion="polite" style={s.body}>
          No categories match. Clear your search or choose another group.
        </Text>
      )}
      {categories.map((cat) => {
        const p = progress(cat, session.responses);
        return (
          <Action
            key={cat.id}
            label={`Explore ${cat.title}`}
            onPress={() => navigation.navigate("Category", { id: cat.id })}
            style={s.card}
          >
            <View style={s.row}>
              <Icon name="dna" size={28} />
              <Text style={[s.title, { flex: 1 }]}>{cat.title}</Text>
              <Icon name="arrow" size={20} />
            </View>
            <Text style={s.body}>{cat.description}</Text>
            <Text style={s.caption}>
              {cat.questions.length} optional prompts · {p.answered} answered ·{" "}
              {p.skipped} skipped · {p.state.replace("_", " ")}
            </Text>
          </Action>
        );
      })}
    </Frame>
  );
}
export function CatalogueCategoryScreen({ navigation, route }: any) {
  const category = findCategory(route.params?.id || ""),
    session = useCatalogue();
  if (session.status !== "ready")
    return <Unavailable navigation={navigation} />;
  if (!category)
    return (
      <Frame navigation={navigation} title="CATEGORY NOT FOUND">
        <Text style={s.body}>
          This category is not in the current draft. Return to the category
          list.
        </Text>
        <PrimaryAction
          label="Browse DNA categories"
          onPress={() => navigation.navigate("Categories")}
        />
      </Frame>
    );
  const p = progress(category, session.responses);
  const next = category.questions.findIndex((q) => !session.responses[q.id]);
  return (
    <Frame
      navigation={navigation}
      title={category.title.toUpperCase()}
      subtitle={category.description}
      footer={
        <PrimaryAction
          label={p.resolved ? "Resume this category" : "Explore this category"}
          onPress={() =>
            navigation.navigate("Questions", {
              id: category.id,
              index: Math.max(0, next),
            })
          }
        />
      }
    >
      <View style={[s.card, { backgroundColor: c.mint }]}>
        <Icon name="dna" size={48} />
        <Text style={s.title}>
          {p.answered} answered · {p.skipped} skipped
        </Text>
        <Text style={s.body}>
          {category.questions.length} optional prompts ·{" "}
          {p.state.replace("_", " ")}
        </Text>
        <Text style={s.caption}>
          Resolved includes skipped prompts. It does not mean a complete
          personality assessment.
        </Text>
      </View>
      <Note />
      <Heading>Your category, at your pace</Heading>
      <Text style={s.body}>
        Every prompt is skippable. You can revisit any question. Appearance is
        style and confidence; favourites are preferences, with no invented
        personality score.
      </Text>
      {category.questions.map((q, i) => (
        <Action
          key={q.id}
          label={`Open prompt ${i + 1}`}
          onPress={() =>
            navigation.navigate("Questions", { id: category.id, index: i })
          }
          style={s.choice}
        >
          <Text style={s.body}>
            {i + 1}. {q.prompt}
          </Text>
          <Text style={s.caption}>
            {session.responses[q.id]?.state || "unanswered"} ·{" "}
            {q.type === "text" ? "written" : "choices"}
          </Text>
        </Action>
      ))}
    </Frame>
  );
}
export function CatalogueQuestionScreen({ navigation, route }: any) {
  const session = useCatalogue();
  const category = findCategory(route.params?.id || "");
  if (session.status !== "ready")
    return <Unavailable navigation={navigation} />;
  if (!category)
    return (
      <Frame navigation={navigation} title="PROMPT UNAVAILABLE">
        <Text style={s.body}>
          Return to the DNA categories to choose a current prompt.
        </Text>
      </Frame>
    );
  return (
    <QuestionJourney
      key={`${category.id}:${route.params?.index ?? 0}`}
      navigation={navigation}
      categoryId={category.id}
      initialIndex={Math.min(
        category.questions.length - 1,
        Math.max(
          0,
          Number.isInteger(route.params?.index) ? route.params.index : 0,
        ),
      )}
    />
  );
}
function QuestionJourney({
  navigation,
  categoryId,
  initialIndex,
}: {
  navigation: any;
  categoryId: string;
  initialIndex: number;
}) {
  const session = useCatalogue(),
    category = findCategory(categoryId)!;
  const connections = useConnections();
  const [index, setIndex] = useState(initialIndex);
  const [draft, setDraft] = useState<Response>(() =>
    session.draftFor(category.questions[initialIndex].id),
  );
  const [revision, setRevision] = useState(session.revision);
  const [query, setQuery] = useState(""),
    [limit, setLimit] = useState(8),
    [error, setError] = useState(""),
    [status, setStatus] = useState("");
  const busyRef = useRef(false);
  const lastSkip = useRef(false);
  const [busy, setBusy] = useState(false);
  const [confirmShare, setConfirmShare] = useState<{
    audience: "private" | "college" | "connections";
    revision: number;
  } | null>(null);
  const q: Prompt = category.questions[index];
  const move = (to: number) => {
    setIndex(to);
    setDraft(session.draftFor(category.questions[to].id));
    setRevision(session.revision);
    setQuery("");
    setLimit(8);
    setError("");
    setStatus("");
  };
  const edit = (r: Response) => {
    if (busyRef.current) return;
    const answer = { ...r, state: "answered" as const };
    setDraft(answer);
    session.editDraft(answer);
    setError("");
    setStatus("Draft · not kept yet");
  };
  const toggle = (id: string) => {
    const option = optionsFor(q).find((o) => o.id === id)!;
    const exclusive = /^(none|prefer not to say)/i.test(option.label);
    const selectedExclusive = draft.optionIds.some((o) =>
      /^(none|prefer not to say)/i.test(
        optionsFor(q).find((x) => x.id === o)!.label,
      ),
    );
    const ids =
      q.type === "single" || exclusive || selectedExclusive
        ? [id]
        : draft.optionIds.includes(id)
          ? draft.optionIds.filter((o) => o !== id)
          : [...draft.optionIds, id];
    const specialChoice =
      q.type === "single" ||
      exclusive ||
      selectedExclusive ||
      draft.specialChoice === "none" ||
      draft.specialChoice === "prefer_not_to_say"
        ? null
        : draft.specialChoice;
    if (ids.length + (specialChoice ? 1 : 0) > q.max_selections!) {
      setError(
        `Choose at most ${q.max_selections} options. Remove one before adding another.`,
      );
      return;
    }
    edit({
      ...draft,
      optionIds: ids,
      specialChoice,
      otherText: specialChoice === "other" ? draft.otherText : "",
    });
  };
  const record = async (skip: boolean) => {
    if (busyRef.current) return;
    lastSkip.current = skip;
    busyRef.current = true;
    setBusy(true);
    setStatus(session.connected ? "Saving…" : "Keeping session draft…");
    try {
      const savedRevision = await session.keep(
        skip ? { ...emptyResponse(q.id), state: "skipped" } : draft,
        revision,
      );
      setRevision(savedRevision);
      setError("");
      setStatus(
        session.connected
          ? skip
            ? `Saved skip for prompt ${index + 1}.`
            : `Saved answer for prompt ${index + 1}.`
          : skip
            ? "Last prompt skipped for this session only."
            : "Last answer kept for this session only.",
      );
      if (index + 1 < category.questions.length) {
        const next = index + 1;
        setIndex(next);
        setDraft(session.draftFor(category.questions[next].id));
        setQuery("");
        setLimit(8);
      } else navigation.replace("Result", { id: category.id });
    } catch (e) {
      setStatus("Not confirmed. Your draft is still here.");
      setError(
        e instanceof Error ? e.message : "Could not keep this draft. Retry.",
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  const pool = q.option_pool ? catalogue.option_pools[q.option_pool] : null;
  const filtered = optionsFor(q)
    .filter((o) =>
      [o.label, ...(o.aliases || [])]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
    )
    .sort((a, b) => (pool ? a.label.localeCompare(b.label, "en") : 0));
  const visible = pool ? filtered.slice(0, limit) : filtered;
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / MY DNA"
      title={category.title.toUpperCase()}
      subtitle={`Prompt ${index + 1} of ${category.questions.length} · optional`}
      keyboard
      footer={
        <PrimaryAction
          label={busy ? "Saving…" : error ? "Retry answer" : "Next prompt"}
          disabled={busy}
          onPress={() => record(error ? lastSkip.current : false)}
        />
      }
    >
      <Note />
      <Heading>{q.prompt}</Heading>
      <Text style={s.caption}>
        {q.type === "text"
          ? "Plain text · maximum 400 characters"
          : q.exact_selections
            ? "Exactly seven of ten when answered. Skip is always available."
            : `Choose ${q.type === "single" ? "one" : `up to ${q.max_selections}`}, or skip.`}
      </Text>
      {pool && (
        <>
          <Text style={s.caption}>
            Curated preferences, not rankings or endorsements. Some names await
            release review. Watching a creator does not imply agreement.
          </Text>
          <Search
            label="Search named options"
            value={query}
            change={(v) => {
              setQuery(v);
              setLimit(8);
            }}
          />
          {draft.optionIds.length ? (
            <Text style={s.body}>
              Selected:{" "}
              {draft.optionIds
                .map((id) => optionsFor(q).find((o) => o.id === id)!.label)
                .join(", ")}
            </Text>
          ) : null}
        </>
      )}
      {q.type === "text" ? (
        <>
          <TextInput
            accessibilityLabel="Your written response"
            value={draft.text}
            onChangeText={(text) => edit({ ...draft, text })}
            multiline
            style={[s.input, s.written]}
          />
          <Text style={s.caption}>
            {[...draft.text].length} / 400 characters
          </Text>
        </>
      ) : (
        <View style={s.options}>
          {visible.map((o) => (
            <Choice
              key={o.id}
              label={o.label}
              selected={draft.optionIds.includes(o.id)}
              onPress={() => toggle(o.id)}
            />
          ))}
        </View>
      )}
      {pool && !filtered.length && (
        <Text role="status" accessibilityLiveRegion="polite" style={s.body}>
          No named options match. Clear search, choose Other, or skip.
        </Text>
      )}
      {pool && filtered.length > limit && (
        <PrimaryAction
          label="Show more named options"
          onPress={() => setLimit(limit + 8)}
        />
      )}
      {pool && (
        <View style={s.options}>
          {(["other", "none", "prefer_not_to_say"] as const)
            .filter((x) =>
              x === "other"
                ? q.allow_other && pool.allow_other
                : x === "none"
                  ? pool.allow_none
                  : pool.allow_prefer_not_to_say,
            )
            .map((x) => (
              <Choice
                key={x}
                label={
                  x === "other"
                    ? "Other"
                    : x === "none"
                      ? "None"
                      : "Prefer not to say"
                }
                selected={draft.specialChoice === x}
                onPress={() =>
                  edit({
                    ...draft,
                    optionIds: [],
                    specialChoice: draft.specialChoice === x ? null : x,
                    otherText: "",
                  })
                }
              />
            ))}
        </View>
      )}
      {draft.specialChoice === "other" && (
        <TextInput
          accessibilityLabel="Other preference"
          value={draft.otherText}
          onChangeText={(otherText) => edit({ ...draft, otherText })}
          multiline
          style={[s.input, s.written]}
        />
      )}
      <Text role="status" accessibilityLiveRegion="polite" style={s.caption}>
        {status ||
          (session.responses[q.id]
            ? session.connected
              ? session.responses[q.id].state === "skipped"
                ? "Saved skip."
                : "Saved answer."
              : `${session.responses[q.id].state} for this session only`
            : "Unanswered · nothing kept yet")}
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      ) : null}
      {session.connected && session.responses[q.id]?.state === "answered" && (
        <View style={s.card}>
          <Text style={s.body}>
            Saved answer:{" "}
            {session.visibility[q.id] === "college"
              ? "shared with approved students in your college"
              : session.visibility[q.id] === "connections"
                ? "shared with your current eligible accepted connections"
                : "private to you"}
            . Saving an answer resets sharing to private. VPs cannot read it.
          </Text>
          <Text style={s.caption}>
            Sharing applies to this answer only. Removing or changing its
            audience revokes future reads; people who already saw or copied it
            cannot have that content erased.
          </Text>
          {(() => {
            const current = session.visibility[q.id] || "private";
            const disabled = busy || JSON.stringify(session.responses[q.id]) !== JSON.stringify(draft);
            const choose = (audience: "private" | "college" | "connections") =>
              setConfirmShare({ audience, revision: session.revision });
            return (
              <>
                {current !== "private" && <PrimaryAction disabled={disabled} label="Make saved answer private" onPress={() => choose("private")} />}
                {current !== "college" && <PrimaryAction disabled={disabled} label="Share saved answer with college students" onPress={() => choose("college")} />}
                {current !== "connections" && connections.mode === "emulator" && connections.ready && connections.mutual.length > 0 && (
                  <PrimaryAction disabled={disabled} label="Share saved answer with accepted connections" onPress={() => choose("connections")} />
                )}
                {current === "connections" && <PrimaryAction disabled={disabled} label="Update sharing to accepted connections" onPress={() => choose("connections")} />}
                {connections.mode === "emulator" && !connections.ready && <Text accessibilityLiveRegion="polite" style={s.caption}>Checking accepted connections before enabling this audience.</Text>}
                {connections.mode === "emulator" && connections.ready && connections.mutual.length === 0 && current !== "connections" && <Text style={s.caption}>The accepted-connections audience becomes available after an eligible connection is accepted.</Text>}
                {connections.mode === "emulator" && connections.error ? <><Text accessibilityRole="alert" style={s.error}>{connections.error}</Text><PrimaryAction label="Retry accepted connections" onPress={() => void connections.reload()} /></> : null}
                {connections.mode === "development" && <Text style={s.caption}>Connection sharing is unavailable in this environment. No preview audience is substituted.</Text>}
              </>
            );
          })()}
          <Sheet
            visible={!!confirmShare}
            title={
              confirmShare?.audience === "private"
                ? "MAKE THIS ANSWER PRIVATE?"
                : confirmShare?.audience === "connections"
                  ? "SHARE WITH ACCEPTED CONNECTIONS?"
                  : "SHARE THIS SAVED ANSWER?"
            }
            onClose={() => {
              if (!busy) setConfirmShare(null);
            }}
          >
            <Text style={s.body}>
              {confirmShare?.audience === "private"
                ? "Remove it from future reads for the previous audience. People who already saw it cannot unsee it."
                : confirmShare?.audience === "connections"
                  ? "Only your currently accepted, eligible student connections in this college can read this one answer. Accepting a connection never shares answers. Removing the connection or your consent blocks future reads; reconnecting does not restore consent. VPs and other college students are denied."
                  : "Approved students in this college can read this answer. Other answers stay private. VPs cannot access it. You can revoke future reads."}
            </Text>
            <PrimaryAction
              label="Cancel sharing change"
              disabled={busy}
              onPress={() => setConfirmShare(null)}
            />
            <PrimaryAction
              label={busy ? "Saving sharing choice…" : "Confirm sharing choice"}
              disabled={busy}
              onPress={async () => {
                if (busyRef.current) return;
                busyRef.current = true;
                setBusy(true);
                setStatus("Saving sharing choice…");
                try {
                  const savedRevision = await session.share(
                    q.id,
                    confirmShare!.audience,
                    confirmShare!.revision,
                  );
                  setRevision(savedRevision);
                  setError("");
                  setStatus("Saved sharing choice.");
                  setConfirmShare(null);
                } catch (e) {
                  setStatus("Sharing not confirmed. Retry.");
                  setError(e instanceof Error ? e.message : "Sharing failed.");
                } finally {
                  busyRef.current = false;
                  setBusy(false);
                }
              }}
            />
            {error && (
              <Text accessibilityRole="alert" style={s.error}>
                {error}
              </Text>
            )}
          </Sheet>
        </View>
      )}
      {error && (
        <PrimaryAction
          label="Retry DNA save"
          disabled={busy}
          onPress={() => record(lastSkip.current)}
        />
      )}
      {error && (
        <PrimaryAction
          label="Reload latest answer"
          onPress={() => {
            const latest = session.responses[q.id] || emptyResponse(q.id);
            setDraft(latest);
            session.editDraft(latest);
            setRevision(session.revision);
            setError("");
            setStatus(
              session.connected
                ? "Latest saved answer loaded."
                : "Latest session answer loaded.",
            );
          }}
        />
      )}
      <PrimaryAction
        label="Skip this prompt"
        disabled={busy}
        onPress={() => record(true)}
      />
      {index > 0 && (
        <PrimaryAction
          label="Previous prompt"
          disabled={busy}
          onPress={() => move(index - 1)}
        />
      )}
    </Frame>
  );
}
export function CatalogueResultScreen({ navigation, route }: any) {
  const session = useCatalogue(),
    category = findCategory(route.params?.id || "");
  const p = category ? progress(category, session.responses) : null;
  if (session.status !== "ready")
    return <Unavailable navigation={navigation} />;
  return (
    <Frame
      navigation={navigation}
      title="YOUR OWN PACE"
      subtitle={category?.title}
      footer={
        <PrimaryAction
          label="Back to DNA categories"
          onPress={() => navigation.popTo("Lab")}
        />
      }
    >
      <View style={s.card}>
        <Icon name="dna" size={52} />
        <Text style={s.title}>
          {p?.answered || 0} answered · {p?.skipped || 0} skipped
        </Text>
        <Text style={s.body}>
          Preferences and reflections, not a personality score. Skips are
          separate from answers.
        </Text>
      </View>
      <Note />
      <PrimaryAction
        label="Review this category"
        onPress={() => navigation.replace("Category", { id: category?.id })}
      />
    </Frame>
  );
}
export function CatalogueHighlightsScreen({ navigation }: any) {
  const session = useCatalogue();
  if (session.status !== "ready")
    return <Unavailable navigation={navigation} />;
  return <HighlightsEditor navigation={navigation} />;
}
function HighlightsEditor({ navigation }: any) {
  const session = useCatalogue();
  const [ids, setIds] = useState([...session.highlights]),
    [query, setQuery] = useState(""),
    [error, setError] = useState(""),
    [limit, setLimit] = useState(12);
  const [revision, setRevision] = useState(session.revision);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const available = allTags.filter((t) =>
    `${t.label} ${catalogue.categories.find((c) => c.suggested_interest_tags.some((x) => x.id === t.id))?.title}`
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const choose = (id: string) => {
    if (ids.includes(id)) {
      setIds(ids.filter((x) => x !== id));
      setError("");
    } else if (ids.length < 4) {
      setIds([...ids, id]);
      setError("");
    } else
      setError("Choose at most four highlights. Remove one to add another.");
  };
  return (
    <Frame
      navigation={navigation}
      title="YOUR CHOSEN HIGHLIGHTS"
      subtitle="Zero to four interests. Never an automatic answer dump."
      keyboard
      footer={
        <PrimaryAction
          label={
            busy
              ? "Saving highlights…"
              : session.connected
                ? "Save highlights"
                : "Keep session highlights"
          }
          disabled={busy}
          onPress={async () => {
            if (busyRef.current) return;
            busyRef.current = true;
            setBusy(true);
            try {
              const savedRevision = await session.chooseHighlights(
                ids,
                revision,
              );
              setRevision(savedRevision);
              navigation.goBack();
            } catch (e) {
              setError(
                e instanceof Error
                  ? e.message
                  : "Could not keep highlights. Retry.",
              );
            } finally {
              busyRef.current = false;
              setBusy(false);
            }
          }}
        />
      }
    >
      <Note />
      <Heading>{ids.length} / 4 selected</Heading>
      <Text style={s.caption}>
        {session.connected
          ? "These explicit highlights are saved separately for your profile. Raw answers are never added to public profiles."
          : "These remain a private session preview. Nothing is published to your public profile."}
      </Text>
      <View style={s.wrap}>
        {ids.map((id) => (
          <Choice
            key={id}
            label={`Remove ${allTags.find((t) => t.id === id)!.label}`}
            onPress={() => {
              setIds(ids.filter((x) => x !== id));
              setError("");
            }}
          />
        ))}
      </View>
      <Search
        label="Search DNA highlights"
        value={query}
        change={(v) => {
          setQuery(v);
          setLimit(12);
        }}
      />
      {error ? (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      ) : null}
      {error && (
        <PrimaryAction
          label="Reload latest highlights"
          disabled={busy}
          onPress={() => {
            setIds([...session.highlights]);
            setRevision(session.revision);
            setError("");
          }}
        />
      )}
      {!available.length && (
        <Text role="status" accessibilityLiveRegion="polite" style={s.body}>
          No highlights match. Clear your search to browse.
        </Text>
      )}
      <View style={s.options}>
        {available.slice(0, limit).map((t) => (
          <Choice
            key={t.id}
            label={`Choose ${t.label}`}
            selected={ids.includes(t.id)}
            onPress={() => choose(t.id)}
          />
        ))}
      </View>
      {available.length > limit && (
        <PrimaryAction
          label="Show more highlights"
          onPress={() => setLimit(limit + 12)}
        />
      )}
    </Frame>
  );
}
const s = StyleSheet.create({
  card: {
    borderWidth: 1.2,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 18,
    gap: 10,
    backgroundColor: c.paper,
    marginVertical: 10,
  },
  choice: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    padding: 14,
    minHeight: 48,
    backgroundColor: c.paper,
    gap: 5,
  },
  row: { flexDirection: "row", gap: 12, alignItems: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 12 },
  options: { gap: 9, marginVertical: 12 },
  title: { fontFamily: f.bold, fontSize: 20, color: c.ink },
  body: { fontFamily: f.body, fontSize: 15, lineHeight: 23, color: c.ink },
  caption: {
    fontFamily: f.body,
    fontSize: 12,
    lineHeight: 19,
    color: c.muted,
    marginVertical: 8,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    paddingHorizontal: 12,
    gap: 8,
    marginVertical: 12,
  },
  input: {
    fontFamily: f.body,
    fontSize: 16,
    lineHeight: 24,
    color: c.ink,
    flex: 1,
    minHeight: 48,
  },
  written: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    padding: 14,
    minHeight: 140,
    textAlignVertical: "top",
  },
  error: {
    fontFamily: f.medium,
    fontSize: 14,
    lineHeight: 22,
    color: c.error,
    marginVertical: 10,
  },
  pill: { backgroundColor: c.yellow, borderRadius: 14, padding: 12 },
});
