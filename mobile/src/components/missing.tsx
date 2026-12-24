import { useRouter } from "expo-router";
import { View } from "react-native";
import { Button, Txt } from "./ui";

export function Missing() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, padding: 16, gap: 16 }}>
      <Txt>This page or attempt does not exist.</Txt>
      <Button label="Go to the start page" onPress={() => router.dismissTo("/")} />
    </View>
  );
}
