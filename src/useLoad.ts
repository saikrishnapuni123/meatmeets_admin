import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { errorText } from './api';

/** Loads data each time the screen or the app comes to the front, and every `everyMs` if given. */
export function useLoad<T>(load: () => Promise<T>, everyMs?: number) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const call = ++latest.current;
    try {
      const result = await load();
      // A slow, older answer must not replace a newer one.
      if (call !== latest.current) return;
      setData(result);
      setError('');
    } catch (e) {
      if (call === latest.current) setError(errorText(e));
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      reload();
      const timer = everyMs ? setInterval(reload, everyMs) : undefined;
      const appState = AppState.addEventListener('change', (s) => s === 'active' && reload());
      return () => {
        clearInterval(timer);
        appState.remove();
      };
    }, [reload, everyMs]),
  );
  return { data, error, reload };
}
