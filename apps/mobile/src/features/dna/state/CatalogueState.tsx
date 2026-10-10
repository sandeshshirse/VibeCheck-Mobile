import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import { watchDNA, dnaMutation } from "../../../services/firebase/dnaService";
import {
  Response,
  emptyResponse,
  validateResponse,
  validateHighlights,
  catalogueVersion,
  catalogue,
  clusters,
  progress,
} from "../data/catalogue";
import { colors } from "../../../shared/theme/tokens";
type Session = {
  responses: Record<string, Response>;
  highlights: string[];
  visibility: Record<string, "private" | "college" | "connections">;
  revision: number;
};
const empty = (): Session => ({
  responses: {},
  highlights: [],
  visibility: {},
  revision: 0,
});
type Value = Session & {
  modeLabel: string;
  connected: boolean;
  status: "loading" | "ready" | "error";
  error: string;
  retry: () => void;
  draftFor: (id: string) => Response;
  editDraft: (r: Response) => void;
  keep: (r: Response, revision: number) => Promise<number>;
  chooseHighlights: (ids: string[], revision: number) => Promise<number>;
  share: (
    id: string,
    audience: "private" | "college" | "connections",
    revision: number,
  ) => Promise<number>;
};
const Context = createContext<Value | null>(null);
export function CatalogueProvider({ children }: { children: React.ReactNode }) {
  const auth = useFirebaseSession();
  const scope = `${auth.mode}:${auth.session?.uid}:${auth.membership?.collegeId}:${auth.phase}:${auth.membership?.role}`;
  const connected = auth.mode !== "preview";
  const allowed =
    !connected ||
    (auth.phase === "approved" &&
      auth.membership?.status === "approved" &&
      auth.membership.role === "student");
  const memory = useRef({
    scope,
    value: empty(),
    drafts: {} as Record<string, Response>,
    operations: new Map<string, string>(),
    busy: false,
    ready: !connected,
  });
  const [view, setView] = useState({
    scope,
    value: empty(),
    status: (!connected ? "ready" : "loading") as Value["status"],
    error: "",
  });
  const [attempt, setAttempt] = useState(0);
  if (memory.current.scope !== scope) {
    memory.current.ready = false;
    memory.current.value = empty();
    memory.current.drafts = {};
    memory.current.operations.clear();
    memory.current = {
      scope,
      value: empty(),
      drafts: {},
      operations: new Map(),
      busy: false,
      ready: !connected,
    };
  }
  useEffect(
    () => () => {
      memory.current.ready = false;
      memory.current.value = empty();
      memory.current.drafts = {};
      memory.current.operations.clear();
    },
    [],
  );
  useEffect(() => {
    const target = memory.current;
    let active = true,
      stop = () => {};
    const fail = (e: Error) => {
      if (active && memory.current === target) {
        target.ready = false;
        target.value = empty();
        setView({ scope, value: empty(), status: "error", error: e.message });
      }
    };
    target.ready = !connected;
    setView({
      scope,
      value: connected ? empty() : target.value,
      status: connected ? "loading" : "ready",
      error: "",
    });
    if (!allowed) {
      fail(new Error("DNA requires approved student membership."));
      return;
    }
    if (connected) {
      try {
        stop = watchDNA(
          auth.membership!.collegeId,
          auth.session!.uid,
          (record) => {
            if (!active || memory.current !== target) return;
            const next = record
              ? {
                  responses: Object.fromEntries(
                    Object.entries(record.responses).map(([id, a]) => [
                      id,
                      {
                        version: a.version,
                        questionId: a.questionId,
                        state: a.state,
                        optionIds: a.optionIds,
                        text: a.text,
                        otherText: a.otherText,
                        specialChoice: a.specialChoice,
                      },
                    ]),
                  ),
                  highlights: record.highlights,
                  revision: record.revision,
                  visibility: Object.fromEntries(
                    Object.entries(record.responses).map(([id, a]) => [
                      id,
                      a.visibility,
                    ]),
                  ),
                }
              : empty();
            target.value = next;
            target.ready = true;
            setView({ scope, value: next, status: "ready", error: "" });
          },
          fail,
        );
      } catch (e) {
        fail(e instanceof Error ? e : new Error("DNA loading failed."));
      }
    }
    return () => {
      active = false;
      target.ready = false;
      stop();
    };
  }, [scope, attempt, connected, allowed]);
  const guard = () => {
    if (!allowed || memory.current.scope !== scope || !memory.current.ready)
      throw new Error(
        "DNA is not ready for this account. Retry loading before editing.",
      );
  };
  const visible =
    view.scope === scope && allowed
      ? view
      : { scope, value: empty(), status: "loading" as const, error: "" };
  async function mutate(
    name: "saveDNAAnswer" | "saveDNAHighlights" | "shareDNAAnswer",
    fields: Record<string, unknown>,
    revision: number,
    local: (value: Session) => Session,
  ) {
    guard();
    const target = memory.current;
    if (target.busy)
      throw new Error(
        "A DNA save is already in progress. Wait before retrying.",
      );
    target.busy = true;
    try {
      if (!connected) {
        if (target.value.revision !== revision)
          throw new Error(
            "This session changed. Reload the latest answer before retrying.",
          );
        const next = { ...local(target.value), revision: revision + 1 };
        target.value = next;
        setView({ scope, value: next, status: "ready", error: "" });
        return next.revision;
      }
      const payload = {
        collegeId: auth.membership!.collegeId,
        version: catalogueVersion,
        expectedRevision: revision,
        ...fields,
      };
      const fingerprint = JSON.stringify([name, payload]);
      let operationId = target.operations.get(fingerprint);
      if (!operationId) {
        operationId = `dna-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        target.operations.set(fingerprint, operationId);
      }
      const result = await dnaMutation(name, { ...payload, operationId });
      if (memory.current !== target || !target.ready)
        throw new Error("Account or access changed during saving.");
      // Apply only acknowledged state; never regress a newer listener revision.
      if (target.value.revision <= result.revision) {
        const next = { ...local(target.value), revision: result.revision };
        target.value = next;
        setView({ scope, value: next, status: "ready", error: "" });
      }
      target.operations.delete(fingerprint);
      return result.revision;
    } finally {
      target.busy = false;
    }
  }
  return (
    <Context.Provider
      value={{
        ...visible.value,
        connected,
        status: visible.status,
        error: visible.error,
        retry: () => setAttempt((x) => x + 1),
        modeLabel: !connected
          ? "Content preview \u00b7 session only \u00b7 not shared"
          : auth.mode === "emulator"
            ? "Private DNA \u00b7 local emulator account"
            : "Cloud DNA service unavailable",
        draftFor: (id) => {
          guard();
          return (
            memory.current.drafts[id] ||
            memory.current.value.responses[id] ||
            emptyResponse(id)
          );
        },
        editDraft: (r) => {
          guard();
          memory.current.drafts[r.questionId] = {
            ...r,
            optionIds: [...r.optionIds],
          };
        },
        keep: async (r, revision) => {
          const invalid = validateResponse(r);
          if (invalid) throw new Error(invalid);
          const target = memory.current;
          const saved = await mutate(
            "saveDNAAnswer",
            { response: r },
            revision,
            (value) => ({
              ...value,
              responses: {
                ...value.responses,
                [r.questionId]: { ...r, optionIds: [...r.optionIds] },
              },
              visibility: { ...value.visibility, [r.questionId]: "private" },
            }),
          );
          if (memory.current === target) delete target.drafts[r.questionId];
          return saved;
        },
        chooseHighlights: async (ids, revision) => {
          const invalid = validateHighlights(ids);
          if (invalid) throw new Error(invalid);
          return mutate(
            "saveDNAHighlights",
            { highlights: ids },
            revision,
            (value) => ({ ...value, highlights: [...ids] }),
          );
        },
        share: async (id, audience, revision) => {
          if (!connected)
            throw new Error("Sharing is unavailable in content preview.");
          return mutate(
            "shareDNAAnswer",
            { questionId: id, audience },
            revision,
            (value) => ({
              ...value,
              visibility: { ...value.visibility, [id]: audience },
            }),
          );
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useCatalogue() {
  const value = useContext(Context);
  if (!value) throw new Error("Catalogue provider is missing.");
  return value;
}
export function useCatalogueWorlds() {
  const { responses, status } = useCatalogue();
  const palette = [
    colors.lavender,
    colors.mint,
    colors.yellow,
    colors.paper,
    colors.white,
  ];
  return clusters.map((cluster, index) => {
    const members = catalogue.categories.filter((c) => c.cluster === cluster);
    const answered = members.reduce(
      (n, c) => n + progress(c, responses).answered,
      0,
    );
    return {
      id: cluster,
      title: cluster,
      color: palette[index % palette.length],
      progressLabel:
        status === "ready"
          ? `${answered} answered`
          : status === "loading"
            ? "Loading?"
            : "Unavailable",
    };
  });
}
