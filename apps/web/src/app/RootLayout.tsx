import { useAppSelector } from "@waifu-picker/store";
import { Link, NavLink, Outlet } from "react-router";

import { UserMenu } from "../features/users/UserMenu";

const dotColor = {
  connected: "bg-green-500",
  connecting: "bg-yellow-400",
  disconnected: "bg-gray-400",
};

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "font-semibold underline" : "";

export function RootLayout() {
  const connection = useAppSelector((state) => state.ui.connection);
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <Link to="/" className="text-lg font-bold no-underline">
          Waifu Picker
        </Link>
        <span
          role="status"
          aria-label={`Live updates: ${connection}`}
          title={`Live updates: ${connection}`}
          className={`inline-block h-2.5 w-2.5 rounded-full ${dotColor[connection]}`}
        />
        <nav className="flex gap-4">
          <NavLink to="/agents" className={navClass}>
            Agents
          </NavLink>
          <NavLink to="/polls" className={navClass}>
            Polls
          </NavLink>
        </nav>
        <div className="ml-auto">
          <UserMenu />
        </div>
      </header>
      <main className="flex-1 py-4">
        <Outlet />
      </main>
      <footer className="py-4 text-sm">
        <a href="/privacy">Privacy policy</a>
      </footer>
    </div>
  );
}
