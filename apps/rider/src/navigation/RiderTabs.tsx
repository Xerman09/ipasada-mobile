import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AccountScreen } from '../screens/AccountScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { TripsScreen } from '../screens/TripsScreen';

export type RiderTabParams = {
  Dashboard: undefined;
  Trips: undefined;
  Account: undefined;
};

const Tab = createBottomTabNavigator<RiderTabParams>();

const ICONS: Record<keyof RiderTabParams, keyof typeof Ionicons.glyphMap> = {
  Dashboard: 'speedometer-outline',
  Trips: 'time-outline',
  Account: 'person-circle-outline',
};

/** Signed-in rider app: Dashboard, Trips, Account. */
export function RiderTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: '#0F1E36' },
        headerTintColor: '#FFFFFF',
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: '#0F1E36', borderTopColor: 'rgba(255,255,255,0.1)' },
        tabBarActiveTintColor: '#F59E0B',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name]} color={color} size={size} />,
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'iTrike Rider', tabBarLabel: 'Dashboard' }} />
      <Tab.Screen name="Trips" component={TripsScreen} options={{ title: 'My trips' }} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}
