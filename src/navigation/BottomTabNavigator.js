import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../context/ThemeContext';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import BusinessesScreen from '../screens/BusinessesScreen';
import ProductsScreen from '../screens/ProductsScreen';
import AccountScreen from '../screens/AccountScreen';

const Tab = createBottomTabNavigator();

/**
 * Tab screens render without a stack header, so pad the top for the
 * status bar / notch on any screen size.
 */
function withTopSafeArea(Component) {
  return function TabScreen(props) {
    const { colors } = useTheme();
    return (
      <SafeAreaView
        edges={['top']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <Component {...props} />
      </SafeAreaView>
    );
  };
}

const HomeTabScreen = withTopSafeArea(HomeScreen);
const ExploreTabScreen = withTopSafeArea(ExploreScreen);
const BusinessesTabScreen = withTopSafeArea(BusinessesScreen);
const ProductsTabScreen = withTopSafeArea(ProductsScreen);
const AccountTabScreen = withTopSafeArea(AccountScreen);

function tabIcon(name) {
  return ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
}

export default function BottomTabNavigator() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.faint,
        tabBarActiveBackgroundColor: colors.primarySoft,
        tabBarItemStyle: {
          borderRadius: 999,
          marginHorizontal: 4,
          marginVertical: 4,
        },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeTabScreen}
        options={{ tabBarIcon: tabIcon('home-outline') }}
      />
      <Tab.Screen
        name="Explore"
        component={ExploreTabScreen}
        options={{ tabBarIcon: tabIcon('compass-outline') }}
      />
      <Tab.Screen
        name="Businesses"
        component={BusinessesTabScreen}
        options={{ tabBarIcon: tabIcon('business-outline') }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsTabScreen}
        options={{ tabBarIcon: tabIcon('pricetag-outline') }}
      />
      <Tab.Screen
        name="Account"
        component={AccountTabScreen}
        options={{ tabBarIcon: tabIcon('person-outline') }}
      />
    </Tab.Navigator>
  );
}
