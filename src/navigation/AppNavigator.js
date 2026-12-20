import React from 'react';
import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import BottomTabNavigator from './BottomTabNavigator';
import RetailerTabNavigator from './RetailerTabNavigator';
import LoginScreen from '../screens/LoginScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import NotificationPreferencesScreen from '../screens/NotificationPreferencesScreen';
import RegisterScreen from '../screens/RegisterScreen';
import PromotionDetailsScreen from '../screens/PromotionDetailsScreen';
import BusinessDetailsScreen from '../screens/BusinessDetailsScreen';
import ProductDetailsScreen from '../screens/ProductDetailsScreen';
import MessagesScreen from '../screens/MessagesScreen';
import ConversationScreen from '../screens/ConversationScreen';
import RetailerConversationScreen from '../screens/RetailerConversationScreen';
import RetailerTasksScreen from '../screens/RetailerTasksScreen';
import RetailerTaskDetailsScreen from '../screens/RetailerTaskDetailsScreen';
import RetailerAnalyticsScreen from '../screens/RetailerAnalyticsScreen';
import RetailerPromotionDetailsScreen from '../screens/RetailerPromotionDetailsScreen';
import RetailerCreateTaskScreen from '../screens/RetailerCreateTaskScreen';
import ShoppingListDetailsScreen from '../screens/ShoppingListDetailsScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import LoadingIndicator from '../components/LoadingIndicator';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { colors } = useTheme();
  const { user, isGuest, isRestoring, sessionType } = useAuth();

  if (isRestoring) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <LoadingIndicator label="Loading…" />
      </View>
    );
  }

  const canAccessApp = Boolean(user) || isGuest;
  const isRetailer = sessionType === 'retailer';

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {!canAccessApp ? (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign in' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create account' }} />
        </>
      ) : isRetailer ? (
        <>
          <Stack.Screen name="RetailerTabs" component={RetailerTabNavigator} options={{ headerShown: false }} />
          <Stack.Screen name="RetailerConversation" component={RetailerConversationScreen} options={{ title: 'Conversation' }} />
          <Stack.Screen name="RetailerTasks" component={RetailerTasksScreen} options={{ title: 'Tasks' }} />
          <Stack.Screen name="RetailerTaskDetails" component={RetailerTaskDetailsScreen} options={{ title: 'Task' }} />
          <Stack.Screen name="RetailerCreateTask" component={RetailerCreateTaskScreen} options={{ title: 'Create task' }} />
          <Stack.Screen name="RetailerAnalytics" component={RetailerAnalyticsScreen} options={{ title: 'Analytics' }} />
          <Stack.Screen name="RetailerPromotionDetails" component={RetailerPromotionDetailsScreen} options={{ title: 'Promotion' }} />
        </>
      ) : (
        <>
          <Stack.Screen name="Tabs" component={BottomTabNavigator} options={{ headerShown: false }} />
          <Stack.Screen name="PromotionDetails" component={PromotionDetailsScreen} options={{ title: 'Promotion' }} />
          <Stack.Screen name="BusinessDetails" component={BusinessDetailsScreen} options={{ title: 'Business' }} />
          <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} options={{ title: 'Product' }} />
          <Stack.Screen name="ShoppingListDetails" component={ShoppingListDetailsScreen} options={({ route }) => ({ title: route.params?.title ?? (route.params?.createNew ? 'New shopping list' : 'Shopping list') })} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign in' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create account' }} />
          <Stack.Screen name="NotificationPreferences" component={NotificationPreferencesScreen} options={{ title: 'Notification preferences' }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
          <Stack.Screen name="Messages" component={MessagesScreen} options={{ title: 'Messages' }} />
          <Stack.Screen name="Conversation" component={ConversationScreen} options={{ title: 'Conversation' }} />
        </>
      )}
    </Stack.Navigator>
  );
}
