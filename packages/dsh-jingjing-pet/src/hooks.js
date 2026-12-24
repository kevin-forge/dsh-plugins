/* Small React hooks shared by the pet and the settings surfaces. */

function useStoreState(store) {
  const [state, setState] = React.useState(() => store.getState());
  React.useEffect(() => store.subscribe(() => setState(store.getState())), [store]);
  return state;
}

function useLocaleState(localeApi) {
  const [snapshot, setSnapshot] = React.useState(() => localeApi.getLocale());
  React.useEffect(() => localeApi.subscribe(() => setSnapshot(localeApi.getLocale())), [localeApi]);
  return snapshot;
}

function useMountedRef() {
  const ref = React.useRef(true);
  React.useEffect(() => {
    ref.current = true;
    return () => {
      ref.current = false;
    };
  }, []);
  return ref;
}
