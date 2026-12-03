import {
  useAppSelector,
  useGetMeQuery,
  useLogoutMutation,
} from "@waifu-picker/store";
import { Link, useLocation } from "react-router";

import { Avatar } from "./Avatar";

export function UserMenu() {
  useGetMeQuery();
  const { user, loginEnabled, loaded } = useAppSelector(
    (state) => state.session,
  );
  const [logout] = useLogoutMutation();
  const { pathname, search } = useLocation();

  if (!loaded) {
    return (
      <span className="bg-raised block h-9 w-32 animate-pulse rounded-lg" />
    );
  }
  if (user) {
    return (
      <div className="flex items-center gap-3">
        <Link
          to={`/users/${user.id}`}
          title="My profile"
          className="text-fg hover:bg-raised flex items-center gap-2 rounded-lg py-1 pr-2 pl-1 hover:no-underline"
        >
          <Avatar url={user.avatarUrl} name={user.name} className="h-8 w-8" />
          <span className="max-w-32 truncate font-medium">{user.name}</span>
          <span className="sr-only">My profile</span>
        </Link>
        <button
          type="button"
          onClick={() => logout()}
          className="text-muted hover:text-fg cursor-pointer text-sm"
        >
          Sign out
        </button>
      </div>
    );
  }
  if (!loginEnabled) {
    return (
      <span className="text-muted text-sm">
        Login is not configured on this server
      </span>
    );
  }
  const returnTo = encodeURIComponent(pathname + search);
  return (
    <a
      href={`/api/auth/google?returnTo=${returnTo}`}
      className="btn btn-primary py-1.5"
    >
      Sign in with Google
    </a>
  );
}
