import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthGate } from "./components/AuthGate";
import ErrorBoundary from "./components/ErrorBoundary";
import { ModalA11y } from "./components/ModalA11y";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import { PrivacyPage, TermsPage } from "./pages/Legal";

export default function App() {
  // Public pages (no sign-in) required for Google sign-in branding
  const legal = window.location.pathname.replace(/\/+$/, "");
  if (legal === "/privacy") return <PrivacyPage />;
  if (legal === "/terms") return <TermsPage />;
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          <ModalA11y />
          <AuthGate>{auth => <Home auth={auth} />}</AuthGate>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
