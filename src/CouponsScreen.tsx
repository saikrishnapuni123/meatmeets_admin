import React, { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Text, View } from 'react-native';
import { api, Coupon, errorText, NewCoupon, rupees, toPaise } from './api';
import { Button, colors, ErrorText, Field, styles, Toggle } from './ui';
import { useLoad } from './useLoad';

const EMPTY = { code: '', value: '', minOrder: '', maxDiscount: '', isPercent: false, firstOrderOnly: false };
type Draft = typeof EMPTY;

function parse(draft: Draft): NewCoupon {
  const code = draft.code.trim().toUpperCase();
  if (!/^[A-Z0-9]+$/.test(code)) throw new Error('Enter a code using only letters and numbers');
  const amount = (text: string, label: string) => {
    const paise = toPaise(text);
    if (paise === null) throw new Error(`${label} needs an amount`);
    return paise;
  };
  const value = draft.isPercent ? Number(draft.value) : amount(draft.value, 'Discount');
  if (!value) throw new Error('Enter the discount');
  if (draft.isPercent && !(Number.isInteger(value) && value > 0 && value <= 100))
    throw new Error('Enter a whole percentage from 1 to 100');
  return {
    code,
    type: draft.isPercent ? 'percentage' : 'fixed',
    value,
    minOrderValue: draft.minOrder.trim() ? amount(draft.minOrder, 'Minimum order') : 0,
    ...(draft.isPercent &&
      draft.maxDiscount.trim() && { maxDiscount: amount(draft.maxDiscount, 'Maximum discount') }),
    firstOrderOnly: draft.firstOrderOnly,
  };
}

function AddCouponForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes });

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      await api.createCoupon(parse(draft));
      onDone();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>New coupon</Text>
      <Field
        label="Code, such as SUNDAY50"
        value={draft.code}
        onChangeText={(code) => change({ code })}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <Toggle
        label="Percentage discount"
        value={draft.isPercent}
        onChange={(isPercent) => change({ isPercent })}
      />
      <Field
        label={draft.isPercent ? 'Discount (%)' : 'Discount (₹)'}
        value={draft.value}
        onChangeText={(value) => change({ value })}
        keyboardType="decimal-pad"
      />
      {draft.isPercent ? (
        <Field
          label="Maximum discount (₹), empty for no limit"
          value={draft.maxDiscount}
          onChangeText={(maxDiscount) => change({ maxDiscount })}
          keyboardType="decimal-pad"
        />
      ) : null}
      <Field
        label="Minimum order (₹), empty for none"
        value={draft.minOrder}
        onChangeText={(minOrder) => change({ minOrder })}
        keyboardType="decimal-pad"
      />
      <Toggle
        label="First order only"
        value={draft.firstOrderOnly}
        onChange={(firstOrderOnly) => change({ firstOrderOnly })}
      />
      <Text style={styles.muted}>Each customer can use a coupon once.</Text>
      <ErrorText>{error}</ErrorText>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Button title="Cancel" outline onPress={onCancel} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Add coupon" onPress={submit} busy={busy} />
        </View>
      </View>
    </View>
  );
}

const summary = (c: Coupon) =>
  [
    c.type === 'percentage' ? `${c.value}% off` : `${rupees(c.value)} off`,
    c.maxDiscount ? `up to ${rupees(c.maxDiscount)}` : '',
    c.minOrderValue ? `on orders from ${rupees(c.minOrderValue)}` : '',
    c.firstOrderOnly ? 'first order only' : '',
  ]
    .filter(Boolean)
    .join(', ');

function CouponCard({ coupon, onSaved }: { coupon: Coupon; onSaved: () => Promise<void> }) {
  const [error, setError] = useState('');
  const setActive = async (isActive: boolean) => {
    setError('');
    try {
      await api.setCouponActive(coupon._id, isActive);
      await onSaved();
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <View style={styles.card}>
      <Toggle label={coupon.code} value={coupon.isActive} onChange={setActive} />
      <Text style={styles.muted}>{summary(coupon)}</Text>
      <Text style={styles.muted}>Used {coupon.usedCount} times</Text>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

export default function CouponsScreen() {
  const { data, error, reload } = useLoad(api.coupons);
  const [isAdding, setIsAdding] = useState(false);
  const done = () => {
    setIsAdding(false);
    reload();
  };
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <FlatList
        data={data}
        keyExtractor={(coupon) => coupon._id}
        renderItem={({ item }) => <CouponCard coupon={item} onSaved={reload} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <ErrorText>{error}</ErrorText>
            {isAdding ? (
              <AddCouponForm onDone={done} onCancel={() => setIsAdding(false)} />
            ) : (
              <Button title="Add coupon" onPress={() => setIsAdding(true)} />
            )}
          </View>
        }
        ListEmptyComponent={
          data ? (
            <Text style={styles.empty}>No coupons</Text>
          ) : error ? null : (
            <ActivityIndicator color={colors.brand} style={{ padding: 32 }} />
          )
        }
      />
    </KeyboardAvoidingView>
  );
}
