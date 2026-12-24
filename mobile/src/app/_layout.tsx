import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";
import { useColors } from "@/lib/theme";

export default function RootLayout() {
  const colors = useColors();
  const base = useColorScheme() === "dark" ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: colors.accent,
          background: colors.page,
          card: colors.card,
          text: colors.ink,
          border: colors.line,
        },
      }}
    >
      <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Home" }} />
        <Stack.Screen name="attempts/[id]/index" options={{ title: "" }} />
        <Stack.Screen name="attempts/[id]/result" options={{ title: "Result" }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
