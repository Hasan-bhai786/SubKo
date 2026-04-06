import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import axios from 'axios';
import { API_URL } from '../config';



export default function SignUpScreen({ navigation }: any) {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [referralCode, setReferralCode] = useState('');


    const handleSignup = async () => {
        if (!username || !email || !password) {
            Alert.alert('Missing Info', 'Please fill in all fields.');
            return;
        }
        console.log('Sending signup request to:', `${API_URL}/api/auth/register`);
        try {
            await axios.post(`${API_URL}/api/auth/register`, { 
                username, 
                email, 
                password, 
                referral_code_input: referralCode 
            });
            
            const successMsg = 'Account created! Please log in.';
            if (Platform.OS === 'web') {
                window.alert(successMsg);
                navigation.navigate('Login');
            } else {
                Alert.alert('Success', successMsg, [
                    { text: 'OK', onPress: () => navigation.navigate('Login') }
                ]);
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error('Signup error:', errorMsg);
            if (Platform.OS === 'web') {
                window.alert('Sign Up Failed: ' + errorMsg);
            } else {
                Alert.alert('Sign Up Failed', errorMsg);
            }
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView style={styles.content} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <View style={styles.headerContainer}>

                    <Text style={styles.title}>Create{'\n'}Account.</Text>
                </View>
                
                <View style={styles.formContainer}>
                    <TextInput style={styles.input} placeholderTextColor="rgba(255,255,255,0.7)" placeholder="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
                    <TextInput style={styles.input} placeholderTextColor="rgba(255,255,255,0.7)" placeholder="Email Address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                    <TextInput style={styles.input} placeholderTextColor="rgba(255,255,255,0.7)" placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
                    <TextInput style={styles.input} placeholderTextColor="rgba(255,255,255,0.7)" placeholder="Referral Code (Optional)" value={referralCode} onChangeText={setReferralCode} autoCapitalize="characters" />

                    <TouchableOpacity style={styles.button} onPress={handleSignup} activeOpacity={0.9}>
                        <Text style={styles.buttonText}>Sign Up</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.linkButton} 
                        onPress={() => navigation.navigate('Login')}
                    >
                        <Text style={styles.linkText}>Already have an account? Log in</Text>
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
