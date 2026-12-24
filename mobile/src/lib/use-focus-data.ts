import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

/** Reads from the database now, and again each time the screen comes back into view. */
export function useFocusData<T>(read: () => T): T {
  const [data, setData] = useState(read);
  useFocusEffect(
    useCallback(() => {
      setData(read());
    }, [read]),
  );
  return data;
}
