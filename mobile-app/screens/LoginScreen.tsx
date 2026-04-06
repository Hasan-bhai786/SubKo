import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';



export default function LoginScreen({ navigation }: any) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const setAuth = useAuthStore(state => state.setAuth);


    const handleLogin = async () => {
        try {
            const response = await axios.post(`${API_URL}/api/auth/login`, { email, password });
            setAuth(response.data.token, response.data.user);
        } catch (error: any) {
            Alert.alert('Login Failed', error.response?.data?.error || error.message);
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
                        style={styles.input} 
                        placeholderTextColor="rgba(255,255,255,0.7)"
                        placeholder="Email Address" 
                        value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" 
                    />
                    <TextInput 
                        style={styles.input} 
                        placeholderTextColor="rgba(255,255,255,0.7)"
                        placeholder="Password" 
                        value={password} onChangeText={setPassword} secureTextEntry 
                    />
                    
                    <TouchableOpacity style={styles.button} onPress={handleLogin} activeOpacity={0.9}>
                        <Text style={styles.buttonText}>Log in</Text>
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
    container: { flex: 1, backgroundColor: '#8B75F3', position: 'relative' },
    content: { flex: 1, padding: 30, justifyContent: 'space-between', zIndex: 10, paddingBottom: 40, paddingTop: 40 },
    headerContainer: { position: 'relative' },
    title: { fontSize: 48, fontWeight: '900', color: '#FFFFFF', lineHeight: 48, letterSpacing: -1 },
    formContainer: { gap: 15 },
    input: { height: 60, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 20, fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
    button: { backgroundColor: '#FFFFFF', height: 65, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
    buttonText: { color: '#000000', fontSize: 18, fontWeight: '900', letterSpacing: -0.5 },
    linkButton: { alignItems: 'center', marginTop: 10 },
    linkText: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '800' }
});
