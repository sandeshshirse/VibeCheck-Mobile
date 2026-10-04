import content from "./catalogue.v1.json";

export type Option = {
  id: string;
  label: string;
  aliases?: string[];
  identity_status?: string;
  source_ids?: string[];
};
export type Prompt = {
  id: string;
  type: "single" | "multi" | "text";
  prompt: string;
  options?: Option[];
  option_pool?: string;
  max_selections?: number;
  min_selections_if_answered?: number;
  exact_selections?: number;
  max_characters?: number;
  allow_other?: boolean;
  allow_skip: boolean;
  required: boolean;
  default_visibility: string;
};
export type DNACategory = {
  id: string;
  title: string;
  description: string;
  cluster: string;
  optional: boolean;
  default_visibility: string;
  suggested_interest_tags: Option[];
  questions: Prompt[];
};
export type Pool = {
  id: string;
  entries: Option[];
  searchable: boolean;
  allow_other: boolean;
  allow_none: boolean;
  allow_prefer_not_to_say: boolean;
};
export type Catalogue = {
  schema_version: number;
  policy: { version: string; visibility_default: string };
  categories: DNACategory[];
  option_pools: Record<string, Pool>;
  sources: { id: string }[];
};
export const catalogue = content as Catalogue;
export const catalogueVersion = catalogue.policy.version;
export const clusters = [
  ...new Set(catalogue.categories.map((c) => c.cluster)),
];
export const allTags = catalogue.categories.flatMap(
  (c) => c.suggested_interest_tags,
);
export function findCategory(id: string) {
  const aliases: Record<string, string> = { coding: "tech", movies: "screen" };
  return catalogue.categories.find((c) => c.id === (aliases[id] || id));
}
export function findQuestion(id: string) {
  return catalogue.categories
    .flatMap((c) => c.questions)
    .find((q) => q.id === id);
}
export function optionsFor(q: Prompt): Option[] {
  return q.option_pool
    ? catalogue.option_pools[q.option_pool].entries
    : q.options || [];
}

export function validateCatalogue(value: Catalogue): string[] {
  const errors: string[] = [],
    ids = new Set<string>();
  const check = (ok: unknown, message: string) => {
    if (!ok) errors.push(message);
  };
  const identity = (id: string) => {
    check(
      typeof id === "string" && !!id && !ids.has(id),
      `Invalid or duplicate ID: ${id}`,
    );
    ids.add(id);
  };
  check(
    value.schema_version === 1 &&
      value.policy.version === "dna-catalogue-1.0.0-draft",
    "Unsupported catalogue version.",
  );
  check(
    value.policy.visibility_default === "private",
    "Default visibility must be private.",
  );
  check(value.categories.length === 28, "Expected 28 categories.");
  const sources = new Set(value.sources.map((s) => s.id));
  Object.entries(value.option_pools).forEach(([id, pool]) => {
    identity(pool.id);
    check(pool.id === id && pool.searchable, `Invalid searchable pool: ${id}`);
    pool.entries.forEach((o) => {
      identity(o.id);
      check(!!o.label.trim(), `Empty option: ${o.id}`);
      check(
        (o.source_ids || []).every((s) => sources.has(s)),
        `Unknown source: ${o.id}`,
      );
    });
  });
  let total = 0,
    structured = 0,
    written = 0,
    tags = 0;
  value.categories.forEach((c) => {
    identity(c.id);
    check(
      !!c.title.trim() && !!c.description.trim() && !!c.cluster,
      `Incomplete category: ${c.id}`,
    );
    check(
      c.optional && c.default_visibility === "private",
      `Category must be optional/private: ${c.id}`,
    );
    const count = c.id === "love" || c.id === "friendship" ? 15 : 10;
    check(
      c.questions.length === count &&
        c.questions.filter((q) => q.type === "text").length ===
          (count === 15 ? 4 : 3),
      `Wrong prompt split: ${c.id}`,
    );
    check(
      c.suggested_interest_tags.length === 10,
      `Expected ten tags: ${c.id}`,
    );
    c.suggested_interest_tags.forEach((t) => {
      identity(t.id);
      tags++;
      check(!!t.label.trim(), `Empty tag: ${t.id}`);
    });
    c.questions.forEach((q) => {
      identity(q.id);
      total++;
      check(
        q.id.startsWith(`${c.id}.q`) && !!q.prompt.trim(),
        `Invalid question: ${q.id}`,
      );
      check(
        q.allow_skip && !q.required && q.default_visibility === "private",
        `Prompt must be skippable/private: ${q.id}`,
      );
      if (q.type === "text") {
        written++;
        check(
          q.max_characters === 400 && !q.options && !q.option_pool,
          `Invalid text contract: ${q.id}`,
        );
      } else {
        structured++;
        check(
          q.type === "single" || q.type === "multi",
          `Unknown type: ${q.id}`,
        );
        check(
          !!q.option_pool !== !!q.options,
          `Specify one option source: ${q.id}`,
        );
        const pool = q.option_pool
          ? value.option_pools[q.option_pool]
          : undefined;
        check(!q.option_pool || !!pool, `Unknown pool: ${q.id}`);
        q.options?.forEach((o) => {
          identity(o.id);
          check(!!o.label.trim(), `Empty option: ${o.id}`);
        });
        const available = (q.options || pool?.entries || []).length;
        check(
          Number.isInteger(q.max_selections) &&
            q.max_selections! > 0 &&
            q.max_selections! <= available,
          `Invalid maximum: ${q.id}`,
        );
        check(
          q.type !== "single" || q.max_selections === 1,
          `Invalid single choice: ${q.id}`,
        );
        check(
          q.min_selections_if_answered === (q.id === "future.q01" ? 7 : 1),
          `Invalid minimum: ${q.id}`,
        );
      }
      check(
        q.id === "future.q01"
          ? q.exact_selections === 7 &&
              q.max_selections === 7 &&
              q.options?.length === 10
          : q.exact_selections === undefined,
        `Invalid exact-seven rule: ${q.id}`,
      );
    });
  });
  check(
    total === 290 && structured === 204 && written === 86 && tags === 280,
    "Catalogue totals differ from 290/204/86/280.",
  );
  check(
    Object.keys(value.option_pools).length === 23,
    "Expected 23 named pools.",
  );
  return errors;
}

export type Response = {
  version: string;
  questionId: string;
  state: "answered" | "skipped";
  optionIds: string[];
  text: string;
  otherText: string;
  specialChoice: "other" | "none" | "prefer_not_to_say" | null;
};
export function emptyResponse(questionId: string): Response {
  return {
    version: catalogueVersion,
    questionId,
    state: "answered",
    optionIds: [],
    text: "",
    otherText: "",
    specialChoice: null,
  };
}
export function validateResponse(r: Response): string | null {
  if (
    !r ||
    Object.keys(r).some(
      (k) =>
        ![
          "version",
          "questionId",
          "state",
          "optionIds",
          "text",
          "otherText",
          "specialChoice",
        ].includes(k),
    ) ||
    r.version !== catalogueVersion
  )
    return "Unsupported answer or catalogue version.";
  const q = findQuestion(r.questionId);
  if (
    !q ||
    !["answered", "skipped"].includes(r.state) ||
    !Array.isArray(r.optionIds) ||
    typeof r.text !== "string" ||
    typeof r.otherText !== "string" ||
    ![null, "other", "none", "prefer_not_to_say"].includes(r.specialChoice)
  )
    return "Choose a known prompt and valid answer fields.";
  if ([...r.text].length > 400 || [...r.otherText].length > 400)
    return "Use at most 400 characters.";
  if (r.state === "skipped")
    return r.optionIds.length || r.text || r.otherText || r.specialChoice
      ? "A skipped prompt cannot include an answer."
      : null;
  if (q.type === "text")
    return r.optionIds.length ||
      r.specialChoice ||
      r.otherText ||
      !r.text.trim()
      ? "Write an answer or skip this prompt."
      : null;
  if (
    r.text ||
    new Set(r.optionIds).size !== r.optionIds.length ||
    r.optionIds.some((id) => !optionsFor(q).some((o) => o.id === id))
  )
    return "Select distinct options from this prompt.";
  const pool = q.option_pool
    ? catalogue.option_pools[q.option_pool]
    : undefined;
  if (
    r.specialChoice &&
    (!pool ||
      (r.specialChoice === "other"
        ? !q.allow_other || !pool.allow_other
        : r.specialChoice === "none"
          ? !pool.allow_none
          : !pool.allow_prefer_not_to_say))
  )
    return "This special choice is not supported.";
  if (
    (r.specialChoice !== "other" && r.otherText) ||
    (r.specialChoice === "other" && !r.otherText.trim())
  )
    return "Enter separate text for Other, or clear that field.";
  const exclusive =
    r.specialChoice === "none" ||
    r.specialChoice === "prefer_not_to_say" ||
    r.optionIds.some((id) =>
      /^(none|prefer not to say)/i.test(
        optionsFor(q).find((o) => o.id === id)!.label,
      ),
    );
  const count = r.optionIds.length + (r.specialChoice ? 1 : 0);
  if (exclusive && count !== 1)
    return "None and Prefer not to say must be selected alone.";
  if (q.exact_selections && count !== q.exact_selections)
    return "Choose exactly seven distinct priorities, or skip this prompt.";
  if (count < (q.min_selections_if_answered || 1) || count > q.max_selections!)
    return `Choose one to ${q.max_selections} options, or skip.`;
  return null;
}
export function validateHighlights(ids: string[]): string | null {
  return !Array.isArray(ids) ||
    ids.length > 4 ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !allTags.some((t) => t.id === id))
    ? "Choose zero to four distinct catalogue highlights."
    : null;
}
export function progress(
  category: DNACategory,
  responses: Record<string, Response>,
) {
  const known = category.questions.map((q) => responses[q.id]).filter(Boolean);
  return {
    answered: known.filter((r) => r.state === "answered").length,
    skipped: known.filter((r) => r.state === "skipped").length,
    resolved: known.length,
    state:
      known.length === 0
        ? "not_started"
        : known.length === category.questions.length
          ? "resolved"
          : "in_progress",
  };
}
