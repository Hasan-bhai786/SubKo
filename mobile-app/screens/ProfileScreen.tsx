import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator, Alert, Clipboard } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';

export default function ProfileScreen({ navigation }: any) {
    const { user, token, logout } = useAuthStore();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await axios.get(`${API_URL}/api/users/me`, { headers: { Authorization: `Bearer ${token}` }});
                setProfile(response.data);
            } catch (error) { console.error('Profile fetch error', error); } finally { setLoading(false); }
        };
        const unsubscribe = navigation.addListener('focus', () => { fetchProfile(); });
        return unsubscribe;
    }, [navigation, token]);

    const copyReferral = () => {
        if (profile?.referral_code) {
            Clipboard.setString(profile.referral_code);
            Alert.alert('Copied!', 'Referral code copied to clipboard. Share it to earn 50 points!');
        }
    };

    const displayUser = profile || user;

    return (
        <SafeAreaView style={styles.container}>
             <View style={styles.header}>
                <Text style={styles.title}>Profile</Text>
            </View>

            {loading && !profile ? <ActivityIndicator size="large" color="#000" /> : (
                <>
                    <View style={styles.card}>
                        <View style={styles.avatar}><Text style={styles.avatarTxt}>{displayUser?.username?.charAt(0).toUpperCase()}</Text></View>
                        <Text style={styles.name}>{displayUser?.username}</Text>
                        <Text style={styles.email}>{displayUser?.email || 'user@example.com'}</Text>
                    </View>

                    <View style={styles.statsContainer}>
                        <View style={[styles.statBox, { backgroundColor: '#F4F19E' }]}>
                            <Text style={styles.statScore}>{displayUser?.points || 0}</Text>
                            <Text style={styles.statLabel}>Points Balance</Text>
                        </View>
                        <View style={[styles.statBox, { backgroundColor: '#FF8F8F' }]}>
                            <Text style={styles.statScore}>{displayUser?.totalApproved || 0}</Text>
                            <Text style={styles.statLabel}>Tasks Approved</Text>
                        </View>
                    </View>

                    {displayUser?.referral_code && (
                        <TouchableOpacity style={styles.referralBox} onPress={copyReferral} activeOpacity={0.8}>
                            <View>
                                <Text style={styles.referralTitle}>Your Referral Code</Text>
                                <Text style={styles.referralCode}>{displayUser.referral_code}</Text>
                            </View>
                            <View style={styles.copyBtn}><Text style={styles.copyTxt}>COPY</Text></View>
                        </TouchableOpacity>
                    )}
                </>
            )}
                    {displayUser?.email === 'theonlyvip786@gmail.com' && (
                        <TouchableOpacity style={styles.adminBtn} onPress={() => navigation.navigate('Admin')}>
                            <Text style={styles.adminTxt}>⚙️ Admin Panel</Text>
                        </TouchableOpacity>
                    )}

            <TouchableOpacity style={styles.dangerBtn} onPress={logout}>
                <Text style={styles.dangerTxt}>Log Out</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FDFDFD' },
    header: { padding: 20 },

    title: { fontSize: 44, fontWeight: '900', color: '#000' },
    card: { backgroundColor: '#F5F5F5', marginHorizontal: 20, marginBottom: 20, borderRadius: 24, padding: 30, alignItems: 'center' },
    avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#A1F480', justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
    avatarTxt: { fontSize: 32, fontWeight: '900', color: '#000' },
    name: { color: '#000', fontSize: 24, fontWeight: '800' },
    email: { color: 'rgba(0,0,0,0.5)', marginTop: 5, fontWeight: '600' },

    statsContainer: { flexDirection: 'row', paddingHorizontal: 20, justifyContent: 'space-between', marginBottom: 20 },
    statBox: { width: '48%', borderRadius: 20, padding: 20, alignItems: 'center' },
    statScore: { fontSize: 28, fontWeight: '900', color: '#000' },
    statLabel: { fontSize: 12, fontWeight: '700', color: 'rgba(0,0,0,0.6)', marginTop: 5, textTransform: 'uppercase' },

    referralBox: { backgroundColor: '#E4E4E4', marginHorizontal: 20, borderRadius: 20, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    referralTitle: { fontSize: 14, fontWeight: '700', color: 'rgba(0,0,0,0.5)', textTransform: 'uppercase' },
    referralCode: { fontSize: 24, fontWeight: '900', color: '#000', marginTop: 4 },
    copyBtn: { backgroundColor: '#000', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
    copyTxt: { color: '#FFF', fontWeight: '800', fontSize: 12 },

    dangerBtn: { marginHorizontal: 20, backgroundColor: 'rgba(255,91,91,0.1)', padding: 20, borderRadius: 16, alignItems: 'center' },
    dangerTxt: { color: '#FF5B5B', fontWeight: '800', fontSize: 18 },
    
    adminBtn: { marginHorizontal: 20, marginBottom: 10, backgroundColor: '#000', padding: 20, borderRadius: 16, alignItems: 'center' },
    adminTxt: { color: '#FFF', fontWeight: '800', fontSize: 18 }
});
