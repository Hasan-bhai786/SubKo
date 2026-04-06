import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image, TextInput, Linking, Platform } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import * as ImagePicker from 'expo-image-picker';

const UPI_ID = 'theonlyvip786@ybl'; // Replace with your actual PhonePe UPI ID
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

    // Dynamic upi URL: sets payee, amount, currency
    const upiUrl = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${purchaseAmount}&cu=INR`;
    const dynamicQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;

    useEffect(() => {
        fetchTransactions();
    }, []);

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
        try {
            const supported = await Linking.canOpenURL(upiUrl);
            if (supported) {
                await Linking.openURL(upiUrl);
            } else {
                Alert.alert("Not Supported", "No UPI apps installed on this device. Please scan the QR code instead.");
            }
        } catch (error) {
            console.log("UPI link failed:", error);
            Alert.alert("Error", "Unable to open UPI payment app.");
        }
    }

    const downloadQR = () => {
        if (Platform.OS === 'web') {
            window.open(dynamicQrUrl, '_blank');
        } else {
            Linking.openURL(dynamicQrUrl);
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
                    amount: parseInt(purchaseAmount)
                }, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                Alert.alert("Request Submitted", "Your payment proof has been sent to admin. Points will be credited within 2-4 hours after verification.");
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
                        <Text style={styles.qrTitle}>Buy Coins (1 Coin = ₹1)</Text>
                        
                        <View style={styles.inputContainer}>
                            <Text style={styles.currencySymbol}>₹</Text>
                            <TextInput 
                                style={styles.amountInput}
                                value={purchaseAmount}
                                onChangeText={setPurchaseAmount}
                                keyboardType="numeric"
                                placeholder="100"
                            />
                        </View>

                        <TouchableOpacity onPress={downloadQR}>
                            <Image source={{ uri: dynamicQrUrl }} style={styles.qrImage} />
                            <Text style={styles.downloadHint}>Tap QR to Download QR Code</Text>
                        </TouchableOpacity>

                        {Platform.OS !== 'web' && (
                            <TouchableOpacity style={styles.payAppBtn} onPress={handlePayViaApp}>
                                <Text style={styles.payAppTxt}>⚡ Pay via UPI App</Text>
                            </TouchableOpacity>
                        )}

                        <Text style={styles.upiText}>UPI: {UPI_ID}</Text>
                    </View>

                    <TouchableOpacity 
                        style={[styles.buyBtn, uploading && { opacity: 0.7 }]} 
                        onPress={handleManualPayment}
                        disabled={uploading}
                    >
                        {uploading ? (
                            <ActivityIndicator color="#000" />
                        ) : (
                            <Text style={styles.buyBtnTxt}>Upload Payment Proof</Text>
                        )}
                    </TouchableOpacity>
                    <Text style={styles.uploadHint}>Attach proof to receive {purchaseAmount || 0} coins</Text>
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
    qrContainer: { backgroundColor: '#FFF', borderRadius: 16, padding: 15, alignItems: 'center', marginBottom: 15, width: '100%' },
    qrTitle: { color: '#000', fontSize: 18, fontWeight: '900', marginBottom: 15 },
    
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 15, marginBottom: 20, width: '80%' },
    currencySymbol: { fontSize: 24, fontWeight: '900', color: '#888', marginRight: 5 },
    amountInput: { flex: 1, fontSize: 24, fontWeight: '900', color: '#000', height: 50 },
    
    qrImage: { width: 180, height: 180, borderRadius: 10, marginBottom: 5 },
    downloadHint: { color: '#8B75F3', fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 15, textDecorationLine: 'underline' },
    
    payAppBtn: { backgroundColor: '#F0F0F0', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 20, marginBottom: 10, width: '100%', alignItems: 'center' },
    payAppTxt: { color: '#000', fontWeight: '800', fontSize: 16 },

    upiText: { color: '#888', fontSize: 12, fontWeight: '700', marginTop: 5 },
    buyBtn: { backgroundColor: '#A1F480', paddingHorizontal: 25, paddingVertical: 15, borderRadius: 20, width: '100%', alignItems: 'center', marginTop: 5 },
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
