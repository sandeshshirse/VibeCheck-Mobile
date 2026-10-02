import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { students } from "../../discovery/data/students";
const KEY = "vibecheck.connections-preview.v2";
const OLD_KEY = "vibecheck.request-preview.v1";
type State = {
  version: 2;
  outgoing: string[];
  incoming: string[];
  mutual: string[];
};
const initial = (): State => ({
  version: 2,
  outgoing: [],
  incoming: ["zoya", "dev"],
  mutual: [],
});
const validIds = (ids: unknown): string[] =>
  Array.isArray(ids)
    ? Array.from(new Set(ids.filter((id) => students.some((s) => s.id === id))))
    : [];
function parse(raw: string): State {
  const saved = JSON.parse(raw);
  if (
    saved.version !== 2 ||
    !Array.isArray(saved.outgoing) ||
    !Array.isArray(saved.incoming) ||
    !Array.isArray(saved.mutual)
  )
    throw Error();
  const mutual = validIds(saved.mutual);
  const outgoing = validIds(saved.outgoing).filter(
    (id) => !mutual.includes(id),
  );
  const incoming = validIds(saved.incoming).filter(
    (id) => !mutual.includes(id) && !outgoing.includes(id),
  );
  return { version: 2, outgoing, incoming, mutual };
}
type ConnectionContext = {
  pending: string[];
  incoming: string[];
  mutual: string[];
  ready: boolean;
  notice: string;
  change: (id: string, send: boolean) => Promise<void>;
  respond: (id: string, accept: boolean) => Promise<void>;
  restoreIncoming: (id: string) => Promise<void>;
  removeFriend: (id: string) => Promise<void>;
};
const Context = createContext<ConnectionContext | null>(null);
export function ConnectionsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<State>(initial),
    [ready, setReady] = useState(false),
    [notice, setNotice] = useState("");
  const current = useRef<State>(initial());
  const locked = useRef(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        let next = initial();
        if (raw) {
          try {
            next = parse(raw);
          } catch {
            if (alive)
              setNotice(
                "Saved connections could not be read. Showing fresh sample requests.",
              );
          }
        } else {
          const old = await AsyncStorage.getItem(OLD_KEY);
          if (old) {
            try {
              const saved = JSON.parse(old);
              if (!Array.isArray(saved)) throw Error();
              next.outgoing = validIds(saved);
              next.incoming = next.incoming.filter(
                (id) => !next.outgoing.includes(id),
              );
            } catch {
              if (alive)
                setNotice(
                  "Saved requests could not be read. Showing a fresh preview.",
                );
            }
          }
        }
        if (alive) {
          current.current = next;
          setState(next);
        }
      } catch {
        if (alive)
          setNotice(
            "Local storage is unavailable. Connection previews may not save.",
          );
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  async function commit(id: string, operation: (s: State) => State) {
    if (!ready || locked.current || !students.some((s) => s.id === id))
      throw Error();
    locked.current = true;
    try {
      const next = operation(current.current);
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      current.current = next;
      setState(next);
    } finally {
      locked.current = false;
    }
  }
  const change = (id: string, send: boolean) =>
    commit(id, (s) => {
      if (send && (s.incoming.includes(id) || s.mutual.includes(id)))
        throw Error();
      return {
        ...s,
        outgoing: send
          ? Array.from(new Set([...s.outgoing, id]))
          : s.outgoing.filter((x) => x !== id),
      };
    });
  const respond = (id: string, accept: boolean) =>
    commit(id, (s) => {
      if (!s.incoming.includes(id)) throw Error();
      return {
        ...s,
        incoming: s.incoming.filter((x) => x !== id),
        outgoing: s.outgoing.filter((x) => x !== id),
        mutual: accept ? Array.from(new Set([...s.mutual, id])) : s.mutual,
      };
    });
  const restoreIncoming = (id: string) =>
    commit(id, (s) => {
      if (s.mutual.includes(id) || s.outgoing.includes(id)) throw Error();
      return { ...s, incoming: Array.from(new Set([...s.incoming, id])) };
    });
  const removeFriend = (id: string) =>
    commit(id, (s) => ({ ...s, mutual: s.mutual.filter((x) => x !== id) }));
  return (
    <Context.Provider
      value={{
        pending: state.outgoing,
        incoming: state.incoming,
        mutual: state.mutual,
        ready,
        notice,
        change,
        respond,
        restoreIncoming,
        removeFriend,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useConnections() {
  return useContext(Context)!;
}
