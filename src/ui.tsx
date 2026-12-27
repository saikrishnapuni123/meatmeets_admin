import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';

/** The customer app's palette. */
export const colors = {
  brand: '#C8201E',
  background: '#FAF8F6',
  surface: '#FFFFFF',
  text: '#1C1410',
  muted: '#6B5E54',
  border: '#E4DDD6',
  error: '#C62828',
  errorLight: '#FFCDD2',
  success: '#2E7D32',
};

export function Button({
  title,
  onPress,
  busy,
  outline,
}: {
  title: string;
  onPress: () => void;
  busy?: boolean;
  outline?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      style={[styles.button, outline && styles.outline, busy && { opacity: 0.5 }]}
      onPress={onPress}
      disabled={busy}
    >
      {busy ? (
        <ActivityIndicator color={outline ? colors.brand : colors.surface} />
      ) : (
        <Text style={[styles.buttonText, outline && { color: colors.brand }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={[{ gap: 4 }, style]}>
      <Text style={styles.muted}>{label}</Text>
      <TextInput accessibilityLabel={label} style={styles.input} {...props} />
    </View>
  );
}

export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={[styles.text, { flex: 1 }]}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.brand }}
        thumbColor={colors.surface}
      />
    </View>
  );
}

export const ErrorText = ({ children }: { children: string }) =>
  children ? <Text style={styles.error}>{children}</Text> : null;

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 18, fontWeight: '600', color: colors.text },
  text: { fontSize: 16, color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  empty: { textAlign: 'center', padding: 32, fontSize: 16, color: colors.muted },
  error: { padding: 12, borderRadius: 8, color: colors.error, backgroundColor: colors.errorLight },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  button: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.brand,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  outline: { backgroundColor: colors.surface },
  buttonText: { color: colors.surface, fontSize: 16, fontWeight: '600' },
});
