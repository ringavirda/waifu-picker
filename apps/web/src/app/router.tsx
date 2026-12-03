import { createBrowserRouter } from "react-router";

import { AgentPage } from "../features/agents/AgentPage";
import { AgentsPage } from "../features/agents/AgentsPage";
import { NewPollPage } from "../features/polls/NewPollPage";
import { PollPage } from "../features/polls/PollPage";
import { PollsPage } from "../features/polls/PollsPage";
import { ProfilePage } from "../features/users/ProfilePage";
import { AboutPage } from "../pages/AboutPage";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { PrivacyPage } from "../pages/PrivacyPage";
import { RootLayout } from "./RootLayout";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      {
        ErrorBoundary: NotFoundPage,
        children: [
          { index: true, Component: HomePage },
          { path: "agents", Component: AgentsPage },
          { path: "agents/:slug", Component: AgentPage },
          { path: "polls", Component: PollsPage },
          { path: "polls/new", Component: NewPollPage },
          { path: "polls/:id", Component: PollPage },
          { path: "users/:id", Component: ProfilePage },
          { path: "about", Component: AboutPage },
          { path: "privacy", Component: PrivacyPage },
          { path: "*", Component: NotFoundPage },
        ],
      },
    ],
  },
]);
