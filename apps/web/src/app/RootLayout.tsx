import { Link, NavLink, Outlet } from "react-router";

import { ThemeToggle } from "../features/theme/ThemeToggle";
import { UserMenu } from "../features/users/UserMenu";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 font-medium transition hover:no-underline ${
    isActive ? "bg-raised text-fg" : "text-muted hover:text-fg"
  }`;

export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-line bg-page/85 sticky top-0 z-20 border-b backdrop-blur">
        <div className="mx-auto flex max-w-[120rem] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-10">
          <Link
            to="/"
            className="text-fg text-xl font-black tracking-tight italic hover:no-underline"
          >
            Waifu <span className="text-primary">Picker</span>
          </Link>
          <nav className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
            <NavLink to="/agents" className={navClass}>
              Agents
            </NavLink>
            <NavLink to="/polls" className={navClass}>
              Polls
            </NavLink>
            <NavLink to="/teams" className={navClass}>
              Teams
            </NavLink>
            <NavLink to="/about" className={navClass}>
              About
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[120rem] flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <Outlet />
      </main>
      <footer className="border-line text-muted border-t">
        <div className="mx-auto flex max-w-[120rem] flex-wrap justify-between gap-2 px-4 py-6 text-sm sm:px-6 lg:px-10">
          <span>
            Agent data and art from{" "}
            <a href="https://enka.network" rel="noreferrer">
              Enka.Network
            </a>
          </span>
          <a href="/privacy">Privacy policy</a>
        </div>
      </footer>
    </div>
  );
}
