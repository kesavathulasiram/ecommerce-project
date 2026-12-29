import { useCallback, useEffect, useState } from "react";
import API from "../services/api";

/**
 * Loads data with GET and keeps it in state.
 *
 *   const { data, loading, error, reload } = useApi("/cart/my", { initial: [] });
 *
 *  - data    the latest response body (or `initial` until the first response, and again when `path` changes)
 *  - loading true until the request for the current path / params has finished
 *  - error   the axios error of the last request, or null
 *  - reload  call it after a change (add, delete, update) to fetch fresh data
 *
 * Options: params (query parameters), initial (value before data arrives), enabled (set false to wait),
 * refreshKey (any value; when it changes the data is fetched again, for example the logged-in user's id).
 */
const useApi = (path, { params, initial = null, enabled = true, refreshKey = "" } = {}) => {
  const [initialValue] = useState(initial);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ scope: null, key: null, data: initial, error: null });

  const paramsKey = JSON.stringify(params ?? null);
  const scope = `${path}|${paramsKey}|${refreshKey}`;
  const requestKey = `${scope}|${version}`;

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;

    API.get(path, { params: JSON.parse(paramsKey) ?? undefined })
      .then((response) => {
        if (!cancelled) {
          setState({ scope, key: requestKey, data: response.data, error: null });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setState((previous) => ({
            scope,
            key: requestKey,
            data: previous.scope === scope ? previous.data : initialValue,
            error,
          }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [path, paramsKey, scope, requestKey, enabled, initialValue]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  return {
    data: state.scope === scope ? state.data : initialValue,
    loading: enabled && state.key !== requestKey,
    error: state.scope === scope ? state.error : null,
    reload,
  };
};

export default useApi;
