import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../context/ThemeContext';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import BusinessesScreen from '../screens/BusinessesScreen';
import ProductsScreen from '../screens/ProductsScreen';
import ShoppingListsScreen from '../screens/ShoppingListsScreen';
import AccountScreen from '../screens/AccountScreen';
import AppTopBar from '../components/AppTopBar';

const Tab = createBottomTabNavigator();

function withTopSafeArea(Component) {
  return function TabScreen(props) {
    const { colors } = useTheme();
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
        <AppTopBar />
        <Component {...props} />
      </SafeAreaView>
    );
  };
}

const HomeTabScreen = withTopSafeArea(HomeScreen);
const ExploreTabScreen = withTopSafeArea(ExploreScreen);
const BusinessesTabScreen = withTopSafeArea(BusinessesScreen);
const ProductsTabScreen = withTopSafeArea(ProductsScreen);
const ShoppingListsTabScreen = withTopSafeArea(ShoppingListsScreen);
const AccountTabScreen = withTopSafeArea(AccountScreen);

export default function BottomTabNavigator() {
  const { colors } = useTheme();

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
            Lists: focused ? 'cart' : 'cart-outline',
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
      <Tab.Screen name="Lists" component={ShoppingListsTabScreen} options={{ title: 'Lists' }} />
      <Tab.Screen name="Account" component={AccountTabScreen} />
    </Tab.Navigator>
  );
}
