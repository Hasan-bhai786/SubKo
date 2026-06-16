import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StatusBar, Platform, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { enableScreens } from 'react-native-screens';
import useAuthStore, { setupAxiosInterceptors } from './store/useAuthStore';
import { colors, fontFamily } from './theme/designSystem';
import CustomBottomTabBar from './theme/BottomTabBar';

if (Platform.OS === 'web') {
    enableScreens(false);
}

import WelcomeScreen from './screens/WelcomeScreen';
import LoginScreen from './screens/LoginScreen';
import SignUpScreen from './screens/SignUpScreen';
import ForgotPasswordScreen from './screens/ForgotPasswordScreen';
import HomeScreen from './screens/HomeScreen';
import TaskScreen from './screens/TaskScreen';
import WalletScreen from './screens/WalletScreen';
import RequestPromotionScreen from './screens/RequestPromotionScreen';
import ReferralScreen from './screens/ReferralScreen';
import ProfileScreen from './screens/ProfileScreen';
import BannedScreen from './screens/BannedScreen';
import AdminAnalyticsScreen from './screens/AdminAnalyticsScreen';
import AdminReviewsScreen from './screens/AdminReviewsScreen';
import AdminPaymentsScreen from './screens/AdminPaymentsScreen';
import AdminToolsScreen from './screens/AdminToolsScreen';
import AdminUsersScreen from './screens/AdminUsersScreen';
import SubmitProofScreen from './screens/SubmitProofScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = [
        'input, textarea, select {',
        '  user-select: text !important;',
        '  -webkit-user-select: text !important;',
        '  cursor: text !important;',
        '  outline: none !important;',
        '  background-color: #F9F9F6 !important;',
        '}',
        'input:focus, textarea:focus, select:focus,',
        'input:focus-visible, textarea:focus-visible, select:focus-visible {',
        '  outline: none !important;',
        '  outline-width: 0 !important;',
        '  box-shadow: none !important;',
        '  background-color: #F9F9F6 !important;',
        '}',
        'input:-webkit-autofill,',
        'input:-webkit-autofill:hover,',
        'input:-webkit-autofill:focus,',
        'input:-webkit-autofill:active {',
        '  -webkit-box-shadow: 0 0 0 1000px #F9F9F6 inset !important;',
        '  box-shadow: 0 0 0 1000px #F9F9F6 inset !important;',
        '  -webkit-text-fill-color: #16120F !important;',
        '  background-color: #F9F9F6 !important;',
        '  transition: background-color 99999s ease-in-out 0s;',
        '}',
        '[data-focusable=true]:focus, div[contenteditable]:focus {',
        '  outline: none !important;',
        '  box-shadow: none !important;',
        '}',
        'body { font-family: Inter, Poppins, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }',
    ].join('\n');
    document.head.appendChild(style);
}

function MainTabNavigator() {
    return (
        <Tab.Navigator
            tabBar={(props) => <CustomBottomTabBar {...props} />}
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: {
                    position: 'absolute',
                    backgroundColor: 'transparent',
                    borderTopWidth: 0,
                    elevation: 0,
                },
            }}
        >
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen name="Wallet" component={WalletScreen} />
            <Tab.Screen name="Refer" component={ReferralScreen} />
            <Tab.Screen name="Promote" component={RequestPromotionScreen} />
            <Tab.Screen name="Profile" component={ProfileScreen} />
        </Tab.Navigator>
    );
}

function AdminTabNavigator() {
    return (
        <Tab.Navigator
            tabBar={(props) => <CustomBottomTabBar {...props} />}
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: {
                    position: 'absolute',
                    backgroundColor: 'transparent',
                    borderTopWidth: 0,
                    elevation: 0,
                },
            }}
        >
            <Tab.Screen name="Analytics" component={AdminAnalyticsScreen} />
            <Tab.Screen name="Users" component={AdminUsersScreen} />
            <Tab.Screen name="Reviews" component={AdminReviewsScreen} />
            <Tab.Screen name="Payments" component={AdminPaymentsScreen} />
            <Tab.Screen name="Tools" component={AdminToolsScreen} />
        </Tab.Navigator>
    );
}

function AuthNavigator() {
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bgPrimary },
                animation: Platform.OS === 'web' ? 'none' : 'fade',
            }}
        >
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="SignUp" component={SignUpScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </Stack.Navigator>
    );
}

function BootSplash() {
    return (
        <View style={bootStyles.wrap}>
            <Text style={bootStyles.logo}>SubKo</Text>
            <ActivityIndicator size="large" color={colors.lime} style={{ marginTop: 24 }} />
        </View>
    );
}

export default function App() {
    const { token, user, isAdminMode, hydrated } = useAuthStore();
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        setupAxiosInterceptors();
        let cancelled = false;
        const safety = setTimeout(() => {
            if (!cancelled && !useAuthStore.getState().hydrated) {
                useAuthStore.setState({ hydrated: true });
            }
            if (!cancelled) setIsReady(true);
        }, 4000);

        useAuthStore.getState().hydrate().finally(() => {
            if (!cancelled) setIsReady(true);
            clearTimeout(safety);
        });

        return () => {
            cancelled = true;
            clearTimeout(safety);
        };
    }, []);

    if (!isReady && !hydrated) {
        return <BootSplash />;
    }

    const isBanned = user?.status === 'banned';
    const isAdmin = user?.email === 'admin@subko.app' || user?.referral_code === 'ADMIN';

    return (
        <SafeAreaProvider>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
            <NavigationContainer documentTitle={{ enabled: true, formatter: () => 'SubKo' }}>
                <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bgPrimary }, animation: Platform.OS === 'web' ? 'none' : 'default' }}>
                    {!token ? (
                        <Stack.Screen name="Auth" component={AuthNavigator} />
                    ) : isBanned ? (
                        <Stack.Screen name="Banned" component={BannedScreen} />
                    ) : isAdmin && isAdminMode ? (
                        <Stack.Screen name="AdminTabs" component={AdminTabNavigator} />
                    ) : (
                        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
                    )}
                    <Stack.Screen name="TaskScreen" component={TaskScreen} />
                    <Stack.Screen name="SubmitProofScreen" component={SubmitProofScreen} />
                </Stack.Navigator>
            </NavigationContainer>
        </SafeAreaProvider>
    );
}

const bootStyles = StyleSheet.create({
    wrap: {
        flex: 1,
        backgroundColor: colors.bgDark,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logo: {
        fontFamily,
        fontSize: 32,
        fontWeight: '800',
        color: colors.lime,
    },
});
