import React, { useState } from "react";
import { Text } from "react-native";
import { usePreventRemove } from "@react-navigation/native";
import { Sheet } from "./Primitives";
import { EntryLink, entryStyles as s } from "./EntryUI";
export function useVPDirty(n: any, dirty: boolean) {
  const [pending, setPending] = useState<any>(null);
  usePreventRemove(dirty, ({ data }) => setPending(data.action));
  return (
    <Sheet
      title="Leave your VP draft?"
      visible={!!pending}
      onClose={() => setPending(null)}
    >
      <Text style={s.text}>Unsaved edits will be discarded.</Text>
      <EntryLink label="Keep editing" onPress={() => setPending(null)} />
      <EntryLink
        label="Discard changes"
        onPress={() => {
          const a = pending;
          setPending(null);
          n.dispatch(a);
        }}
      />
    </Sheet>
  );
}
