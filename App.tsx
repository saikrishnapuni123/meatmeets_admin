import React, { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { api } from './src/api';
import CouponsScreen from './src/CouponsScreen';
import OrdersScreen from './src/OrdersScreen';
import SettingsScreen from './src/SettingsScreen';
import SignInScreen from './src/SignInScreen';
import StockScreen from './src/StockScreen';
import { colors } from './src/ui';

const Tab = createBottomTabNavigator();
const icon =
  (name: keyof typeof Ionicons.glyphMap) =>
  ({ color, size }: { color: string; size: number }) => (
    <Ionicons name={name} color={color} size={size} />
  );

export default function App() {
  const [signedIn, setSignedIn] = useState<boolean>();
  useEffect(() => {
    api.restore(() => setSignedIn(false)).then(setSignedIn, () => setSignedIn(false));
  }, []);

  if (signedIn === undefined) return null;
  return (
    <>
      <StatusBar style="dark" />
      {signedIn ? (
        <NavigationContainer>
          <Tab.Navigator
            screenOptions={{ tabBarActiveTintColor: colors.brand, tabBarHideOnKeyboard: true }}
          >
            <Tab.Screen name="Orders" component={OrdersScreen} options={{ tabBarIcon: icon('receipt-outline') }} />
            <Tab.Screen name="Stock" component={StockScreen} options={{ tabBarIcon: icon('cube-outline'), title: 'Stock and prices' }} />
            <Tab.Screen name="Coupons" component={CouponsScreen} options={{ tabBarIcon: icon('pricetag-outline') }} />
            <Tab.Screen name="Shop" component={SettingsScreen} options={{ tabBarIcon: icon('storefront-outline'), title: 'Shop settings' }} />
          </Tab.Navigator>
        </NavigationContainer>
      ) : (
        <SignInScreen onSignedIn={() => setSignedIn(true)} />
      )}
    </>
  );
}
