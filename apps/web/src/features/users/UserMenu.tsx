import {
  useAppSelector,
  useGetMeQuery,
  useLogoutMutation,
} from "@waifu-picker/store";
import { Link, useLocation } from "react-router";

export function UserMenu() {
  useGetMeQuery();
  const { user, loginEnabled, loaded } = useAppSelector(
    (state) => state.session,
  );
  const [logout] = useLogoutMutation();
  const { pathname, search } = useLocation();

  if (!loaded) return null;
  if (user) {
    return (
      <div className="flex items-center gap-2">
        {user.avatarUrl && (
          <img
            src={user.avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-full"
          />
        )}
        <span>{user.name}</span>
        <Link to={`/users/${user.id}`}>My profile</Link>
        <button
          type="button"
          onClick={() => logout()}
          className="cursor-pointer underline"
        >
          Sign out
        </button>
      </div>
    );
  }
  if (!loginEnabled) {
    return (
      <span className="text-sm text-gray-500">
        Login is not configured on this server
      </span>
    );
  }
  const returnTo = encodeURIComponent(pathname + search);
  return (
    <a href={`/api/auth/google?returnTo=${returnTo}`}>Sign in with Google</a>
  );
}
