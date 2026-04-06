import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert, Clipboard } from 'react-native';
import useAuthStore from '../store/useAuthStore';

export default function ReferralScreen({ navigation }: any) {
    const { user } = useAuthStore();

    const _mockCode = `USER-${user?.id?.substring(0,6).toUpperCase() || 'CODE'}`;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Referrals</Text>
            </View>

            <View style={styles.codeCard}>
                <Text style={styles.desc}>Invite friends and earn bonus points when they complete their first task.</Text>
                <View style={styles.codeBox}>
                    <Text style={styles.codeTxt}>{_mockCode}</Text>
                </View>
                <TouchableOpacity style={styles.copyBtn} onPress={() => { Alert.alert('Copied!', 'Referral code copied to clipboard'); }}>
                    <Text style={styles.copyBtnTxt}>Copy Code</Text>
                </TouchableOpacity>
            </View>
            
            <View style={styles.perkList}>
                 <Text style={styles.perkLine}>✅ Earn 50 points per active user</Text>
                 <Text style={styles.perkLine}>✅ Unlimited friend invites</Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#070A11' },
    header: { padding: 20 },

    title: { fontSize: 44, fontWeight: '900', color: '#FFF' },
    codeCard: { backgroundColor: '#BE84F5', marginHorizontal: 20, borderRadius: 24, padding: 30, alignItems: 'center' },
    desc: { color: 'rgba(0,0,0,0.7)', fontSize: 15, fontWeight: '600', textAlign: 'center', marginBottom: 20 },
    codeBox: { backgroundColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 12, marginBottom: 20 },
    codeTxt: { color: '#000', fontSize: 24, fontWeight: '900', letterSpacing: 2 },
    copyBtn: { backgroundColor: '#000', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 20 },
    copyBtnTxt: { color: '#FFF', fontWeight: '800', fontSize: 16 },
    perkList: { padding: 30, gap: 15 },
    perkLine: { color: '#FFF', fontSize: 18, fontWeight: '600' }
});
