import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import {
  Response,
  emptyResponse,
  validateResponse,
  validateHighlights,
  catalogue,
  clusters,
  progress,
} from "../data/catalogue";
import { colors } from "../../../shared/theme/tokens";

type Session = {
  responses: Record<string, Response>;
  highlights: string[];
  revision: number;
};
const empty = (): Session => ({ responses: {}, highlights: [], revision: 0 });
type Value = Session & {
  modeLabel: string;
  draftFor: (id: string) => Response;
  editDraft: (r: Response) => void;
  keep: (r: Response, revision: number) => void;
  chooseHighlights: (ids: string[]) => void;
};
const Context = createContext<Value | null>(null);
export function CatalogueProvider({ children }: { children: React.ReactNode }) {
  const auth = useFirebaseSession();
  const scope = `${auth.mode}:${auth.session?.uid}:${auth.membership?.collegeId}:${auth.phase}:${auth.membership?.role}`;
  const memory = useRef({
    scope,
    value: empty(),
    drafts: {} as Record<string, Response>,
  });
  const [view, setView] = useState({ scope, value: empty() });
  if (memory.current.scope !== scope)
    memory.current = { scope, value: empty(), drafts: {} };
  useEffect(() => {
    setView({ scope, value: memory.current.value });
  }, [scope]);
  const allowed =
    auth.mode === "preview" ||
    (auth.phase === "approved" &&
      auth.membership?.status === "approved" &&
      auth.membership.role === "student");
  const guard = () => {
    if (!allowed || memory.current.scope !== scope)
      throw new Error("This account can no longer edit the owner draft.");
  };
  const value = view.scope === scope && allowed ? view.value : empty();
  const keep = (r: Response, revision: number) => {
    guard();
    const invalid = validateResponse(r);
    if (invalid) throw new Error(invalid);
    if (memory.current.value.revision !== revision)
      throw new Error(
        "This session changed. Reload the latest answer before retrying.",
      );
    const next = {
      ...memory.current.value,
      responses: {
        ...memory.current.value.responses,
        [r.questionId]: { ...r, optionIds: [...r.optionIds] },
      },
      revision: revision + 1,
    };
    memory.current.value = next;
    delete memory.current.drafts[r.questionId];
    setView({ scope, value: next });
  };
  return (
    <Context.Provider
      value={{
        ...value,
        modeLabel:
          auth.mode === "preview"
            ? "Content preview · session only · not shared"
            : auth.mode === "emulator"
              ? "Emulator account · session draft · not shared"
              : "Owner draft · session only · cloud saving unavailable",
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
        keep,
        chooseHighlights: (ids) => {
          guard();
          const invalid = validateHighlights(ids);
          if (invalid) throw new Error(invalid);
          const next = { ...memory.current.value, highlights: [...ids] };
          memory.current.value = next;
          setView({ scope, value: next });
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
  const { responses } = useCatalogue();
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
      progressLabel: `${answered} answered`,
    };
  });
}
