import React, { useEffect, useRef, createContext, useContext } from "react";
import {
  Animated,
  Pressable,
  Text,
  View,
  StyleSheet,
  Modal,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { colors as c, fonts as f, radius } from "../theme/tokens";
import { Icon, IconName } from "./Artwork";
let lastActionLabel = "";
export const MotionContext = createContext(false);
export function Action({
  label,
  onPress,
  children,
  style,
  disabled = false,
  selected,
  stretch = false,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
  style?: any;
  disabled?: boolean;
  selected?: boolean;
  stretch?: boolean;
}) {
  const reduced = useContext(MotionContext);
  const scale = useRef(new Animated.Value(1)).current;
  const animate = (toValue: number) => {
    if (reduced) return;
    return Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 30,
      bounciness: 3,
    }).start();
  };
  return (
    <Animated.View
      style={{
        transform: [{ scale }],
        flexShrink: 1,
        ...(stretch ? { flex: 1 } : {}),
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        aria-pressed={selected}
        disabled={disabled}
        onPress={(event) => {
          if (Platform.OS === "web") lastActionLabel = label;
          onPress();
        }}
        onPressIn={() => animate(0.97)}
        onPressOut={() => animate(1)}
        style={({ pressed, hovered }: any) => [
          { minHeight: 44 },
          style,
          stretch && { flex: 1 },
          { opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
          hovered && !disabled && { backgroundColor: c.mint },
        ]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
export function CircleButton({
  icon,
  label,
  onPress,
  disabled = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Action
      label={label}
      onPress={onPress}
      disabled={disabled}
      style={s.circle}
    >
      <Icon name={icon} size={21} />
    </Action>
  );
}
export function PrimaryAction({
  label,
  onPress,
  disabled = false,
  tone = "student",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "student" | "admin";
}) {
  return (
    <Action
      label={label}
      onPress={onPress}
      disabled={disabled}
      style={[s.button, tone === "admin" && { backgroundColor: c.purple }]}
    >
      <Text style={[s.buttonText, tone === "admin" && { color: c.white }]}>
        {label}
      </Text>
      <Icon name="arrow" size={21} color={tone === "admin" ? c.white : c.ink} />
    </Action>
  );
}
export function Heading({
  children,
  aside,
}: {
  children: React.ReactNode;
  aside?: string;
}) {
  return (
    <View style={s.headingRow}>
      <Text accessibilityRole="header" style={s.heading}>
        {children}
      </Text>
      {aside && <Text style={s.aside}>{aside}</Text>}
    </View>
  );
}
export function Sheet({
  title,
  visible,
  onClose,
  children,
}: {
  title: string;
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const reduced = useContext(MotionContext);
  const ref = useRef<View>(null);
  const restoreTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (visible && restoreTimer.current) {
      clearTimeout(restoreTimer.current);
      restoreTimer.current = null;
    }
    if (!visible || Platform.OS !== "web") return;
    const before =
      Array.from(
        document.querySelectorAll<HTMLElement>('[role="button"]'),
      ).find((node) => node.getAttribute("aria-label") === lastActionLabel) ||
      (document.activeElement as HTMLElement | null);
    const timer = setTimeout(() => {
      const node = ref.current as unknown as HTMLElement;
      if (node && !node.contains(document.activeElement))
        node
          .querySelector<HTMLElement>('button,[role="button"],input')
          ?.focus();
    }, 100);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "Tab") {
        const node = ref.current as unknown as HTMLElement;
        const items = Array.from(
          node.querySelectorAll<HTMLElement>(
            'button,[role="button"],input,textarea',
          ),
        ).filter(
          (el) =>
            !el.hasAttribute("disabled") &&
            el.getAttribute("aria-disabled") !== "true",
        );
        const first = items[0],
          last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key, true);
    window.addEventListener("popstate", onClose);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("popstate", onClose);
      restoreTimer.current = setTimeout(
        () => {
          if (before?.isConnected) before.focus();
          restoreTimer.current = null;
        },
        reduced ? 0 : 350,
      );
    };
  }, [visible, onClose]);
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? "none" : "fade"}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={s.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          ref={ref}
          accessibilityViewIsModal
          accessibilityLabel={title}
          role={Platform.OS === "web" ? "dialog" : undefined}
          style={s.sheet}
        >
          <View style={s.sheetHeader}>
            <Text accessibilityRole="header" style={s.sheetTitle}>
              {title}
            </Text>
            <CircleButton label="Close panel" icon="close" onPress={onClose} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.sheetContent}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const s = StyleSheet.create({
  circle: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1.4,
    borderColor: c.ink,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.paper,
  },
  button: {
    backgroundColor: c.yellow,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.control,
    minHeight: 52,
    paddingHorizontal: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  buttonText: { fontFamily: f.bold, fontSize: 15, color: c.ink, flexShrink: 1 },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 12,
  },
  heading: {
    fontFamily: f.display,
    fontSize: 21,
    flexShrink: 1,
    color: c.ink,
    letterSpacing: 0.4,
  },
  aside: { fontFamily: f.body, fontSize: 11, color: c.muted },
  backdrop: {
    flex: 1,
    backgroundColor: c.backdrop,
    justifyContent: "flex-end",
    alignItems: "center",
    paddingTop: 48,
  },
  sheet: {
    backgroundColor: c.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1.5,
    borderColor: c.ink,
    width: "100%",
    maxWidth: 460,
    maxHeight: "90%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 22,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  sheetTitle: {
    fontFamily: f.display,
    fontSize: 28,
    color: c.ink,
    flexShrink: 1,
  },
  sheetContent: { padding: 22, paddingBottom: 40, gap: 18 },
});
