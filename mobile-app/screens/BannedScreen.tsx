import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import useAuthStore from '../store/useAuthStore';

export default function BannedScreen() {
    const { logout } = useAuthStore();

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <Text style={styles.icon}>🛑</Text>
                <Text style={styles.title}>Account Banned</Text>
                <Text style={styles.desc}>This device or account has been restricted due to violations of our community guidelines or anti-cheat policies.</Text>
                
                <TouchableOpacity style={styles.btn} onPress={logout}>
                    <Text style={styles.btnTxt}>Logout & Exit</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#070A11', justifyContent: 'center', alignItems: 'center' },
    content: { padding: 30, alignItems: 'center' },
    icon: { fontSize: 64, marginBottom: 20 },
    title: { fontSize: 32, fontWeight: '900', color: '#FF5B5B', marginBottom: 10 },
    desc: { color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontSize: 16, lineHeight: 24 },
    btn: { marginTop: 40, backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 20 },
    btnTxt: { color: '#FFF', fontWeight: 'bold' }
});
