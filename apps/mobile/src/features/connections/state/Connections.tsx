import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { students } from "../../discovery/data/students";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import { useStudentSetup } from "../../../services/firebase/studentSetupService";
import {
  cancelConnectionRequest,
  listConnections,
  removeConnection,
  respondConnectionRequest,
  sendConnectionRequest,
  type ConnectionSummary,
} from "../../../services/firebase/connectionsService";
import { blockStudent as blockStudentCallable } from "../../../services/firebase/blockingService";

const KEY = "vibecheck.connections-preview.v2";
const OLD_KEY = "vibecheck.request-preview.v1";
type PreviewState = { version: 2; outgoing: string[]; incoming: string[]; mutual: string[] };
const empty = (): PreviewState => ({ version: 2, outgoing: [], incoming: [], mutual: [] });
const initial = (): PreviewState => ({ ...empty(), incoming: ["zoya", "dev"] });
const validIds = (ids: unknown): string[] => Array.isArray(ids)
  ? Array.from(new Set(ids.filter((id) => students.some((student) => student.id === id))))
  : [];

function parse(raw: string): PreviewState {
  const saved = JSON.parse(raw);
  if (saved.version !== 2 || !Array.isArray(saved.outgoing) || !Array.isArray(saved.incoming) || !Array.isArray(saved.mutual)) throw Error();
  const mutual = validIds(saved.mutual);
  const outgoing = validIds(saved.outgoing).filter((id) => !mutual.includes(id));
  const incoming = validIds(saved.incoming).filter((id) => !mutual.includes(id) && !outgoing.includes(id));
  return { version: 2, outgoing, incoming, mutual };
}

type ContextValue = {
  pending: string[];
  incoming: string[];
  mutual: string[];
  remote: ConnectionSummary[];
  mode: string;
  ready: boolean;
  notice: string;
  error: string;
  unavailable: boolean;
  reload: () => Promise<void>;
  change: (id: string, send: boolean) => Promise<{ status: string; duplicate: boolean; reciprocal?: boolean } | void>;
  respond: (id: string, accept: boolean) => Promise<{ status: string; duplicate: boolean } | void>;
  restoreIncoming: (id: string) => Promise<void>;
  removeFriend: (id: string) => Promise<void>;
  blockStudent: (id: string) => Promise<void>;
};
const Context = createContext<ContextValue | null>(null);

export function ConnectionsProvider({ children }: { children: React.ReactNode }) {
  const auth = useFirebaseSession();
  const setup = useStudentSetup();
  const [preview, setPreview] = useState<PreviewState>(initial);
  const [remote, setRemote] = useState<ConnectionSummary[]>([]);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const generation = useRef(0);
  const scope = `${auth.mode}:${auth.session?.uid ?? ""}:${auth.selectedCollegeId ?? ""}:${auth.phase}:${auth.membership?.role ?? ""}:${setup.destination}`;
  const approvedStudent = auth.phase === "approved" && auth.membership?.status === "approved" && auth.membership.role === "student" && setup.destination === "StudentTabs" && setup.record?.introComplete === true;

  const reload = useCallback(async () => {
    if (auth.mode !== "emulator" || !approvedStudent || !auth.selectedCollegeId) return;
    const requestId = ++generation.current;
    const expectedScope = scope;
    setReady(false);
    setError("");
    try {
      const next = await listConnections(auth.selectedCollegeId);
      if (requestId !== generation.current) return;
      setRemote(next);
    } catch (cause) {
      if (requestId === generation.current) setError(cause instanceof Error ? cause.message : "Connections could not be loaded. Retry.");
    } finally {
      if (requestId === generation.current && expectedScope === scope) setReady(true);
    }
  }, [auth.mode, auth.selectedCollegeId, approvedStudent, scope]);

  useEffect(() => {
    const requestId = ++generation.current;
    setRemote([]);
    setPreview(empty());
    setError("");
    setNotice("");
    setUnavailable(auth.mode === "development");
    setReady(auth.mode !== "emulator" || !approvedStudent || !auth.selectedCollegeId);

    if (auth.mode === "preview") {
      let active = true;
      (async () => {
        try {
          const raw = await AsyncStorage.getItem(KEY);
          let next = initial();
          if (raw) {
            try { next = parse(raw); }
            catch { if (active) setNotice("Saved connection previews could not be read. Fresh fictional requests are shown."); }
          } else {
            const old = await AsyncStorage.getItem(OLD_KEY);
            if (old) {
              try {
                const saved = JSON.parse(old);
                if (!Array.isArray(saved)) throw Error();
                next.outgoing = validIds(saved);
                next.incoming = next.incoming.filter((id) => !next.outgoing.includes(id));
              } catch { if (active) setNotice("Saved preview requests could not be read. Fresh fictional requests are shown."); }
            }
          }
          if (active) setPreview(next);
        } catch {
          if (active) setNotice("Local preview storage is unavailable. Sample connection changes may not save.");
        } finally { if (active) setReady(true); }
      })();
      return () => { active = false; generation.current += 1; };
    }

    if (auth.mode === "emulator" && approvedStudent && auth.selectedCollegeId) {
      void reload();
    } else if (auth.mode === "development") {
      setError("The trusted connections service is not deployed for this environment. Sample requests are unavailable.");
    }
    return () => { generation.current += 1; };
  }, [auth.mode, auth.selectedCollegeId, approvedStudent, reload, scope]);

  const commitPreview = async (id: string, operation: (state: PreviewState) => PreviewState) => {
    if (!ready || !students.some((student) => student.id === id)) throw Error("Preview request unavailable.");
    const next = operation(preview);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    setPreview(next);
  };

  const change = async (id: string, send: boolean): Promise<{ status: string; duplicate: boolean; reciprocal?: boolean } | void> => {
    if (auth.mode === "preview") {
      await commitPreview(id, (state) => {
        if (send && (state.incoming.includes(id) || state.mutual.includes(id))) throw Error();
        return { ...state, outgoing: send ? Array.from(new Set([...state.outgoing, id])) : state.outgoing.filter((x) => x !== id) };
      });
      return;
    }
    if (auth.mode !== "emulator" || !auth.selectedCollegeId || !approvedStudent) throw Error("The trusted connections service is unavailable.");
    const result = send
      ? await sendConnectionRequest(auth.selectedCollegeId, id)
      : await cancelConnectionRequest(auth.selectedCollegeId, id);
    await reload();
    return result;
  };

  const respond = async (id: string, accept: boolean): Promise<{ status: string; duplicate: boolean } | void> => {
    if (auth.mode === "preview") {
      await commitPreview(id, (state) => {
        if (!state.incoming.includes(id)) throw Error();
        return { ...state, incoming: state.incoming.filter((x) => x !== id), outgoing: state.outgoing.filter((x) => x !== id), mutual: accept ? Array.from(new Set([...state.mutual, id])) : state.mutual };
      });
      return;
    }
    if (auth.mode !== "emulator" || !auth.selectedCollegeId || !approvedStudent) throw Error("The trusted connections service is unavailable.");
    const result = await respondConnectionRequest(auth.selectedCollegeId, id, accept ? "accept" : "decline");
    await reload();
    return result;
  };

  const restoreIncoming = async (id: string) => {
    await commitPreview(id, (state) => {
      if (state.mutual.includes(id) || state.outgoing.includes(id)) throw Error();
      return { ...state, incoming: Array.from(new Set([...state.incoming, id])) };
    });
  };

  const removeFriend = async (id: string) => {
    if (auth.mode === "preview") {
      await commitPreview(id, (state) => ({ ...state, mutual: state.mutual.filter((x) => x !== id) }));
      return;
    }
    if (auth.mode !== "emulator" || !auth.selectedCollegeId || !approvedStudent) throw Error("The trusted connections service is unavailable.");
    const result = await removeConnection(auth.selectedCollegeId, id);
    await reload();
  };

  const blockStudent = async (id: string) => {
    if (auth.mode !== "emulator" || !auth.selectedCollegeId || !approvedStudent)
      throw Error("The trusted student safety service is unavailable.");
    await blockStudentCallable(auth.selectedCollegeId, id);
    setRemote((current) => current.filter((relationship) => relationship.otherUid !== id));
    await reload();
  };

  const incoming = auth.mode === "emulator" ? remote.filter((item) => item.direction === "incoming").map((item) => item.otherUid) : auth.mode === "preview" ? preview.incoming : [];
  const pending = auth.mode === "emulator" ? remote.filter((item) => item.direction === "outgoing").map((item) => item.otherUid) : auth.mode === "preview" ? preview.outgoing : [];
  const mutual = auth.mode === "emulator" ? remote.filter((item) => item.direction === "accepted").map((item) => item.otherUid) : auth.mode === "preview" ? preview.mutual : [];

  return <Context.Provider value={{ pending, incoming, mutual, remote, mode: auth.mode, ready, notice, error, unavailable, reload, change, respond, restoreIncoming, removeFriend, blockStudent }}>{children}</Context.Provider>;
}

export function useConnections() {
  const value = useContext(Context);
  if (!value) throw new Error("useConnections must be used inside ConnectionsProvider.");
  return value;
}
