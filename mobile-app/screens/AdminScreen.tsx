import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Linking } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';

export default function AdminScreen({ navigation }: any) {
    const { token, logout } = useAuthStore();
    const [tab, setTab] = useState<'submissions' | 'promotions' | 'payments' | 'credit'>('submissions');
    const [loading, setLoading] = useState(false);

    // Submissions
    const [submissions, setSubmissions] = useState<any[]>([]);
    
    // Promotions
    const [promotions, setPromotions] = useState<any[]>([]);

    // Payments
    const [payments, setPayments] = useState<any[]>([]);

    // Credit logic
    const PRESETS = [49, 100, 200, 500, 1000];
    const [query, setQuery] = useState('');
    const [users, setUsers] = useState<any[]>([]);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('Payment received');

    useEffect(() => {
        if (tab === 'submissions') fetchSubmissions();
        if (tab === 'promotions') fetchPromotions();
        if (tab === 'payments') fetchPayments();
    }, [tab]);

    const fetchSubmissions = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/submissions/pending`, { headers: { Authorization: `Bearer ${token}` }});
            setSubmissions(res.data);
        } catch (e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
        finally { setLoading(false); }
    };

    const fetchPromotions = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/promotions/pending`, { headers: { Authorization: `Bearer ${token}` }});
            setPromotions(res.data);
        } catch (e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
        finally { setLoading(false); }
    };

    const fetchPayments = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/payments/pending`, { headers: { Authorization: `Bearer ${token}` }});
            setPayments(res.data);
        } catch (e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
        finally { setLoading(false); }
    };

    const approvePayment = async (id: string) => {
        try {
            await axios.post(`${API_URL}/api/admin/payments/${id}/approve`, {}, { headers: { Authorization: `Bearer ${token}` }});
            setPayments(prev => prev.filter(p => p.id !== id));
            Alert.alert('Success', 'Payment approved and coins credited!');
        } catch(e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
    };

    const rejectPayment = async (id: string) => {
        Alert.alert('Reject Payment', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Reject', style: 'destructive', onPress: async () => {
                try {
                    await axios.post(`${API_URL}/api/admin/payments/${id}/reject`, {}, { headers: { Authorization: `Bearer ${token}` }});
                    setPayments(prev => prev.filter(p => p.id !== id));
                    Alert.alert('Rejected', 'Payment request rejected.');
                } catch(e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
            }},
        ]);
    };

    const rejectSubmission = async (id: string) => {
        Alert.alert('Reject Submission', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Reject', style: 'destructive', onPress: async () => {
                try {
                    await axios.post(`${API_URL}/api/admin/submissions/${id}/reject`, {}, { headers: { Authorization: `Bearer ${token}` }});
                    setSubmissions(prev => prev.filter(s => s.id !== id));
                    Alert.alert('Rejected', 'Submission rejected.');
                } catch(e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
            }},
        ]);
    };

    const approveSubmission = async (id: string) => {
        try {
            await axios.post(`${API_URL}/api/admin/submissions/${id}/approve`, {}, { headers: { Authorization: `Bearer ${token}` }});
            setSubmissions(prev => prev.filter(s => s.id !== id));
            Alert.alert('Success', 'Submission approved and points credited!');
        } catch(e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
    };

    const approvePromotion = async (id: string) => {
        try {
            await axios.post(`${API_URL}/api/admin/promotions/${id}/approve`, {}, { headers: { Authorization: `Bearer ${token}` }});
            setPromotions(prev => prev.filter(p => p.id !== id));
            Alert.alert('Success', 'Promotion approved! Task created.');
        } catch(e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
    };

    const rejectPromotion = async (id: string) => {
        try {
            await axios.post(`${API_URL}/api/admin/promotions/${id}/reject`, {}, { headers: { Authorization: `Bearer ${token}` }});
            setPromotions(prev => prev.filter(p => p.id !== id));
            Alert.alert('Rejected', 'Promotion rejected. 49 points refunded.');
        } catch(e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
    };

    const searchUsers = async () => {
        if (query.length < 2) return;
        setLoading(true); setUsers([]); setSelectedUser(null);
        try {
            const res = await axios.get(`${API_URL}/api/admin/users/search?q=${encodeURIComponent(query)}`, { headers: { Authorization: `Bearer ${token}` }});
            setUsers(res.data);
            if (res.data.length === 0) Alert.alert('No Results', 'No users found.');
        } catch (e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
        finally { setLoading(false); }
    };

    const creditUser = async () => {
        if (!selectedUser || !amount) return;
        setLoading(true);
        try {
            const res = await axios.post(`${API_URL}/api/admin/users/credit`, {
                userId: selectedUser.id,
                amount: parseInt(amount),
                description: note
            }, { headers: { Authorization: `Bearer ${token}` }});
            
            Alert.alert('Success', res.data.message);
            setSelectedUser({ ...selectedUser, points: res.data.newBalance });
            setAmount('');
        } catch (e: any) { Alert.alert('Error', e.response?.data?.error || e.message); }
        finally { setLoading(false); }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => {
                    Alert.alert('Logout', 'Are you sure?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Logout', style: 'destructive', onPress: () => logout() },
                    ]);
                }} style={styles.backBtn}><Text style={styles.backTxt}>Logout</Text></TouchableOpacity>
                <Text style={styles.title}>Admin Panel</Text>
            </View>

            <View style={styles.tabs}>
                <TouchableOpacity onPress={() => setTab('submissions')} style={[styles.tab, tab === 'submissions' && styles.tabActive]}>
                    <Text style={[styles.tabTxt, tab === 'submissions' && styles.tabTxtActive]}>Tasks</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setTab('promotions')} style={[styles.tab, tab === 'promotions' && styles.tabActive]}>
                    <Text style={[styles.tabTxt, tab === 'promotions' && styles.tabTxtActive]}>Promos</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setTab('payments')} style={[styles.tab, tab === 'payments' && styles.tabActive]}>
                    <Text style={[styles.tabTxt, tab === 'payments' && styles.tabTxtActive]}>Payments</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setTab('credit')} style={[styles.tab, tab === 'credit' && styles.tabActive]}>
                    <Text style={[styles.tabTxt, tab === 'credit' && styles.tabTxtActive]}>Credit</Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scroll}>
                {loading && <ActivityIndicator color="#000" size="large" style={{ margin: 20 }} />}

                {/* SUBMISSIONS TAB */}
                {tab === 'submissions' && !loading && (
                    <>
                        {submissions.length === 0 ? <Text style={styles.empty}>No pending tasks.</Text> : null}
                        {submissions.map(sub => (
                            <View key={sub.id} style={styles.card}>
                                <Text style={styles.cardTitle}>Task: {sub.tasks?.title || sub.task_id}</Text>
                                <Text style={styles.cardSub}>User: {sub.users?.username || sub.user_id}</Text>
                                {sub.image_hash ? <Text style={styles.hashText}>Hash: {sub.image_hash.substring(0, 24)}...</Text> : null}
                                <TouchableOpacity onPress={() => Linking.openURL(sub.screenshot_url).catch(() => Alert.alert('Error', 'Could not open screenshot.'))} style={styles.linkBtn}>
                                    <Text style={styles.linkTxt}>View Screenshot 📸</Text>
                                </TouchableOpacity>
                                <View style={{ flexDirection: 'row', gap: 10, marginTop: 15 }}>
                                    <TouchableOpacity style={[styles.approveBtn, {flex: 1}]} onPress={() => approveSubmission(sub.id)}>
                                        <Text style={styles.btnTxt}>✓ Approve</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.rejectBtn, {flex: 1}]} onPress={() => rejectSubmission(sub.id)}>
                                        <Text style={styles.btnTxt}>✗ Reject</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </>
                )}

                {/* PROMOTIONS TAB */}
                {tab === 'promotions' && !loading && (
                    <>
                        {promotions.length === 0 ? <Text style={styles.empty}>No pending promotions.</Text> : null}
                        {promotions.map(promo => (
                            <View key={promo.id} style={styles.card}>
                                <Text style={styles.cardTitle}>{promo.title}</Text>
                                <Text style={styles.cardSub}>User: @{promo.users?.username}</Text>
                                <Text selectable style={styles.cardSub}>URL: {promo.video_url}</Text>
                                
                                <View style={styles.mcqBox}>
                                    <Text style={styles.mcqQ}>Q: {promo.mcq_question}</Text>
                                    {(promo.mcq_options || []).map((opt: string, i: number) => (
                                        <Text key={i} style={[styles.mcqOpt, opt === promo.mcq_answer && styles.mcqOptCorrect]}>
                                            {String.fromCharCode(65+i)}. {opt} {opt === promo.mcq_answer ? '✓' : ''}
                                        </Text>
                                    ))}
                                </View>

                                <View style={{ flexDirection: 'row', gap: 10, marginTop: 15 }}>
                                    <TouchableOpacity style={[styles.approveBtn, {flex: 1}]} onPress={() => approvePromotion(promo.id)}>
                                        <Text style={styles.btnTxt}>✓ Approve</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.rejectBtn, {flex: 1}]} onPress={() => rejectPromotion(promo.id)}>
                                        <Text style={styles.btnTxt}>✗ Reject (Refund 49)</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </>
                )}

                {/* PAYMENTS TAB */}
                {tab === 'payments' && !loading && (
                    <>
                        {payments.length === 0 ? <Text style={styles.empty}>No pending payments.</Text> : null}
                        {payments.map(payment => (
                            <View key={payment.id} style={styles.card}>
                                <Text style={styles.cardTitle}>Payment Request</Text>
                                <Text style={styles.cardSub}>User: @{payment.users?.username}</Text>
                                <Text style={styles.cardSub}>Email: {payment.users?.email}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginBottom: 8 }}>
                                    <View style={styles.amountBadge}>
                                        <Text style={styles.amountText}>{payment.amount} pts</Text>
                                    </View>
                                    <Text style={styles.cardSub}>Submitted: {new Date(payment.created_at).toLocaleDateString()}</Text>
                                </View>
                                {payment.utr_number ? (
                                    <Text style={styles.cardSub}>UTR: {payment.utr_number}</Text>
                                ) : null}
                                {payment.screenshot_url ? (
                                    <TouchableOpacity onPress={() => Linking.openURL(payment.screenshot_url).catch(() => Alert.alert('Error', 'Could not open screenshot.'))} style={styles.linkBtn}>
                                        <Text style={styles.linkTxt}>View Payment Screenshot</Text>
                                    </TouchableOpacity>
                                ) : null}
                                <View style={{ flexDirection: 'row', gap: 10, marginTop: 15 }}>
                                    <TouchableOpacity style={[styles.approveBtn, {flex: 1}]} onPress={() => approvePayment(payment.id)}>
                                        <Text style={styles.btnTxt}>Approve</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.rejectBtn, {flex: 1}]} onPress={() => rejectPayment(payment.id)}>
                                        <Text style={styles.btnTxt}>Reject</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </>
                )}

                {/* CREDIT TAB */}
                {tab === 'credit' && (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Manual SubKo Coin Credit</Text>
                        
                        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20, marginTop: 10 }}>
                            <TextInput 
                                style={[styles.input, { flex: 1, marginBottom: 0 }]} 
                                placeholder="Search email or username" 
                                value={query} 
                                onChangeText={setQuery} 
                            />
                            <TouchableOpacity style={styles.searchBtn} onPress={searchUsers}>
                                <Text style={styles.btnTxt}>Search</Text>
                            </TouchableOpacity>
                        </View>

                        {users.length > 0 && !selectedUser && users.map(u => (
                            <TouchableOpacity key={u.id} style={styles.userRow} onPress={() => { setSelectedUser(u); setUsers([]); }}>
                                <View>
                                    <Text style={styles.username}>@{u.username}</Text>
                                    <Text style={styles.email}>{u.email}</Text>
                                </View>
                                <Text style={styles.points}>{u.points} 🪙</Text>
                            </TouchableOpacity>
                        ))}

                        {selectedUser && (
                            <View style={styles.selectedBox}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
                                    <View>
                                        <Text style={styles.username}>@{selectedUser.username}</Text>
                                        <Text style={styles.email}>{selectedUser.email}</Text>
                                    </View>
                                    <Text style={styles.points}>{selectedUser.points} 🪙</Text>
                                </View>

                                <TextInput
                                    style={styles.input}
                                    placeholder="Amount (e.g. 100)"
                                    keyboardType="numeric"
                                    value={amount}
                                    onChangeText={setAmount}
                                />
                                <View style={styles.presetsRow}>
                                    {PRESETS.map(p => (
                                        <TouchableOpacity key={p} style={styles.presetBtn} onPress={() => setAmount(String(p))}>
                                            <Text style={styles.presetTxt}>+{p}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <TextInput 
                                    style={styles.input} 
                                    placeholder="Note" 
                                    value={note} 
                                    onChangeText={setNote} 
                                />

                                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                                    <TouchableOpacity style={[styles.rejectBtn, {flex: 1}]} onPress={() => { setSelectedUser(null); setQuery(''); }}>
                                        <Text style={styles.btnTxt}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.approveBtn, {flex: 2}]} onPress={creditUser}>
                                        <Text style={styles.btnTxt}>Add {amount || '0'} 🪙</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </View>
                )}

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FDFDFD' },
    header: { padding: 20, flexDirection: 'row', alignItems: 'center', gap: 15 },
    backBtn: { backgroundColor: '#F0F0F0', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 12 },
    backTxt: { fontWeight: '800', fontSize: 14 },
    title: { fontSize: 24, fontWeight: '900', color: '#000' },

    tabs: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 10, gap: 10 },
    tab: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#F5F5F5' },
    tabActive: { backgroundColor: '#8B75F3' },
    tabTxt: { fontWeight: '800', color: '#888' },
    tabTxtActive: { color: '#FFF' },

    scroll: { padding: 20, paddingBottom: 100 },
    empty: { color: '#888', fontWeight: 'bold', textAlign: 'center', marginTop: 40 },

    card: { backgroundColor: '#FFF', padding: 20, borderRadius: 16, marginBottom: 15, borderWidth: 1, borderColor: '#EEE' },
    cardTitle: { fontSize: 18, fontWeight: '900', marginBottom: 5 },
    cardSub: { color: '#555', fontSize: 14, marginBottom: 5 },
    
    mcqBox: { backgroundColor: '#F9F9F9', padding: 15, borderRadius: 12, marginTop: 10 },
    mcqQ: { fontWeight: '800', marginBottom: 10 },
    mcqOpt: { padding: 8, backgroundColor: '#FFF', borderRadius: 8, marginBottom: 5, borderWidth: 1, borderColor: '#EEE' },
    mcqOptCorrect: { backgroundColor: '#EDFCE5', borderColor: '#A1F480', fontWeight: 'bold', color: '#1a7a00' },

    hashText: { color: '#999', fontSize: 11, fontFamily: Platform.OS === 'web' ? 'monospace' : 'monospace', marginBottom: 8 },

    linkBtn: { padding: 10, backgroundColor: '#EDE9FF', borderRadius: 8, marginTop: 10, alignItems: 'center' },
    linkTxt: { color: '#8B75F3', fontWeight: 'bold' },

    approveBtn: { backgroundColor: '#A1F480', padding: 15, borderRadius: 12, marginTop: 15, alignItems: 'center' },
    rejectBtn: { backgroundColor: '#FF8F8F', padding: 15, borderRadius: 12, marginTop: 15, alignItems: 'center' },
    btnTxt: { fontWeight: '900', fontSize: 16 },

    input: { backgroundColor: '#F5F5F5', borderRadius: 12, padding: 15, fontSize: 16, fontWeight: '600', marginBottom: 10, borderWidth: 1, borderColor: '#EEE' },
    searchBtn: { backgroundColor: '#8B75F3', paddingHorizontal: 20, justifyContent: 'center', borderRadius: 12 },
    
    userRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: '#F9F9F9', borderRadius: 12, marginBottom: 10 },
    username: { fontWeight: '900', fontSize: 16 },
    email: { color: '#666', fontSize: 12 },
    points: { fontWeight: '900', fontSize: 18, color: '#8B75F3' },
    selectedBox: { backgroundColor: '#F5F0FF', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#D4C6FF' },
    amountBadge: { backgroundColor: '#8B75F3', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 12 },
    amountText: { color: '#FFF', fontWeight: '900', fontSize: 18 },
    presetsRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
    presetBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'rgba(139,117,243,0.12)', borderWidth: 1, borderColor: 'rgba(139,117,243,0.25)' },
    presetTxt: { fontWeight: '800', color: '#8B75F3', fontSize: 13 }
});
