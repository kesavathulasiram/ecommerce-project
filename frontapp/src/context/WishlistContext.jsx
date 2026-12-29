import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import API, { getErrorMessage } from "../services/api";
import useUser from "../hooks/useUser";
import { notify } from "../utils/notify";

const WishlistContext = createContext({
  ids: new Set(),
  enabled: false,
  has: () => false,
  toggle: async () => {},
});

/**
 * Keeps the ids of the logged-in customer's wishlist so every product card can show a filled or empty
 * heart without its own request. Admins and visitors have no wishlist.
 */
export const WishlistProvider = ({ children }) => {
  const user = useUser();
  const userId = user?.id ?? null;
  const enabled = Boolean(userId) && user?.role !== "ADMIN";

  const [loaded, setLoaded] = useState({ userId: null, ids: [] });

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;

    API.get("/wishlist/ids")
      .then((response) => {
        if (!cancelled) setLoaded({ userId, ids: response.data });
      })
      .catch(() => {
        // The hearts simply stay empty if the wishlist cannot be loaded.
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, userId]);

  // Ids that belong to a previous account are ignored, so nothing leaks between logins.
  const ids = useMemo(
    () => new Set(enabled && loaded.userId === userId ? loaded.ids : []),
    [enabled, loaded, userId]
  );

  const toggle = useCallback(
    async (productId) => {
      if (!enabled) {
        notify("Please login to use your wishlist");
        return;
      }

      const wasSaved = ids.has(productId);

      try {
        if (wasSaved) {
          await API.delete(`/wishlist/${productId}`);
        } else {
          await API.post(`/wishlist/${productId}`);
        }

        setLoaded((current) => {
          const base = current.userId === userId ? current.ids : [];
          const next = wasSaved ? base.filter((id) => id !== productId) : [...base, productId];
          return { userId, ids: next };
        });
      } catch (error) {
        notify(getErrorMessage(error, "Could not update your wishlist"), "error");
      }
    },
    [enabled, ids, userId]
  );

  const value = useMemo(
    () => ({ ids, enabled, has: (productId) => ids.has(productId), toggle }),
    [ids, enabled, toggle]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => useContext(WishlistContext);
