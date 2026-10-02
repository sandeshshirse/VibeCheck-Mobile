import React, { useState, useEffect, useRef } from "react";
import { View, Text, Image } from "react-native";
import {
  useAdmin,
  BrandConfig,
  brandDefaults,
} from "../../features/admin-onboarding/state/Admin";
import { useVP } from "../../features/vp-control/state/VP";
import { useVPDirty } from "./VPDirty";
import { entryStyles as s } from "./EntryUI";
import { CampusMark, SchoolDoodle } from "./CampusArtwork";
import { colors as c, fonts as f } from "../theme/tokens";
export function currentBrand(
  data: ReturnType<typeof useAdmin>["data"],
): BrandConfig {
  return {
    name: data.name,
    tagline: data.tagline,
    logo: data.logo,
    preset: data.preset,
    icon: data.icon,
    primary: data.primary,
    secondary: data.secondary,
    accent: data.accent,
    mode: data.mode,
    style: data.style,
  };
}
export function useBrandStep(n: any, next: string) {
  const a = useAdmin(),
    v = useVP();
  const initial = useRef(a.data.brandDraft || currentBrand(a.data));
  const [draft, setDraft] = useState<BrandConfig>(initial.current),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const guard = useVPDirty(
    n,
    !saved && JSON.stringify(draft) !== JSON.stringify(initial.current),
  );
  useEffect(() => {
    if (saved) n.navigate(next);
  }, [saved, n, next]);
  async function save() {
    if (!v.can("branding")) return false;
    if (
      [draft.primary, draft.secondary, draft.accent].some(
        (h) => !/^#[a-f\d]{6}$/i.test(h),
      )
    ) {
      setError("Use six-digit hex colours, for example #7152A3.");
      return false;
    }
    const okay = await a.save({ brandDraft: draft });
    if (okay) setSaved(true);
    return okay;
  }
  return { draft, setDraft, error, setError, guard, save };
}
export function BrandMark({
  config,
  size = 72,
}: {
  config: BrandConfig;
  size?: number;
}) {
  return config.logo ? (
    <Image
      source={{ uri: config.logo }}
      accessibilityLabel="Community logo"
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        resizeMode: "contain",
      }}
    />
  ) : (
    <CampusMark
      preset={config.preset}
      icon={config.icon}
      primary={config.primary}
      accent={config.accent}
      size={size}
    />
  );
}
function foreground(hex: string) {
  const l = (h: string) => {
    const rgb = h
      .match(/[a-f\d]{2}/gi)!
      .map((v) => parseInt(v, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const bg = l(hex),
    ink = l(c.ink);
  return (Math.max(bg, ink) + 0.05) / (Math.min(bg, ink) + 0.05) >
    1.05 / (bg + 0.05)
    ? c.ink
    : c.white;
}
export function BrandSurface({
  config,
  admin = false,
  stats,
  compact = false,
}: {
  config: BrandConfig;
  admin?: boolean;
  stats?: [string, number][];
  compact?: boolean;
}) {
  const dark = config.mode === "Dark",
    fg = dark ? c.white : c.ink,
    bg = dark ? c.ink : c.paper;
  const radius =
    config.style === "Minimal" ? 8 : config.style === "Soft" ? 26 : 16;
  return (
    <View
      style={{
        borderWidth: 1.5,
        borderColor: c.ink,
        borderRadius: radius,
        overflow: "hidden",
        marginBottom: 20,
        backgroundColor: bg,
      }}
    >
      <View
        style={{
          backgroundColor: config.primary,
          padding: 16,
          flexDirection: "row",
          gap: 12,
          alignItems: "center",
        }}
      >
        <BrandMark config={config} size={52} />
        <Text
          style={{
            fontFamily: f.bold,
            fontSize: 18,
            color: foreground(config.primary),
            flex: 1,
          }}
        >
          {config.name || "Your campus"}
        </Text>
      </View>
      <View style={{ padding: 18 }}>
        <Text
          style={{
            fontFamily: f.bold,
            fontSize: 21,
            color: fg,
            marginBottom: 7,
          }}
        >
          {admin ? "Hey VP!" : "Hey there!"}
        </Text>
        <Text
          style={{
            fontFamily: f.body,
            fontSize: 14,
            color: fg,
            lineHeight: 22,
          }}
        >
          {config.tagline}
        </Text>
        {!compact && (
          <>
            <SchoolDoodle size={250} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {(stats || []).map(([title, count], i) => (
                <View
                  key={title}
                  style={{
                    backgroundColor: i % 2 ? config.accent : config.secondary,
                    borderColor: c.ink,
                    borderWidth: 1,
                    borderRadius: radius,
                    padding: 14,
                    width: "47%",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: f.body,
                      color: foreground(
                        i % 2 ? config.accent : config.secondary,
                      ),
                    }}
                  >
                    {title}
                  </Text>
                  <Text
                    style={{
                      fontFamily: f.display,
                      color: foreground(
                        i % 2 ? config.accent : config.secondary,
                      ),
                      fontSize: 30,
                    }}
                  >
                    {count}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </View>
  );
}
