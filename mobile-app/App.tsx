import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import useAuthStore from './store/useAuthStore';

// Screens
import WelcomeScreen from './screens/WelcomeScreen';
import LoginScreen from './screens/LoginScreen';
import SignUpScreen from './screens/SignUpScreen';
import HomeScreen from './screens/HomeScreen';
import TaskScreen from './screens/TaskScreen';
import WalletScreen from './screens/WalletScreen';
import RequestPromotionScreen from './screens/RequestPromotionScreen';
import ReferralScreen from './screens/ReferralScreen';
import ProfileScreen from './screens/ProfileScreen';
import BannedScreen from './screens/BannedScreen';
import AdminScreen from './screens/AdminScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Fix: inject global CSS on web so paste works in all TextInputs
if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = [
        'input, textarea {',
        '  user-select: text !important;',
        '  -webkit-user-select: text !important;',
        '  cursor: text !important;',
        '}',
    ].join('\n');
    document.head.appendChild(style);
}

// Bottom Bar configuration matching light theme
function MainTabNavigator() {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarLabelPosition: 'below-icon',
                tabBarStyle: {
                    backgroundColor: '#FFFFFF',
                    borderTopWidth: 0,
                    elevation: 10,
                    shadowColor: '#000',
                    shadowOpacity: 0.05,
                    shadowRadius: 10,
                    height: 80,
                    paddingBottom: 20,
                    paddingTop: 10,
                },
                tabBarActiveTintColor: '#000000', // Solid black when active
                tabBarInactiveTintColor: 'rgba(0,0,0,0.3)', // Grey when inactive
                tabBarLabelStyle: { fontSize: 11, fontWeight: '800', marginTop: 4 },
                tabBarIcon: ({ color, size }) => {
                    let iconName = 'ellipse';
                    if (route.name === 'Home') iconName = 'home-outline'; // Outlined minimalist
                    else if (route.name === 'Wallet') iconName = 'wallet-outline';
                    else if (route.name === 'Promote') iconName = 'rocket-outline';
                    else if (route.name === 'Profile') iconName = 'person-outline';

                    // Use filled icons when active
                    if (route.name === 'Home' && color === '#000000') iconName = 'home';
                    if (route.name === 'Wallet' && color === '#000000') iconName = 'wallet';
                    if (route.name === 'Promote' && color === '#000000') iconName = 'rocket';
                    if (route.name === 'Profile' && color === '#000000') iconName = 'person';

                    return <Ionicons name={iconName as any} size={26} color={color} />;
                },
            })}
        >
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen name="Wallet" component={WalletScreen} />
            <Tab.Screen name="Promote" component={RequestPromotionScreen} options={{ tabBarLabel: 'Promote' }} />
            <Tab.Screen name="Profile" component={ProfileScreen} />
        </Tab.Navigator>
    );
}

export default function App() {
    const { token, user } = useAuthStore();
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        setIsReady(true);
    }, []);

    if (!isReady) return null;

    return (
        <SafeAreaProvider>
            <NavigationContainer>
                <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
                <Stack.Navigator screenOptions={{ 
                    headerShown: false, 
                    contentStyle: { backgroundColor: '#FFFFFF' }, // Default white bg
                    animation: 'fade'
                }}>
                    {token == null ? (
                        <>
                            <Stack.Screen name="Welcome" component={WelcomeScreen} />
                            <Stack.Screen name="Login" component={LoginScreen} />
                            <Stack.Screen name="SignUp" component={SignUpScreen} />
                        </>
                    ) : user?.status === 'banned' ? (
                        <Stack.Screen name="Banned" component={BannedScreen} />
                    ) : (
                        <>
                            <Stack.Screen name="MainTabs" component={MainTabNavigator} />
                            <Stack.Screen name="TaskScreen" component={TaskScreen} />
                            <Stack.Screen name="Referral" component={ReferralScreen} />
                            <Stack.Screen name="Admin" component={AdminScreen} />
                        </>
                    )}
                </Stack.Navigator>
            </NavigationContainer>
        </SafeAreaProvider>
    );
}
