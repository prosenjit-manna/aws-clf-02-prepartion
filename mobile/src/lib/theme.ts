import { useColorScheme } from "react-native";

const light = {
  page: "#f4f6f8",
  card: "#ffffff",
  ink: "#17202b",
  muted: "#586473",
  line: "#d8dee5",
  accent: "#1d5fb4",
  accentInk: "#ffffff",
  accentSoft: "#e6effa",
  good: "#0b7a2a",
  goodSoft: "#e4f4e8",
  bad: "#b92c2d",
  badSoft: "#fbe9e9",
  flag: "#8a5a00",
  flagSoft: "#fcf0d6",
  series: "#257de0",
};

export type Colors = typeof light;

const dark: Colors = {
  page: "#11161c",
  card: "#1a2129",
  ink: "#e8ecf1",
  muted: "#a0abb8",
  line: "#333d49",
  accent: "#7db3f5",
  accentInk: "#0d1722",
  accentSoft: "#1f3149",
  good: "#5fd07b",
  goodSoft: "#17321f",
  bad: "#f58a8a",
  badSoft: "#3b2023",
  flag: "#f0bd59",
  flagSoft: "#3a2e15",
  series: "#338ced",
};

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}
