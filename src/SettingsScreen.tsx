import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { api, errorText, ShopSettings, toPaise } from './api';
import { Button, colors, ErrorText, Field, styles, Toggle } from './ui';
import { useLoad } from './useLoad';

const AMOUNTS = {
  deliveryFee: 'Delivery fee (₹)',
  freeDeliveryAbove: 'Free delivery from (₹)',
  minOrderValue: 'Minimum order (₹)',
};
type Amount = keyof typeof AMOUNTS;
const AMOUNT_KEYS = Object.keys(AMOUNTS) as Amount[];

type Draft = Record<Amount, string> & {
  isAcceptingOrders: boolean;
  codEnabled: boolean;
  pincodes: string;
};
const draftOf = (s: ShopSettings): Draft => ({
  isAcceptingOrders: s.isAcceptingOrders,
  codEnabled: s.codEnabled,
  deliveryFee: String(s.deliveryFee / 100),
  freeDeliveryAbove: String(s.freeDeliveryAbove / 100),
  minOrderValue: String(s.minOrderValue / 100),
  pincodes: s.serviceablePincodes.join(', '),
});

function parse(draft: Draft): ShopSettings {
  const amount = (key: Amount) => {
    const paise = toPaise(draft[key]);
    if (paise === null) throw new Error(`${AMOUNTS[key]} needs an amount, or 0`);
    return paise;
  };
  const serviceablePincodes = draft.pincodes.split(/[\s,]+/).filter(Boolean);
  const wrong = serviceablePincodes.find((p) => !/^\d{6}$/.test(p));
  if (wrong) throw new Error(`${wrong} is not a 6-digit pincode`);
  return {
    isAcceptingOrders: draft.isAcceptingOrders,
    codEnabled: draft.codEnabled,
    deliveryFee: amount('deliveryFee'),
    freeDeliveryAbove: amount('freeDeliveryAbove'),
    minOrderValue: amount('minOrderValue'),
    serviceablePincodes,
  };
}

export default function SettingsScreen() {
  const { data, error: loadError, reload } = useLoad(api.settings);
  // Only what staff changed, so a refresh does not wipe what is being typed.
  const [draft, setDraft] = useState<Partial<Draft>>();
  const [saveError, setSaveError] = useState('');
  const [busy, setBusy] = useState(false);
  const shown = data && { ...draftOf(data), ...draft };
  const change = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes });

  const cancel = () => {
    setDraft(undefined);
    setSaveError('');
  };
  const submit = async () => {
    if (!shown) return;
    setBusy(true);
    try {
      await api.updateSettings(parse(shown));
      await reload();
      cancel();
    } catch (e) {
      setSaveError(errorText(e));
    }
    setBusy(false);
  };
  const signOut = () =>
    Alert.alert('Sign out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', onPress: api.signOut },
    ]);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        <ErrorText>{loadError}</ErrorText>
        {shown ? (
          <View style={styles.card}>
            <Toggle
              label="Shop is open"
              value={shown.isAcceptingOrders}
              onChange={(isAcceptingOrders) => change({ isAcceptingOrders })}
            />
            <Toggle
              label="Cash on delivery"
              value={shown.codEnabled}
              onChange={(codEnabled) => change({ codEnabled })}
            />
            {AMOUNT_KEYS.map((key) => (
              <Field
                key={key}
                label={AMOUNTS[key]}
                value={shown[key]}
                onChangeText={(text) => change({ [key]: text })}
                keyboardType="decimal-pad"
              />
            ))}
            <Field
              label="Delivery pincodes, separated by commas (empty means everywhere)"
              value={shown.pincodes}
              onChangeText={(pincodes) => change({ pincodes })}
              keyboardType="numbers-and-punctuation"
            />
            <ErrorText>{saveError}</ErrorText>
            {draft ? (
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Button title="Cancel" outline onPress={cancel} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Save" onPress={submit} busy={busy} />
                </View>
              </View>
            ) : null}
          </View>
        ) : loadError ? null : (
          <ActivityIndicator color={colors.brand} style={{ padding: 32 }} />
        )}
        <Button title="Sign out" outline onPress={signOut} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
