import React, { useRef, useState } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { Frame } from "./LabScreens";
import {
  Action,
  CircleButton,
  PrimaryAction,
  Heading,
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

function Note() {
  const session = useCatalogue();
  return (
    <Text style={s.caption}>
      {session.modeLabel}. Refresh clears drafts. Private account saving and
      sharing are next steps.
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
  const { highlights } = useCatalogue();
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
  const [index, setIndex] = useState(initialIndex);
  const [draft, setDraft] = useState<Response>(() =>
    session.draftFor(category.questions[initialIndex].id),
  );
  const [revision, setRevision] = useState(session.revision);
  const [query, setQuery] = useState(""),
    [limit, setLimit] = useState(8),
    [error, setError] = useState(""),
    [status, setStatus] = useState("");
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
  const record = (skip: boolean) => {
    try {
      session.keep(
        skip ? { ...emptyResponse(q.id), state: "skipped" } : draft,
        revision,
      );
      setRevision(revision + 1);
      setError("");
      setStatus(
        skip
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
      setError(
        e instanceof Error ? e.message : "Could not keep this draft. Retry.",
      );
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
          label={error ? "Retry answer" : "Next prompt"}
          onPress={() => record(false)}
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
            ? `${session.responses[q.id].state} for this session only`
            : "Unanswered · nothing kept yet")}
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      ) : null}
      {error && (
        <PrimaryAction
          label="Reload latest answer"
          onPress={() => {
            setDraft(session.responses[q.id] || emptyResponse(q.id));
            setRevision(session.revision);
            setError("");
          }}
        />
      )}
      <PrimaryAction label="Skip this prompt" onPress={() => record(true)} />
      {index > 0 && (
        <PrimaryAction
          label="Previous prompt"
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
  const [ids, setIds] = useState([...session.highlights]),
    [query, setQuery] = useState(""),
    [error, setError] = useState(""),
    [limit, setLimit] = useState(12);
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
          label="Keep session highlights"
          onPress={() => {
            try {
              session.chooseHighlights(ids);
              navigation.goBack();
            } catch (e) {
              setError(
                e instanceof Error
                  ? e.message
                  : "Could not keep highlights. Retry.",
              );
            }
          }}
        />
      }
    >
      <Note />
      <Heading>{ids.length} / 4 selected</Heading>
      <Text style={s.caption}>
        These remain a private session preview. Nothing is published to your
        public profile.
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
