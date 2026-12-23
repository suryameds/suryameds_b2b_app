import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, font, radius, space } from '@/theme';

type Tone = 'success' | 'danger' | 'info';
type Item = { id: number; text: string; tone: Tone };

let listeners: ((items: Item[]) => void)[] = [];
let items: Item[] = [];
let next = 1;

const emit = () => listeners.forEach((l) => l(items));

/** Shows a short message at the top of the screen, like the website's toasts. */
export function toast(text: string, tone: Tone = 'success') {
  const id = next++;
  items = [...items.slice(-2), { id, text, tone }];
  emit();
  setTimeout(() => {
    items = items.filter((i) => i.id !== id);
    emit();
  }, tone === 'danger' ? 5000 : 3000);
}

export function ToastHost() {
  const [list, setList] = useState<Item[]>([]);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    listeners.push(setList);
    return () => {
      listeners = listeners.filter((l) => l !== setList);
    };
  }, []);
  if (!list.length) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + space.sm, left: 0, right: 0, alignItems: 'center', gap: space.sm, zIndex: 1000 }}>
      {list.map((t) => (
        <View
          key={t.id}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          style={{
            maxWidth: 440,
            marginHorizontal: space.lg,
            paddingVertical: space.md,
            paddingHorizontal: space.lg,
            borderRadius: radius.lg,
            backgroundColor: t.tone === 'danger' ? colors.danger : t.tone === 'info' ? colors.text : colors.primary,
            boxShadow: '0 6px 18px rgba(20, 27, 36, 0.18)',
          }}>
          <Text style={{ color: colors.primaryText, fontSize: font.sm, fontWeight: '600' }}>{t.text}</Text>
        </View>
      ))}
    </View>
  );
}
