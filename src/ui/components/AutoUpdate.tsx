import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { usePwa } from '../pwa';

/**
 * Applies a new version of the app by itself (the owner's decision, 2026-12-04: no "Update now"
 * button). The page reloads with the new version; the data in IndexedDB is not touched by an update.
 *
 * It never cuts in on the user:
 * - it is rendered on normal screens and the sign-in page, not inside a study session, so an update
 *   found during a lesson waits until the lesson is left;
 * - when something was typed on the current screen (a new card, a form), it waits for the next screen
 *   or for the app to be hidden, so nothing half-typed is lost.
 */
export function AutoUpdate() {
  const { updateReady, applyUpdate } = usePwa();
  const { key } = useLocation();
  const typed = useRef(false);
  const screen = useRef(key);

  // anything typed into a field on this screen
  useEffect(() => {
    const onInput = () => {
      typed.current = true;
    };
    document.addEventListener('input', onInput, true);
    return () => document.removeEventListener('input', onInput, true);
  }, []);

  useEffect(() => {
    // another screen: what was typed on the last one is saved or gone already
    if (screen.current !== key) {
      screen.current = key;
      typed.current = false;
    }
    if (!updateReady) return;
    if (!typed.current) {
      applyUpdate();
      return;
    }
    const onHide = () => {
      if (document.visibilityState === 'hidden') applyUpdate();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [updateReady, applyUpdate, key]);

  return null;
}
