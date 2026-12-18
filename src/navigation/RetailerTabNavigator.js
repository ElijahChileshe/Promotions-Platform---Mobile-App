import React, { useCallback, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useTheme } from '../context/ThemeContext';
import RetailerDashboardScreen from '../screens/RetailerDashboardScreen';
import RetailerPromotionsScreen from '../screens/RetailerPromotionsScreen';
import RetailerMessagesScreen from '../screens/RetailerMessagesScreen';
import RetailerAccountScreen from '../screens/RetailerAccountScreen';
import apiClient from '../api/apiClient';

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

const DashboardTabScreen = withTopSafeArea(RetailerDashboardScreen);
const PromotionsTabScreen = withTopSafeArea(RetailerPromotionsScreen);
const MessagesTabScreen = withTopSafeArea(RetailerMessagesScreen);
const AccountTabScreen = withTopSafeArea(RetailerAccountScreen);

export default function RetailerTabNavigator() {
  const { colors } = useTheme();
  const [unread, setUnread] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    const load = async () => {
      try {
        const { data } = await apiClient.get('/retailer/messages/unread-count');
        if (active) setUnread(data?.data?.count ?? 0);
      } catch {}
    };
    load();
    const t = setInterval(load, 20000);
    return () => { active = false; clearInterval(t); };
  }, []));

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 64, paddingBottom: 8, paddingTop: 8 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Dashboard: 'grid-outline',
            Promotions: 'pricetag-outline',
            Messages: 'chatbubbles-outline',
            Account: 'person-circle-outline',
          };
          return <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardTabScreen} />
      <Tab.Screen name="Promotions" component={PromotionsTabScreen} />
      <Tab.Screen name="Messages" component={MessagesTabScreen} options={{ tabBarBadge: unread > 0 ? unread : undefined }} />
      <Tab.Screen name="Account" component={AccountTabScreen} />
    </Tab.Navigator>
  );
}
