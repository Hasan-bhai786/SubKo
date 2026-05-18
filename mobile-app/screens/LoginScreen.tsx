import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { supabase } from '../lib/supabase';
import { API_URL } from '../config';



export default function LoginScreen({ navigation }: any) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const setAuth = useAuthStore(state => state.setAuth);


    const handleLogin = async () => {
        if (!email.trim() || !password) {
            Alert.alert('Error', 'Please enter your email and password.');
            return;
        }
        setLoading(true);
        try {
            const { data: { session }, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
            if (error) throw error;
            if (!session) throw new Error('No session returned. Please confirm your email first.');

            let userData;
            try {
                const res = await axios.get(`${API_URL}/api/users/me`, {
                    headers: { Authorization: `Bearer ${session.access_token}` },
                });
                userData = res.data;
            } catch (profileErr: any) {
                // Profile missing — try to create it via backend fallback
                try {
                    await axios.post(`${API_URL}/api/auth/create-profile`, {}, {
                        headers: { Authorization: `Bearer ${session.access_token}` },
                    });
                    const retryRes = await axios.get(`${API_URL}/api/users/me`, {
                        headers: { Authorization: `Bearer ${session.access_token}` },
                    });
                    userData = retryRes.data;
                } catch (fallbackErr) {
                    // Backend unreachable — use minimal profile from auth session
                    userData = {
                        id: session.user.id,
                        email: session.user.email || email.trim(),
                        username: (session.user.user_metadata?.username || email.split('@')[0]),
                        points: 0,
                        referral_code: session.user.id.replace(/-/g, '').toUpperCase(),
                        status: 'active' as const,
                    };
                }
            }
            await setAuth(session.access_token, userData);
        } catch (error: any) {
            const msg = error.response?.data?.error || error.message || 'Login failed';
            Alert.alert('Login Failed', msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView style={styles.content} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <View style={styles.headerContainer}>

                    <Text style={styles.title}>Welcome{'\n'}back.</Text>
                </View>
                
                <View style={styles.formContainer}>
                    <TextInput 
                        style={[styles.input, Platform.OS === 'web' && { border: 'none', outline: 'none', boxShadow: 'none' } as any]}
                        placeholderTextColor="rgba(255,255,255,0.7)"
                        placeholder="Email Address" 
                        value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" 
                    />
                    <TextInput 
                        style={[styles.input, Platform.OS === 'web' && { border: 'none', outline: 'none', boxShadow: 'none' } as any]}
                        placeholderTextColor="rgba(255,255,255,0.7)"
                        placeholder="Password" 
                        value={password} onChangeText={setPassword} secureTextEntry 
                    />
                    
                    <TouchableOpacity style={[styles.button, loading && { opacity: 0.7 }]} onPress={handleLogin} activeOpacity={0.9} disabled={loading}>
                        <Text style={styles.buttonText}>{loading ? 'Logging in...' : 'Log in'}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.linkButton}
                        onPress={() => navigation.navigate('ForgotPassword')}
                    >
                        <Text style={styles.linkText}>Forgot password?</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.linkButton}
                        onPress={() => navigation.navigate('SignUp')}
                    >
                        <Text style={styles.linkText}>Don't have an account? Sign up</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#8B5CF6', position: 'relative' },
    content: { flex: 1, padding: 30, justifyContent: 'space-between', zIndex: 10, paddingBottom: 40, paddingTop: 40 },
    headerContainer: { position: 'relative' },
    title: { fontSize: 48, fontWeight: '900', color: '#FFFFFF', lineHeight: 48, letterSpacing: -1 },
    formContainer: { gap: 15 },
    input: { height: 60, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 20, fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
    button: { backgroundColor: '#FFFFFF', height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
    buttonText: { color: '#000000', fontSize: 17, fontWeight: '700' },
    linkButton: { alignItems: 'center', marginTop: 10 },
    linkText: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '800' }
});
