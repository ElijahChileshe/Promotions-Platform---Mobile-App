import React, { useCallback, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import BusinessesScreen from '../screens/BusinessesScreen';
import ProductsScreen from '../screens/ProductsScreen';
import MessagesScreen from '../screens/MessagesScreen';
import AccountScreen from '../screens/AccountScreen';
import { listConversations } from '../api/messagingApi';

const Tab = createBottomTabNavigator();

function withTopSafeArea(Component) {
  return function TabScreen(props) {
    const { colors } = useTheme();
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
        <Component {...props} />
      </SafeAreaView>
    );
  };
}

const HomeTabScreen = withTopSafeArea(HomeScreen);
const ExploreTabScreen = withTopSafeArea(ExploreScreen);
const BusinessesTabScreen = withTopSafeArea(BusinessesScreen);
const ProductsTabScreen = withTopSafeArea(ProductsScreen);
const MessagesTabScreen = withTopSafeArea(MessagesScreen);
const AccountTabScreen = withTopSafeArea(AccountScreen);

export default function BottomTabNavigator() {
  const { colors } = useTheme();
  const { user, sessionType } = useAuth();
  const [messageUnread, setMessageUnread] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    const load = async () => {
      if (!user || sessionType !== 'customer') { if (active) setMessageUnread(0); return; }
      try {
        const items = await listConversations();
        const total = (items ?? []).reduce((sum, c) => sum + (Number(c.unreadCount) || 0), 0);
        if (active) setMessageUnread(total);
      } catch {}
    };
    load();
    const t = setInterval(load, 20000);
    return () => { active = false; clearInterval(t); };
  }, [user, sessionType]));

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 64, paddingBottom: 8, paddingTop: 8 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size, focused }) => {
          const icons = {
            Home: focused ? 'home' : 'home-outline',
            Explore: focused ? 'search' : 'search-outline',
            Businesses: focused ? 'storefront' : 'storefront-outline',
            Products: focused ? 'pricetag' : 'pricetag-outline',
            Messages: focused ? 'chatbubbles' : 'chatbubbles-outline',
            Account: focused ? 'person-circle' : 'person-circle-outline',
          };
          return <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeTabScreen} />
      <Tab.Screen name="Explore" component={ExploreTabScreen} />
      <Tab.Screen name="Businesses" component={BusinessesTabScreen} />
      <Tab.Screen name="Products" component={ProductsTabScreen} />
      <Tab.Screen name="Messages" component={MessagesTabScreen} options={{ tabBarBadge: messageUnread > 0 ? messageUnread : undefined }} />
      <Tab.Screen name="Account" component={AccountTabScreen} />
    </Tab.Navigator>
  );
}
