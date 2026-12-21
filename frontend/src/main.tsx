import "./styles/index.css";
import { createRoot } from "react-dom/client";
import { lazy } from "react";
import { SessionLoader } from "./auth/SessionLoader";
import { LoadBoundary } from "./shared/LoadBoundary";
import { Account } from "./auth/Account";
import { Workspace } from "./workspace/Workspace";

import "@fontsource-variable/inter";
import "./styles/appearance.css";

const App = lazy(() => import("./app/App"));

createRoot(document.getElementById("root")!).render(
  <Account>
    {(user) => (
      <Workspace key={user.id} user={user}>
        {(org, switcher) => (
          <LoadBoundary fallback={<SessionLoader label="Loading workspaces" />}>
            <App
              key={org.id}
              org={org}
              switcher={switcher}
              user={{ ...user, role: org.role }}
            />
          </LoadBoundary>
        )}
      </Workspace>
    )}
  </Account>,
);
