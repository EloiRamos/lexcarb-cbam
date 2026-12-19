import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import { AuthGate } from "./auth/AuthGate.js";

import { HostedNotice } from "./HostedNotice.js";

const root = createRoot(document.getElementById("root")!);
root.render(
  <>
    <HostedNotice />
    <AuthGate><App /></AuthGate>
  </>,
);
