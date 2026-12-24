import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { memo, useCallback, useState } from "react";
import { FlatList, Pressable, TextInput, View } from "react-native";
import { AnswerOptions } from "@/components/answer-options";
import { Explanation } from "@/components/explanation";
import { Card, Choices, Txt, useListInsets } from "@/components/ui";
import { DOMAINS, PROGRESS, domainName, toProgress, type Progress } from "@/lib/domains";
import { countQuestions, listQuestions, type BankQuestion } from "@/lib/queries";
import { useColors } from "@/lib/theme";

const STATUS = {
  wrong: { text: "✗ Last answer wrong", color: "bad" },
  right: { text: "✓ Last answer right", color: "good" },
  new: { text: "Not attempted", color: "muted" },
} as const;

const QuestionCard = memo(function QuestionCard({
  question: q,
  open,
  onToggle,
}: {
  question: BankQuestion;
  open: boolean;
  onToggle: (id: number) => void;
}) {
  return (
    <Card>
      <View>
        <Txt kind="small" color="muted">
          No. {q.number}, {domainName(q.domain)}
        </Txt>
        <Txt kind="small" color={STATUS[q.progress].color}>
          {STATUS[q.progress].text}
        </Txt>
      </View>
      <Txt kind="strong">{q.text}</Txt>
      {open ? (
        <AnswerOptions options={q.options} correct={q.correct} />
      ) : (
        <View style={{ gap: 6 }}>
          {q.options.map((o) => (
            <View key={o.letter} style={{ flexDirection: "row", gap: 12 }}>
              <Txt kind="strong">{o.letter}</Txt>
              <Txt style={{ flex: 1 }}>{o.text}</Txt>
            </View>
          ))}
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => onToggle(q.id)}
        style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}
      >
        <Txt kind="strong" color="accent">
          {open ? "Hide answer" : "Show answer"}
        </Txt>
      </Pressable>
      {open && (
        <>
          <Explanation notes={q.notes} explanation={q.explanation} />
          <Txt kind="small" color="muted">
            Source: {q.sources}
          </Txt>
        </>
      )}
    </Card>
  );
});

export default function Questions() {
  const colors = useColors();
  const insets = useListInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ progress?: string }>();
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState<number | null>(null);
  const progress = toProgress(params.progress);
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const [result, setResult] = useState<{ total: number; items: BankQuestion[] }>({ total: 0, items: [] });

  // Runs when a filter changes and when the tab is opened again after answering questions.
  useFocusEffect(
    useCallback(() => {
      const filters = { search, domain, progress };
      setResult({ total: countQuestions(filters), items: listQuestions(filters) });
    }, [search, domain, progress]),
  );

  const loadMore = () => {
    if (result.items.length === 0 || result.items.length >= result.total) return;
    const more = listQuestions({ search, domain, progress }, result.items[result.items.length - 1].number);
    setResult({ total: result.total, items: [...result.items, ...more] });
  };

  const toggle = useCallback((id: number) => {
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.page }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[insets, { gap: 12 }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={result.items}
      extraData={open}
      keyExtractor={(q) => String(q.id)}
      renderItem={({ item }) => <QuestionCard question={item} open={open.has(item.id)} onToggle={toggle} />}
      onEndReached={loadMore}
      onEndReachedThreshold={1}
      ListHeaderComponent={
        <View style={{ gap: 16, marginBottom: 4 }}>
          <Txt kind="title">Questions</Txt>
          <TextInput
            accessibilityLabel="Search questions and options"
            placeholder="Search questions and options"
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
            returnKeyType="search"
            style={{
              minHeight: 48,
              paddingHorizontal: 12,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.card,
              color: colors.ink,
              fontSize: 16,
            }}
          />
          <Choices
            label="Domain"
            value={domain}
            onChange={setDomain}
            items={[{ value: null, text: "All" }, ...DOMAINS.map((d) => ({ value: d.id, text: d.name }))]}
          />
          <Choices<Progress | null>
            label="Your answer"
            value={progress}
            onChange={(next) => router.setParams({ progress: next ?? undefined })}
            items={[{ value: null, text: "Any" }, ...PROGRESS.map((p) => ({ value: p.id, text: p.name }))]}
          />
          <Txt color="muted" accessibilityLiveRegion="polite">
            {result.total === 0
              ? "No questions match. Try a shorter search or change the filters."
              : `${result.total} ${result.total === 1 ? "question" : "questions"}`}
          </Txt>
        </View>
      }
    />
  );
}
