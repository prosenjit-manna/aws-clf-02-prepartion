import { Linking, View } from "react-native";
import { useColors } from "@/lib/theme";
import { Txt } from "./ui";

/** Shows bold text, <url> links and bare links. Everything else stays plain text. */
function Line({ text }: { text: string }) {
  const parts = text.replace(/<br\s*\/?>/g, " ").split(/(\*\*[^*]+\*\*|<https?:[^>\s]+>|https?:[^\s<>]+)/);
  return (
    <Txt>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.length > 4) {
          return (
            <Txt key={i} kind="strong">
              {part.slice(2, -2)}
            </Txt>
          );
        }
        if (/^<?https?:/.test(part)) {
          const url = part.replace(/^<|>$/g, "");
          return (
            <Txt
              key={i}
              color="accent"
              accessibilityRole="link"
              style={{ textDecorationLine: "underline" }}
              onPress={() => void Linking.openURL(url).catch(() => {})}
            >
              {url}
            </Txt>
          );
        }
        return part;
      })}
    </Txt>
  );
}

export function Explanation({ notes, explanation }: { notes: string[]; explanation: string }) {
  const colors = useColors();
  if (notes.length === 0 && !explanation) return null;
  return (
    <View style={{ gap: 8 }}>
      {notes.map((note) => (
        <View key={note} style={{ backgroundColor: colors.flagSoft, borderRadius: 8, padding: 12 }}>
          <Line text={note} />
        </View>
      ))}
      {explanation
        .split("\n")
        .filter((line) => line.trim())
        .map((line, i) => {
          const bullet = line.match(/^(\s*)[-*] (.*)$/);
          if (!bullet) return <Line key={i} text={line} />;
          return (
            <View key={i} style={{ flexDirection: "row", gap: 8, marginLeft: bullet[1] ? 16 : 0 }}>
              <Txt>•</Txt>
              <View style={{ flex: 1 }}>
                <Line text={bullet[2]} />
              </View>
            </View>
          );
        })}
    </View>
  );
}
