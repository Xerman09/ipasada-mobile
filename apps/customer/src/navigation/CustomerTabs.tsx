import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AccountScreen } from '../screens/AccountScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { SafetyScreen } from '../screens/SafetyScreen';

export type CustomerTabParams = {
  Home: undefined;
  Safety: undefined;
  Account: undefined;
};

const Tab = createBottomTabNavigator<CustomerTabParams>();

const ICONS: Record<keyof CustomerTabParams, keyof typeof Ionicons.glyphMap> = {
  Home: 'navigate-outline',
  Safety: 'shield-checkmark-outline',
  Account: 'person-circle-outline',
};

/** Signed-in passenger app: Home, Safety, Account. */
export function CustomerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: '#0F1E36' },
        headerTintColor: '#FFFFFF',
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: '#E2E8F0' },
        tabBarActiveTintColor: '#0F1E36',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name]} color={color} size={size} />,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'iTrike', tabBarLabel: 'Ride' }} />
      <Tab.Screen name="Safety" component={SafetyScreen} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}
