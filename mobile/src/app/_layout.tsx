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
      {/* Newer iOS versions make headers see-through, which would cover the status row under them. */}
      <Stack
        screenOptions={{
          headerBackButtonDisplayMode: "minimal",
          headerTransparent: false,
          headerStyle: { backgroundColor: colors.card },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Home" }} />
        <Stack.Screen name="attempts/[id]/index" options={{ title: "" }} />
        <Stack.Screen name="attempts/[id]/result" options={{ title: "Result" }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
