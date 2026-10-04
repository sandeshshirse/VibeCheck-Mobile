import { useEffect, useState } from "react";
import { Platform } from "react-native";

export function useBrowserViewport() {
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const viewport = window.visualViewport;
    const update = () => {
      document.documentElement.style.setProperty(
        "--vibe-viewport-height",
        `${viewport?.height ?? window.innerHeight}px`,
      );
      const active = document.activeElement as HTMLElement | null;
      if (active?.matches("input,textarea"))
        requestAnimationFrame(() =>
          active.scrollIntoView({ block: "nearest" }),
        );
    };
    update();
    viewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    return () => {
      viewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      document.documentElement.style.removeProperty("--vibe-viewport-height");
    };
  }, []);
}

export function useBrowserKeyboard() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    let baseline = window.visualViewport?.height ?? window.innerHeight;
    const update = () => {
      const focused =
        document.activeElement?.matches("input,textarea") === true;
      const height = window.visualViewport?.height ?? window.innerHeight;
      if (!focused) baseline = height;
      setOpen(focused && baseline - height > 120);
    };
    window.visualViewport?.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      window.visualViewport?.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);
  return open;
}
