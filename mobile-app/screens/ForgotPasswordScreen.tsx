import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import { supabase } from '../lib/supabase';

export default function ForgotPasswordScreen({ navigation }: any) {
    const [email, setEmail] = useState('');
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    const handleReset = async () => {
        if (!email.trim()) {
            Alert.alert('Error', 'Please enter your email address.');
            return;
        }
        setSending(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                redirectTo: Platform.OS === 'web' ? window.location.origin : undefined,
            });
            if (error) throw error;
            setSent(true);
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to send reset email.');
        } finally {
            setSending(false);
        }
    };

    if (sent) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.content}>
                    <View style={styles.headerContainer}>
                        <Text style={styles.title}>Check{'\n'}your email.</Text>
                    </View>
                    <View style={styles.formContainer}>
                        <Text style={styles.description}>
                            We sent a password reset link to{'\n'}
                            <Text style={styles.emailHighlight}>{email}</Text>
                        </Text>
                        <Text style={styles.hint}>
                            Click the link in the email to set a new password. You can close this screen.
                        </Text>
                        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Login')} activeOpacity={0.9}>
                            <Text style={styles.buttonText}>Back to Login</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView style={styles.content} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <View style={styles.headerContainer}>
                    <Text style={styles.title}>Reset{'\n'}password.</Text>
                </View>

                <View style={styles.formContainer}>
                    <Text style={styles.description}>
                        Enter the email address associated with your account and we'll send you a link to reset your password.
                    </Text>
                    <TextInput
                        style={[styles.input, Platform.OS === 'web' && { border: 'none', outline: 'none', boxShadow: 'none' } as any]}
                        placeholderTextColor="rgba(255,255,255,0.7)"
                        placeholder="Email Address"
                        value={email}
                        onChangeText={setEmail}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        editable={!sending}
                    />
                    <TouchableOpacity style={[styles.button, sending && { opacity: 0.7 }]} onPress={handleReset} activeOpacity={0.9} disabled={sending}>
                        <Text style={styles.buttonText}>{sending ? 'Sending...' : 'Send Reset Link'}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Login')}>
                        <Text style={styles.linkText}>Back to Login</Text>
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
    description: { color: 'rgba(255,255,255,0.85)', fontSize: 16, fontWeight: '600', lineHeight: 24, marginBottom: 5 },
    emailHighlight: { fontWeight: '900', color: '#FFFFFF' },
    hint: { color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: '500', lineHeight: 20 },
    input: { height: 60, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 20, fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
    button: { backgroundColor: '#FFFFFF', height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
    buttonText: { color: '#000000', fontSize: 17, fontWeight: '700' },
    linkButton: { alignItems: 'center', marginTop: 10 },
    linkText: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '800' },
});
