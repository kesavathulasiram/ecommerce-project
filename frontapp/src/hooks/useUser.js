import { useSyncExternalStore } from "react";
import { getUser, subscribe } from "../services/session";

/** The logged-in user's profile ({ id, name, email, role }) or null. Re-renders on login / logout. */
const useUser = () => useSyncExternalStore(subscribe, getUser, () => null);

export default useUser;
