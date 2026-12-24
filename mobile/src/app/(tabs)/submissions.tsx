import { useCallback, useState } from "react";
import { FlatList, View } from "react-native";
import { SubmissionRow } from "@/components/submission-list";
import { Choices, Txt, useListInsets } from "@/components/ui";
import type { Mode } from "@/lib/exam";
import { submissions } from "@/lib/queries";
import { useColors } from "@/lib/theme";
import { useFocusData } from "@/lib/use-focus-data";

export default function Submissions() {
  const colors = useColors();
  const insets = useListInsets();
  const [mode, setMode] = useState<Mode | null>(null);
  const all = useFocusData(useCallback(() => submissions(null), []));
  const items = mode === null ? all : all.filter((a) => a.mode === mode);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.page }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[insets, { gap: 12 }]}
      data={items}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <SubmissionRow item={item} />}
      ListHeaderComponent={
        <View style={{ gap: 16, marginBottom: 4 }}>
          <Txt kind="title">Submissions</Txt>
          <Choices<Mode | null>
            label="Show"
            value={mode}
            onChange={setMode}
            items={[
              { value: null, text: "All" },
              { value: "exam", text: "Exams" },
              { value: "practice", text: "Practice" },
            ]}
          />
        </View>
      }
      ListEmptyComponent={<Txt color="muted">Nothing submitted yet. Start an exam or practice session from Home.</Txt>}
    />
  );
}
