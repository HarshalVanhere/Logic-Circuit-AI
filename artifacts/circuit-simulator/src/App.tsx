/**
 * App.tsx
 * -------
 * Root application component.
 * Sets up routing with Wouter and renders the Simulator page.
 */

import { Switch, Route, Router as WouterRouter } from "wouter";
import Simulator from "@/pages/Simulator";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Simulator} />
      <Route component={Simulator} />
    </Switch>
  );
}

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Router />
    </WouterRouter>
  );
}

export default App;
