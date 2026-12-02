import { Toast, toast } from "@heroui/react";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { ManagementError } from "./features/model-services/client";
import "./styles.css";

const report = (error: Error) => {
  if (
    error instanceof ManagementError &&
    error.status === 401 &&
    window.location.pathname !== "/login"
  ) {
    window.location.replace("/login");
    return;
  }
  toast.danger(error.message);
};
const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: report }),
  mutationCache: new MutationCache({ onError: report }),
});

const root = document.getElementById("root");
if (!root) throw new Error("Missing root element");
createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Toast.Provider placement="top" />
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
