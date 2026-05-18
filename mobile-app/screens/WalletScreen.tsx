import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image, TextInput, Linking, Platform } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import * as ImagePicker from 'expo-image-picker';

const UPI_ID = '8955833538@axl'; // Updated UPI ID
const UPI_NAME = 'SubKo Admin';
const WALLET_STYLES = {
    primary: '#8B75F3',
    secondary: '#A1F480',
    background: '#FDFDFD',
    card: '#F5F5F5'
};

export default function WalletScreen({ navigation }: any) {
    const { token, user, updateUser } = useAuthStore();
    const [transactions, setTransactions] = useState([]);
    const [fetching, setFetching] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [purchaseAmount, setPurchaseAmount] = useState('100');
    const [utrNumber, setUtrNumber] = useState('');

    // UPI URL for payment
    const upiUrl = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${purchaseAmount}&cu=INR`;

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            fetchTransactions();
            // Refresh user balance
            axios.get(`${API_URL}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => updateUser({ points: res.data.points }))
                .catch(() => {});
        });
        return unsubscribe;
    }, [navigation, token]);

    const fetchTransactions = async () => {
        try {
            const response = await axios.get(`${API_URL}/api/transactions`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTransactions(response.data);
        } catch (error) {
            console.error('Failed to fetch transactions', error);
        } finally {
            setFetching(false);
        }
    };

    const handlePayViaApp = async () => {
        if (Platform.OS === 'web') {
            Alert.alert("Payment on Web", "UPI payment apps only work on mobile devices. Please scan the QR code or use your phone to pay.");
            return;
        }
        try {
            const supported = await Linking.canOpenURL(upiUrl);
            if (supported) {
                await Linking.openURL(upiUrl);
            } else {
                Alert.alert("Not Supported", "No UPI apps installed on this device. Please scan the QR code instead.");
            }
        } catch (error) {
            Alert.alert("Error", "Unable to open UPI payment app.");
        }
    }

    const handleDownloadQR = () => {
        if (Platform.OS === 'web') {
            const link = document.createElement('a');
            link.href = '/upi-qr.jpg';
            link.download = 'upi-qr-code.jpg';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else {
            Alert.alert("Download QR", "QR code saved to your gallery.");
        }
    }

    const handleManualPayment = async () => {
        if (parseInt(purchaseAmount) < 50) {
            Alert.alert("Minimum Amount", "Minimum purchase is 50 coins.");
            return;
        }

        try {
            const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (permissionResult.granted === false) {
                Alert.alert("Permission Required", "You need to allow access to your photos to upload payment proof.");
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 0.7,
                base64: true
            });

            if (!result.canceled) {
                setUploading(true);
                const base64Img = `data:image/jpg;base64,${result.assets[0].base64}`;
                
                await axios.post(`${API_URL}/api/payments/manual`, {
                    screenshot: base64Img,
                    amount: parseInt(purchaseAmount),
                    utr_number: utrNumber || undefined
                }, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                Alert.alert("Request Submitted", "Your payment proof has been sent to admin. Points will be credited within 2-4 hours after verification.");
                setUtrNumber('');
                fetchTransactions();
            }
        } catch (error: any) {
            Alert.alert("Error", error.response?.data?.error || "Failed to upload payment proof.");
        } finally {
            setUploading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Wallet</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.balanceCard}>
                    <Text style={styles.balanceLabel}>Current Balance</Text>
                    <Text style={styles.balanceValue}>{user?.points || 0} 🪙</Text>
                    
                    <View style={styles.qrContainer}>
                        <View style={styles.qrHeader}>
                            <Text style={styles.qrTitle}>Buy Coins</Text>
                            <Text style={styles.qrSubtitle}>1 Coin = ₹1</Text>
                        </View>
                        
                        <View style={styles.amountSelector}>
                            <Text style={styles.amountLabel}>Enter Amount</Text>
                            <View style={styles.inputContainer}>
                                <Text style={styles.currencySymbol}>₹</Text>
                                <TextInput 
                                    style={[styles.amountInput, Platform.OS === 'web' && { border: 'none', outline: 'none', boxShadow: 'none' } as any]}
                                    value={purchaseAmount}
                                    onChangeText={(text) => {
                                        const numericValue = text.replace(/[^0-9]/g, '');
                                        setPurchaseAmount(numericValue);
                                    }}
                                    keyboardType="numeric"
                                    placeholder="100"
                                    placeholderTextColor="#999"
                                />
                            </View>
                        </View>

                        <View style={styles.qrWrapper}>
                            <View style={styles.qrTouchable}>
                                <Image source={require('../assets/upi-qr.jpg')} style={styles.qrImage} />
                            </View>
                            <TouchableOpacity style={styles.downloadBtn} onPress={handleDownloadQR}>
                                <Text style={styles.downloadBtnTxt}>Download QR</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.upiBadge}>
                            <Text style={styles.upiLabel}>UPI ID</Text>
                            <Text style={styles.upiText}>{UPI_ID}</Text>
                        </View>

                        <TouchableOpacity style={styles.payAppBtn} onPress={handlePayViaApp}>
                            <Text style={styles.payAppTxt}>Pay ₹{purchaseAmount || 0}</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.proofSection}>
                        <Text style={styles.proofTitle}>After Payment, Upload Proof</Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={[styles.amountInput, Platform.OS === 'web' && { border: 'none', outline: 'none', boxShadow: 'none' } as any]}
                                value={utrNumber}
                                onChangeText={setUtrNumber}
                                placeholder="UTR / Transaction ID (optional)"
                                placeholderTextColor="#999"
                            />
                        </View>
                        <TouchableOpacity 
                            style={[styles.buyBtn, uploading && { opacity: 0.7 }]} 
                            onPress={handleManualPayment}
                            disabled={uploading}
                        >
                            {uploading ? (
                                <ActivityIndicator color="#000" />
                            ) : (
                                <Text style={styles.buyBtnTxt}>Upload Screenshot</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.historyContainer}>
                <Text style={styles.historyTitle}>Recent Transactions</Text>
                    {fetching ? <ActivityIndicator color="#000" /> : (
                        <View>
                            {transactions.length === 0 ? (
                                <Text style={styles.emptyTxt}>No transactions yet.</Text>
                            ) : (
                                transactions.map((tx: any) => (
                                    <View key={tx.id} style={styles.txRow}>
                                        <View>
                                            <Text style={styles.txType}>{tx.type.toUpperCase()}</Text>
                                            <Text style={styles.txDesc}>{tx.description}</Text>
                                        </View>
                                        <Text style={[styles.txAmount, { color: tx.amount > 0 ? '#98CFA9' : '#FF5B5B' }]}>
                                            {tx.amount > 0 ? '+' : ''}{tx.amount}
                                        </Text>
                                    </View>
                                ))
                            )}
                        </View>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FDFDFD' },
    header: { padding: 20, paddingBottom: 10 },

    title: { fontSize: 36, fontWeight: '900', color: '#000' },
    balanceCard: { backgroundColor: '#8B75F3', margin: 20, borderRadius: 24, padding: 30, alignItems: 'center', shadowColor: '#8B75F3', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
    balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 16, fontWeight: '700', textTransform: 'uppercase' },
    balanceValue: { color: '#FFF', fontSize: 48, fontWeight: '900', letterSpacing: -2, marginVertical: 10 },
    qrContainer: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, alignItems: 'center', marginBottom: 15, width: '100%', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
    qrHeader: { alignItems: 'center', marginBottom: 20 },
    qrTitle: { color: '#000', fontSize: 22, fontWeight: '900' },
    qrSubtitle: { color: '#666', fontSize: 14, fontWeight: '600', marginTop: 4 },
    
    amountSelector: { width: '100%', marginBottom: 20, alignItems: 'center', justifyContent: 'center' },
    amountLabel: { color: '#666', fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, width: '80%', borderWidth: 0, borderColor: 'transparent' },
    currencySymbol: { fontSize: 24, fontWeight: '900', color: '#8B5CF6', marginRight: 6 },
    amountInput: { flex: 1, fontSize: 24, fontWeight: '900', color: '#000', height: 50, minWidth: 0, borderWidth: 0, borderColor: 'transparent', backgroundColor: 'transparent', padding: 0 },
    
    qrWrapper: { alignItems: 'center', marginBottom: 15 },
    qrTouchable: { position: 'relative', borderRadius: 16, overflow: 'hidden', backgroundColor: '#FFF', padding: 10, borderWidth: 1, borderColor: '#EEEEEE', marginBottom: 10 },
    qrImage: { width: 160, height: 160, borderRadius: 8 },
    downloadBtn: { backgroundColor: '#F0F0F0', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, marginTop: 5 },
    downloadBtnTxt: { color: '#666', fontSize: 14, fontWeight: '700' },
    downloadOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(139, 92, 246, 0.9)', paddingVertical: 8, alignItems: 'center' },
    downloadText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
    
    upiBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F0F0', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, marginBottom: 15 },
    upiLabel: { color: '#666', fontSize: 12, fontWeight: '700', marginRight: 8 },
    upiText: { color: '#000', fontSize: 14, fontWeight: '800' },
    
    proofSection: { width: '100%', marginTop: 10 },
    proofTitle: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700', marginBottom: 10, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.5 },
    payAppBtn: { backgroundColor: '#8B5CF6', paddingHorizontal: 30, paddingVertical: 16, borderRadius: 16, width: '100%', alignItems: 'center', marginTop: 10 },
    payAppTxt: { color: '#FFFFFF', fontWeight: '900', fontSize: 18 },
    buyBtn: { backgroundColor: '#A1F480', paddingHorizontal: 25, paddingVertical: 16, borderRadius: 16, width: '100%', alignItems: 'center' },
    buyBtnTxt: { color: '#000', fontWeight: '900', fontSize: 16 },
    uploadHint: { color: '#A1F480', fontSize: 12, fontWeight: '800', marginTop: 8, textTransform: 'uppercase' },
    historyContainer: { paddingHorizontal: 20, paddingBottom: 40 },
    historyTitle: { color: '#000', fontSize: 20, fontWeight: '800', marginBottom: 15 },
    txRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', padding: 15, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#F0F0F0', shadowColor: '#000', shadowOpacity: 0.02, shadowRadius: 5 },
    txType: { color: '#000', fontWeight: '700', fontSize: 14 },
    txDesc: { color: 'rgba(0,0,0,0.5)', fontSize: 12, marginTop: 4 },
    txAmount: { fontSize: 20, fontWeight: '900' },
    emptyTxt: { color: 'rgba(0,0,0,0.4)', textAlign: 'center', marginTop: 20 }
});
