import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api, errorText, NewProduct, toPaise } from './api';
import { Button, ErrorText, Field, styles } from './ui';

const SIZES = [
  { weightGrams: 250, label: '250g' },
  { weightGrams: 500, label: '500g' },
  { weightGrams: 1000, label: '1kg' },
];
type SizeText = { price: string; stock: string };
const EMPTY: SizeText = { price: '', stock: '' };

/** Reads the sizes that have a price. A size left empty is not sold. */
function parseSizes(sizes: Record<string, SizeText>): NewProduct['variants'] {
  const variants = SIZES.flatMap(({ weightGrams, label }) => {
    const { price: priceText, stock } = sizes[label] ?? EMPTY;
    if (!priceText.trim() && !stock.trim()) return [];
    const price = toPaise(priceText);
    if (!price) throw new Error(`Enter a price for ${label}`);
    if (!/^\d+$/.test(stock.trim())) throw new Error(`Enter a whole number of packs for ${label}`);
    return [{ weightGrams, label, price, stockQty: Number(stock) }];
  });
  if (!variants.length) throw new Error('Enter a price and stock for at least one size');
  return variants;
}

export function AddItemForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<{ uri: string; base64: string }>();
  const [sizes, setSizes] = useState<Record<string, SizeText>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const setSize = (label: string, change: Partial<SizeText>) =>
    setSizes({ ...sizes, [label]: { ...EMPTY, ...sizes[label], ...change } });

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.4,
        base64: true,
      });
      const asset = result.assets?.[0];
      if (asset?.base64) setPhoto({ uri: asset.uri, base64: asset.base64 });
    } catch (e) {
      setError(errorText(e));
    }
  };

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      if (!name.trim()) throw new Error('Enter a name');
      if (!photo) throw new Error('Choose a photo');
      const variants = parseSizes(sizes);
      const { path } = await api.uploadPhoto(photo.base64);
      await api.createProduct({
        name: name.trim(),
        description: description.trim(),
        images: [path],
        variants,
      });
      onDone();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>New item</Text>
      <Field label="Name" value={name} onChangeText={setName} />
      <Field label="Description" value={description} onChangeText={setDescription} />
      {photo ? (
        <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 12 }} />
      ) : null}
      <Button title={photo ? 'Change photo' : 'Choose photo'} outline onPress={pickPhoto} />
      <Text style={styles.muted}>Fill in only the sizes you sell.</Text>
      {SIZES.map(({ label }) => (
        <View key={label} style={styles.row}>
          <Field
            style={{ flex: 1 }}
            label={`${label} price (₹)`}
            value={sizes[label]?.price ?? ''}
            onChangeText={(price) => setSize(label, { price })}
            keyboardType="decimal-pad"
          />
          <Field
            style={{ flex: 1 }}
            label={`${label} packs in stock`}
            value={sizes[label]?.stock ?? ''}
            onChangeText={(stock) => setSize(label, { stock })}
            keyboardType="number-pad"
          />
        </View>
      ))}
      <ErrorText>{error}</ErrorText>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Button title="Cancel" outline onPress={onCancel} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Add item" onPress={submit} busy={busy} />
        </View>
      </View>
    </View>
  );
}
