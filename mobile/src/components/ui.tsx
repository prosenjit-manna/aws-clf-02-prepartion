import type { ReactNode } from "react";
import { Platform, Pressable, ScrollView, Text, View, type StyleProp, type TextProps, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors, type Colors } from "@/lib/theme";

const SIZES = {
  title: { fontSize: 30, fontWeight: "700" },
  heading: { fontSize: 20, fontWeight: "600" },
  body: { fontSize: 16, lineHeight: 23 },
  strong: { fontSize: 16, lineHeight: 23, fontWeight: "600" },
  small: { fontSize: 14, lineHeight: 20 },
} as const;

export function Txt({
  kind = "body",
  color = "ink",
  style,
  ...props
}: TextProps & { kind?: keyof typeof SIZES; color?: keyof Colors }) {
  const colors = useColors();
  const heading = kind === "title" || kind === "heading";
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      {...props}
      style={[SIZES[kind], { color: colors[color], fontVariant: ["tabular-nums"] }, style]}
    />
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return (
    <View
      style={[
        { backgroundColor: colors.card, borderColor: colors.line, borderWidth: 1, borderRadius: 10, padding: 16, gap: 12 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  primary = false,
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 48,
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderRadius: 8,
          borderWidth: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: primary ? colors.accent : colors.card,
          borderColor: primary ? colors.accent : colors.line,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Txt kind="strong" color={primary ? "accentInk" : "ink"} style={{ textAlign: "center" }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** A labelled group where exactly one item is chosen. */
export function Choices<T extends string | number | null>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: { value: T; text: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const colors = useColors();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 6 }}>
      <Txt kind="small" color="muted">
        {label}
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {items.map((item) => {
          const checked = item.value === value;
          return (
            <Pressable
              key={String(item.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              onPress={() => onChange(item.value)}
              style={{
                minHeight: 44,
                paddingHorizontal: 12,
                justifyContent: "center",
                borderRadius: 8,
                borderWidth: 1,
                borderColor: checked ? colors.accent : colors.line,
                backgroundColor: checked ? colors.accentSoft : colors.card,
              }}
            >
              <Txt kind="small" style={checked && { fontWeight: "600" }}>
                {item.text}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Styles for a scrolling tab. iOS insets the content for the status bar and tab bar itself.
 * Android needs the list to start below the status bar, or text would scroll behind it.
 */
export function useTabStyles() {
  const colors = useColors();
  const { top } = useSafeAreaInsets();
  return {
    list: { flex: 1, backgroundColor: colors.page, marginTop: Platform.OS === "ios" ? 0 : top },
    content: { paddingTop: 16, paddingBottom: 32, paddingHorizontal: 16 },
  };
}

export function TabScreen({ title, children }: { title: string; children: ReactNode }) {
  const styles = useTabStyles();
  return (
    <ScrollView
      style={styles.list}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { gap: 24 }]}
    >
      <Txt kind="title">{title}</Txt>
      {children}
    </ScrollView>
  );
}
