import React, { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Text, View } from 'react-native';
import { api, errorText, Product, toPaise } from './api';
import { AddItemForm } from './AddItemForm';
import { Button, colors, ErrorText, Field, styles, Toggle } from './ui';
import { useLoad } from './useLoad';

type SizeChanges = { price?: string; stock?: string; isAvailable?: boolean };
/**
 * Holds only what staff changed. The rest always comes from the server, so saving a price can't
 * undo the stock of an order placed meanwhile.
 */
type Draft = { isActive?: boolean; sizes: Record<string, SizeChanges> };

async function save(product: Product, { isActive, sizes }: Draft) {
  const stockChanges: [sku: string, stock: number][] = [];
  const variants = product.variants.map((v) => {
    const { price: priceText, stock, isAvailable = v.isAvailable } = sizes[v.sku] ?? {};
    const price = priceText === undefined ? v.price : toPaise(priceText);
    if (!price) throw new Error(`Enter a price for ${v.label ?? v.sku}`);
    if (stock !== undefined) {
      if (!/^\d+$/.test(stock)) throw new Error(`Enter a whole number of packs for ${v.label ?? v.sku}`);
      stockChanges.push([v.sku, Number(stock)]);
    }
    return { ...v, price, isAvailable };
  });
  await api.updateProduct(product._id, { isActive: isActive ?? product.isActive, variants });
  for (const [sku, stock] of stockChanges) await api.setStock(product._id, sku, stock);
}

function ProductCard({ product, onSaved }: { product: Product; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const setSize = (sku: string, change: SizeChanges) =>
    setDraft({ ...draft, sizes: { ...draft?.sizes, [sku]: { ...draft?.sizes[sku], ...change } } });
  const cancel = () => {
    setDraft(undefined);
    setError('');
  };
  const submit = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      await save(product, draft);
      await onSaved();
      cancel();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{product.name}</Text>
      <Toggle
        label="Show in the app"
        value={draft?.isActive ?? product.isActive}
        onChange={(isActive) => setDraft({ sizes: {}, ...draft, isActive })}
      />
      {product.variants.map((v) => {
        const size = draft?.sizes[v.sku];
        return (
          <View key={v.sku} style={{ gap: 8, borderTopWidth: 1, borderColor: colors.border, paddingTop: 12 }}>
            <Toggle
              label={`Sell ${v.label ?? v.sku}`}
              value={size?.isAvailable ?? v.isAvailable}
              onChange={(isAvailable) => setSize(v.sku, { isAvailable })}
            />
            <View style={styles.row}>
              <Field
                style={{ flex: 1 }}
                label="Price (₹)"
                value={size?.price ?? String(v.price / 100)}
                onChangeText={(price) => setSize(v.sku, { price })}
                keyboardType="decimal-pad"
              />
              <Field
                style={{ flex: 1 }}
                label="Packs in stock"
                value={size?.stock ?? String(v.stockQty)}
                onChangeText={(stock) => setSize(v.sku, { stock })}
                keyboardType="number-pad"
              />
            </View>
          </View>
        );
      })}
      <ErrorText>{error}</ErrorText>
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
  );
}

export default function StockScreen() {
  const { data, error, reload } = useLoad(api.products);
  const [isAdding, setIsAdding] = useState(false);
  const done = () => {
    setIsAdding(false);
    reload();
  };
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <FlatList
        data={data}
        keyExtractor={(product) => product._id}
        renderItem={({ item }) => <ProductCard product={item} onSaved={reload} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        // Keeps a half-typed card when it scrolls away.
        removeClippedSubviews={false}
        windowSize={101}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <ErrorText>{error}</ErrorText>
            {isAdding ? (
              <AddItemForm onDone={done} onCancel={() => setIsAdding(false)} />
            ) : (
              <Button title="Add item" onPress={() => setIsAdding(true)} />
            )}
          </View>
        }
        ListEmptyComponent={
          data ? (
            <Text style={styles.empty}>No products</Text>
          ) : error ? null : (
            <ActivityIndicator color={colors.brand} style={{ padding: 32 }} />
          )
        }
      />
    </KeyboardAvoidingView>
  );
}
