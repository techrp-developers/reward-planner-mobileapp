import { AppState, type AppStateStatus } from "react-native";
import { QueryClient, focusManager } from "@tanstack/react-query";

const FIVE_MINUTES = 5 * 60 * 1000;
const THIRTY_MINUTES = 30 * 60 * 1000;

// React Native has no window focus: the app being active is "focused". No query
// opts into refetchOnWindowFocus, so this only feeds screens that subscribe to
// focusManager (the Service module's auto refresh) from one AppState listener.
focusManager.setEventListener(handleFocus => {
  const subscription = AppState.addEventListener("change", (status: AppStateStatus) => {
    handleFocus(status === "active");
  });
  return () => subscription.remove();
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: FIVE_MINUTES,
      gcTime: THIRTY_MINUTES,
      retry: 1,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});
