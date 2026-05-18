import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert, Clipboard, ActivityIndicator } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';

export default function ReferralScreen({ navigation }: any) {
    const { token, user } = useAuthStore();
    const [referralCode, setReferralCode] = useState(user?.referral_code || '');
    const [loading, setLoading] = useState(!user?.referral_code);
    const [stats, setStats] = useState<any>(null);

    useEffect(() => {
        if (!referralCode) {
            axios.get(`${API_URL}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => setReferralCode(res.data.referral_code))
                .catch(() => {})
                .finally(() => setLoading(false));
        }
        // Fetch referral stats
        axios.get(`${API_URL}/api/referrals/stats`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => setStats(res.data))
            .catch(() => {});
    }, []);

    const copyCode = () => {
        if (referralCode) {
            Clipboard.setString(referralCode);
            Alert.alert('Copied!', 'Referral code copied to clipboard');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Referrals</Text>
            </View>

            <View style={styles.codeCard}>
                <Text style={styles.desc}>Invite friends and earn bonus points when they complete their first task.</Text>
                <View style={styles.codeBox}>
                    {loading ? (
                        <ActivityIndicator color="#000" />
                    ) : (
                        <Text style={styles.codeTxt}>{referralCode || 'No code available'}</Text>
                    )}
                </View>
                <TouchableOpacity style={styles.copyBtn} onPress={copyCode}>
                    <Text style={styles.copyBtnTxt}>Copy Code</Text>
                </TouchableOpacity>
            </View>

            {stats && (
                <View style={styles.statsRow}>
                    <View style={styles.statBox}>
                        <Text style={styles.statNum}>{stats.totalReferrals}</Text>
                        <Text style={styles.statLabel}>Total Referrals</Text>
                    </View>
                    <View style={styles.statBox}>
                        <Text style={styles.statNum}>{stats.rewardedReferrals}</Text>
                        <Text style={styles.statLabel}>Earned</Text>
                    </View>
                    <View style={styles.statBox}>
                        <Text style={styles.statNum}>{stats.totalEarnings}</Text>
                        <Text style={styles.statLabel}>Points Earned</Text>
                    </View>
                </View>
            )}

            <View style={styles.perkList}>
                 <Text style={styles.perkLine}>Earn 50 points per active user</Text>
                 <Text style={styles.perkLine}>Unlimited friend invites</Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FDFDFD' },
    header: { padding: 20 },

    title: { fontSize: 44, fontWeight: '900', color: '#000' },
    codeCard: { backgroundColor: '#BE84F5', marginHorizontal: 20, borderRadius: 24, padding: 30, alignItems: 'center' },
    desc: { color: 'rgba(0,0,0,0.7)', fontSize: 15, fontWeight: '600', textAlign: 'center', marginBottom: 20 },
    codeBox: { backgroundColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 12, marginBottom: 20 },
    codeTxt: { color: '#000', fontSize: 24, fontWeight: '900', letterSpacing: 2 },
    copyBtn: { backgroundColor: '#000', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 20 },
    copyBtnTxt: { color: '#FFF', fontWeight: '800', fontSize: 16 },

    statsRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 20, gap: 10 },
    statBox: { flex: 1, backgroundColor: '#F5F5F5', borderRadius: 16, padding: 16, alignItems: 'center' },
    statNum: { fontSize: 24, fontWeight: '900', color: '#000' },
    statLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(0,0,0,0.5)', marginTop: 4, textTransform: 'uppercase' },

    perkList: { padding: 30, gap: 15 },
    perkLine: { color: 'rgba(0,0,0,0.6)', fontSize: 18, fontWeight: '600' }
});
