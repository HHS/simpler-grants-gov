import { useRouteChange } from "src/hooks/useRouteChange";
import { useUser } from "src/services/auth/useUser";

// this is isolated in its own component because next was adamant that anything using
// useSearchParams needs to be wrapped in a suspense boundary
export const RouteChangeWatcher = () => {
  const { user, refreshUser } = useUser();
  // on every route change, ask the server whether a signed-in user's session is still
  // valid. Signing out in another tab ends the shared session without expiring this
  // tab's cached user, so checking the local expiration alone would miss it.
  useRouteChange(async () => {
    if (!user?.isLoggedIn) return;
    await refreshUser();
  });
  return <></>;
};
