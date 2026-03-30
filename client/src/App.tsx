import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import Budget from "./pages/Budget";
import Vendors from "./pages/Vendors";
import Logistics from "./pages/Logistics";
import Communication from "./pages/Communication";
import Themes from "./pages/Themes";
import Guests from "./pages/Guests";
import PartyFlow from "./pages/PartyFlow";
import Gifts from "./pages/Gifts";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/events" component={Events} />
      <Route path="/events/:id" component={EventDetail} />
      <Route path="/events/:id/budget" component={Budget} />
      <Route path="/events/:id/vendors" component={Vendors} />
      <Route path="/events/:id/logistics" component={Logistics} />
      <Route path="/events/:id/communication" component={Communication} />
      <Route path="/events/:id/themes" component={Themes} />
      <Route path="/events/:id/guests" component={Guests} />
      <Route path="/events/:id/flow" component={PartyFlow} />
      <Route path="/events/:id/gifts" component={Gifts} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
