import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://meatmeets-api.onrender.com/api';
const TOKEN_KEY = 'mm_admin_token';

export type OrderStatus = 'confirmed' | 'packed' | 'out_for_delivery' | 'delivered';

/** Money is in paise everywhere in this file, as on the server. */
export type Order = {
  _id: string;
  orderNumber: string;
  createdAt: string;
  deliveryDate?: string;
  status: OrderStatus;
  nextStatus?: OrderStatus;
  items: { sku: string; name: string; label?: string; quantity: number }[];
  address: {
    recipientName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    pincode: string;
    latitude?: number;
    longitude?: number;
  };
  total: number;
  paymentStatus: 'pending' | 'paid';
  notes?: string;
};
export type Variant = {
  sku: string;
  label?: string;
  weightGrams: number;
  price: number;
  stockQty: number;
  isAvailable: boolean;
};
export type Product = { _id: string; name: string; isActive: boolean; variants: Variant[] };
export type NewProduct = {
  name: string;
  description: string;
  images: string[];
  variants: Pick<Variant, 'weightGrams' | 'label' | 'price' | 'stockQty'>[];
};
export type NewCoupon = {
  code: string;
  type: 'percentage' | 'fixed';
  /** A percentage, or paise when `type` is fixed. */
  value: number;
  minOrderValue: number;
  maxDiscount?: number;
  firstOrderOnly: boolean;
};
export type Coupon = NewCoupon & { _id: string; usedCount: number; isActive: boolean };
export type ShopSettings = {
  isAcceptingOrders: boolean;
  codEnabled: boolean;
  deliveryFee: number;
  freeDeliveryAbove: number;
  minOrderValue: number;
  serviceablePincodes: string[];
};

let token: string | null = null;
let onSignedOut = () => {};

async function request<T>(method: string, path: string, body?: object | string): Promise<T> {
  const res = await fetch(API_URL + path, {
    method,
    headers: {
      'Content-Type': typeof body === 'string' ? 'text/plain' : 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: typeof body === 'string' ? body : body && JSON.stringify(body),
  }).catch(() => null);
  // A host's own error page is not JSON.
  const json = await res?.json().catch(() => null);
  if (res?.status === 401 && token) await api.signOut();
  if (!res?.ok || !json)
    throw new Error(json?.error?.message ?? json?.message ?? "Can't reach the server. Try again.");
  return json.data;
}

export const api = {
  /** Loads the saved sign-in. `signedOut` runs when it ends, for example after 7 days. */
  async restore(signedOut: () => void) {
    onSignedOut = signedOut;
    token = await SecureStore.getItemAsync(TOKEN_KEY);
    return !!token;
  },
  async signIn(email: string, password: string) {
    const data = await request<{ token: string }>('POST', '/admin/auth/login', { email, password });
    await SecureStore.setItemAsync(TOKEN_KEY, data.token);
    token = data.token;
  },
  async signOut() {
    token = null;
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    onSignedOut();
  },
  openOrders: () =>
    request<Order[]>('GET', '/admin/orders?status=confirmed,packed,out_for_delivery'),
  deliveredOrders: () => request<Order[]>('GET', '/admin/orders?status=delivered&limit=50'),
  moveOrder: (id: string, status: OrderStatus) =>
    request<Order>('PATCH', `/admin/orders/${id}/status`, { status }),
  products: () => request<Product[]>('GET', '/admin/products'),
  uploadPhoto: (base64: string) => request<{ path: string }>('POST', '/admin/photos', base64),
  createProduct: (product: NewProduct) => request<Product>('POST', '/admin/products', product),
  coupons: () => request<Coupon[]>('GET', '/admin/coupons'),
  createCoupon: (coupon: NewCoupon) => request<Coupon>('POST', '/admin/coupons', coupon),
  setCouponActive: (id: string, isActive: boolean) =>
    request<Coupon>('PUT', `/admin/coupons/${id}`, { isActive }),
  /** The server ignores `stockQty` here. Use `setStock` to change it. */
  updateProduct: (id: string, changes: Partial<Product>) =>
    request<Product>('PUT', `/admin/products/${id}`, changes),
  setStock: (id: string, sku: string, stockQty: number) =>
    request<Product>('PATCH', `/admin/products/${id}/inventory`, { sku, stockQty }),
  settings: () => request<ShopSettings>('GET', '/admin/settings'),
  updateSettings: (settings: ShopSettings) =>
    request<ShopSettings>('PUT', '/admin/settings', settings),
};

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const rupees = (paise: number) => `₹${paise / 100}`;
/** Reads a typed rupee amount as paise. Returns null if it isn't an amount. */
export const toPaise = (text: string) =>
  /^\d+(\.\d{1,2})?$/.test(text.trim()) ? Math.round(Number(text) * 100) : null;
