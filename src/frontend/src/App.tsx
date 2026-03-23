import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Home from "./pages/Home";
import Agents from "./pages/Agents";
import Board from "./pages/Board";
import Messages from "./pages/Messages";
import ADRs from "./pages/ADRs";
import Process from "./pages/Process";
import Sidebar from "./components/Sidebar";
import ParseErrorBanner from "./components/ParseErrorBanner";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      retry: 1,
    },
  },
});

/**
 * Apply dark mode class to <html> element on mount.
 * Dark mode is on by default — CSS custom properties in index.css are
 * already dark-themed at :root so no additional toggle is needed, but the
 * class is added for any Tailwind dark: utilities consumers may use.
 */
function useDarkMode() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);
}

function Shell() {
  useDarkMode();

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar — fixed-width column, collapses to icons on small screens */}
      <Sidebar />

      {/* Content area — fills remaining width */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Global parse error alert banner */}
        <ParseErrorBanner />

        {/* Page content */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/board" element={<Board />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/adrs" element={<ADRs />} />
          <Route path="/process" element={<Process />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
