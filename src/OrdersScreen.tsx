import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Text, View } from 'react-native';
import { api, errorText, Order, OrderStatus, rupees } from './api';
import { Button, colors, ErrorText, styles } from './ui';
import { useLoad } from './useLoad';

const REFRESH_MS = 30_000;
const STATUS_LABEL: Record<OrderStatus, string> = {
  confirmed: 'New',
  packed: 'Packed',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
};
const MOVE_LABEL: Record<OrderStatus, string> = {
  confirmed: 'Confirm',
  packed: 'Mark as packed',
  out_for_delivery: 'Send out for delivery',
  delivered: 'Mark as delivered',
};

const open = (url: string) =>
  Linking.openURL(url).catch(() => Alert.alert("Can't open this on your phone"));

const mapUrl = ({ address: a }: Order) => {
  const place =
    a.latitude != null && a.longitude != null
      ? `${a.latitude},${a.longitude}`
      : `${a.addressLine1}, ${a.city} ${a.pincode}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
};

function OrderCard({ order, onMoved }: { order: Order; onMoved: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const { address, nextStatus } = order;
  const toCollect = order.paymentStatus !== 'paid';

  const move = async (status: OrderStatus) => {
    setBusy(true);
    try {
      await api.moveOrder(order._id, status);
    } catch (e) {
      Alert.alert('Order not changed', errorText(e));
    }
    await onMoved();
    setBusy(false);
  };
  // Delivering also marks the order paid, and there is no way back.
  const confirmDelivered = () =>
    Alert.alert(
      'Mark as delivered?',
      toCollect ? `Only if you collected ${rupees(order.total)}.` : "This can't be undone.",
      [
        { text: 'Not yet', style: 'cancel' },
        { text: 'Yes, delivered', onPress: () => move('delivered') },
      ],
    );

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={[styles.title, { flex: 1 }]}>{STATUS_LABEL[order.status]}</Text>
        <Text style={[styles.title, { color: toCollect ? colors.brand : colors.success }]}>
          {toCollect ? `Collect ${rupees(order.total)}` : `Paid ${rupees(order.total)}`}
        </Text>
      </View>
      <Text style={styles.muted}>
        {order.orderNumber} · {new Date(order.createdAt).toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
        })}
      </Text>
      {order.deliveryDate ? (
        <Text style={styles.text}>
          Deliver on {new Date(order.deliveryDate).toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
          })}
        </Text>
      ) : null}
      <View>
        {order.items.map((item) => (
          <Text key={item.sku} style={styles.text}>
            {item.quantity} × {item.name} {item.label}
          </Text>
        ))}
      </View>
      <View>
        <Text style={styles.text}>{address.recipientName}</Text>
        <Text style={styles.muted}>
          {[address.addressLine1, address.addressLine2, address.landmark, address.city, address.pincode]
            .filter(Boolean)
            .join(', ')}
        </Text>
      </View>
      {order.notes ? <Text style={styles.text}>Note: {order.notes}</Text> : null}
      {nextStatus ? (
        <>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Button title="Call" outline onPress={() => open(`tel:${address.phone}`)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Map" outline onPress={() => open(mapUrl(order))} />
            </View>
          </View>
          <Button
            title={MOVE_LABEL[nextStatus]}
            busy={busy}
            onPress={() => (nextStatus === 'delivered' ? confirmDelivered() : move(nextStatus))}
          />
        </>
      ) : null}
    </View>
  );
}

const openOldestFirst = async () => (await api.openOrders()).reverse();

function OrderList({ delivered }: { delivered: boolean }) {
  const { data, error, reload } = useLoad(
    delivered ? api.deliveredOrders : openOldestFirst,
    REFRESH_MS,
  );
  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await reload();
    setPulling(false);
  };

  return (
    <FlatList
      data={data}
      keyExtractor={(order) => order._id}
      renderItem={({ item }) => <OrderCard order={item} onMoved={reload} />}
      contentContainerStyle={styles.list}
      refreshing={pulling}
      onRefresh={pull}
      ListHeaderComponent={<ErrorText>{error}</ErrorText>}
      ListEmptyComponent={
        data ? (
          <Text style={styles.empty}>{delivered ? 'Nothing delivered yet' : 'No open orders'}</Text>
        ) : error ? null : (
          <ActivityIndicator color={colors.brand} style={{ padding: 32 }} />
        )
      }
    />
  );
}

export default function OrdersScreen() {
  const [delivered, setDelivered] = useState(false);
  return (
    <View style={styles.screen}>
      <View style={[styles.row, { padding: 16, paddingBottom: 0 }]}>
        <View style={{ flex: 1 }}>
          <Button title="Open" outline={delivered} onPress={() => setDelivered(false)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Delivered" outline={!delivered} onPress={() => setDelivered(true)} />
        </View>
      </View>
      <OrderList key={String(delivered)} delivered={delivered} />
    </View>
  );
}
