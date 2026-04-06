import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, ScrollView,
    TextInput, TouchableOpacity, Alert, Platform, ActivityIndicator
} from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';

const COST = 49;

const INSTRUCTIONS = [
    '📹 Upload a minimum 3-minute video on your channel',
    '🔤 Choose a word that is repeated multiple times in the video',
    '✅ Use that word as the correct MCQ answer',
    '🚫 Out of 4 options, only 1 should be correct',
    '❌ Users who select wrong answer will not receive any coins',
];

export default function RequestPromotionScreen({ navigation }: any) {
    const { token, updateUser } = useAuthStore();
    const [livePoints, setLivePoints] = useState<number | null>(null);
    const [loadingPoints, setLoadingPoints] = useState(true);

    // Step 1 state
    const [step, setStep] = useState(1);
    const [channelLink, setChannelLink] = useState('');
    const [platform, setPlatform] = useState<'youtube' | 'instagram'>('youtube');

    // Step 2 MCQ state
    const [mcqQuestion, setMcqQuestion] = useState('');
    const [options, setOptions] = useState(['', '', '', '']);
    const [correctIndex, setCorrectIndex] = useState<number | null>(null);

    // Fetch fresh points each time screen is focused
    useEffect(() => {
        const fetchBalance = async () => {
            try {
                setLoadingPoints(true);
                const res = await axios.get(`${API_URL}/api/users/me`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setLivePoints(res.data.points);
                updateUser({ points: res.data.points });
            } catch (e) {
                console.error('Failed to fetch balance', e);
            } finally {
                setLoadingPoints(false);
            }
        };
        const unsub = navigation.addListener('focus', fetchBalance);
        return unsub;
    }, [navigation, token]);

    const canProceed = () => {
        const points = livePoints ?? 0;
        if (points < COST) {
            Alert.alert(
                'Insufficient Points',
                `You only have ${points} points. You need ${COST} to promote a channel.\n\nEarn more by completing tasks, or buy points from the Wallet screen.`
            );
            return false;
        }
        if (!channelLink.trim()) {
            Alert.alert('Error', 'Please enter your channel or profile link.');
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!mcqQuestion.trim()) return Alert.alert('Error', 'Please enter your MCQ question.');
        if (options.some(o => !o.trim())) return Alert.alert('Error', 'Please fill all 4 options.');
        if (correctIndex === null) return Alert.alert('Error', 'Please select the correct answer.');

        try {
            await axios.post(`${API_URL}/api/promotions/request`, {
                title: `${platform === 'youtube' ? 'YouTube' : 'Instagram'} Channel Promotion`,
                videoUrl: channelLink,
                mcqQuestion,
                mcqOptions: options,
                mcqAnswer: options[correctIndex],
            }, { headers: { Authorization: `Bearer ${token}` } });

            Alert.alert('🎉 Success!', 'Your promotion has been submitted for review. Once approved, it will appear in the task list!', [
                { text: 'Great!', onPress: () => navigation.goBack() }
            ]);
        } catch (error: any) {
            Alert.alert('Failed', error.response?.data?.error || error.message);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Promote{'\n'}Channel</Text>
                    <View>
                        <View style={styles.costPill}>
                            <Text style={styles.costPillTxt}>Cost: {COST} 🪙</Text>
                        </View>
                        <View style={[styles.costPill, { backgroundColor: loadingPoints ? '#EEE' : (livePoints ?? 0) >= COST ? '#A1F480' : '#FFB4B4', marginTop: 6 }]}>
                            {loadingPoints
                                ? <ActivityIndicator size="small" color="#666" />
                                : <Text style={styles.costPillTxt}>Balance: {livePoints} 🪙</Text>
                            }
                        </View>
                    </View>
                </View>

                {/* Progress Steps */}
                <View style={styles.stepsRow}>
                    <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]}>
                        <Text style={[styles.stepDotTxt, step >= 1 && styles.stepDotTxtActive]}>1</Text>
                    </View>
                    <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
                    <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]}>
                        <Text style={[styles.stepDotTxt, step >= 2 && styles.stepDotTxtActive]}>2</Text>
                    </View>
                </View>

                {step === 1 && (
                    <View style={styles.stepContainer}>
                        <Text style={styles.stepTitle}>Step 1: Your Channel Link</Text>
                        <Text style={styles.stepSubtitle}>Choose your platform and enter your channel or profile link.</Text>

                        {/* Platform Toggle */}
                        <View style={styles.platformRow}>
                            <TouchableOpacity
                                style={[styles.platformBtn, platform === 'youtube' && styles.platformBtnActive]}
                                onPress={() => setPlatform('youtube')}
                            >
                                <Text style={[styles.platformTxt, platform === 'youtube' && styles.platformTxtActive]}>▶️ YouTube</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.platformBtn, platform === 'instagram' && styles.platformBtnActive]}
                                onPress={() => setPlatform('instagram')}
                            >
                                <Text style={[styles.platformTxt, platform === 'instagram' && styles.platformTxtActive]}>📸 Instagram</Text>
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={[
                                styles.input,
                                Platform.OS === 'web' && ({
                                    userSelect: 'text',
                                    WebkitUserSelect: 'text',
                                    cursor: 'text',
                                    outline: 'none',
                                } as any)
                            ]}
                            placeholder={platform === 'youtube' ? 'https://youtube.com/@yourchannel' : 'https://instagram.com/yourprofile'}
                            placeholderTextColor="rgba(0,0,0,0.4)"
                            value={channelLink}
                            onChangeText={setChannelLink}
                            autoCapitalize="none"
                            autoCorrect={false}
                            spellCheck={false}
                            editable={true}
                            contextMenuHidden={false}
                        />

                        {/* Instructions Box */}
                        <View style={styles.instructionBox}>
                            <Text style={styles.instructionTitle}>📋 Important Instructions</Text>
                            {INSTRUCTIONS.map((item, i) => (
                                <Text key={i} style={styles.instructionItem}>{item}</Text>
                            ))}
                        </View>

                        <TouchableOpacity
                            style={styles.nextBtn}
                            onPress={() => canProceed() && setStep(2)}
                            activeOpacity={0.85}
                        >
                            <Text style={styles.nextBtnTxt}>Next: Create MCQ →</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {step === 2 && (
                    <View style={styles.stepContainer}>
                        <Text style={styles.stepTitle}>Step 2: Create Your MCQ</Text>
                        <Text style={styles.stepSubtitle}>Create a question that proves users actually watched your video.</Text>

                        <TextInput
                            style={[
                                styles.input, styles.textArea,
                                Platform.OS === 'web' && ({ userSelect: 'text', WebkitUserSelect: 'text', cursor: 'text', outline: 'none' } as any)
                            ]}
                            placeholder="e.g., Watch my latest video for 3 minutes. Which word was repeated the most?"
                            placeholderTextColor="rgba(0,0,0,0.4)"
                            value={mcqQuestion}
                            onChangeText={setMcqQuestion}
                            multiline
                            numberOfLines={3}
                            editable={true}
                            contextMenuHidden={false}
                        />

                        <Text style={styles.optionsLabel}>Answer Options (tap to mark correct)</Text>
                        {options.map((opt, i) => (
                            <TouchableOpacity
                                key={i}
                                style={[styles.optionRow, correctIndex === i && styles.optionRowCorrect]}
                                onPress={() => setCorrectIndex(i)}
                                activeOpacity={0.85}
                            >
                                <View style={[styles.optionCircle, correctIndex === i && styles.optionCircleActive]}>
                                    <Text style={[styles.optionCircleTxt, correctIndex === i && styles.optionCircleTxtActive]}>
                                        {String.fromCharCode(65 + i)}
                                    </Text>
                                </View>
                                <TextInput
                                    style={[
                                        styles.optionInput,
                                        Platform.OS === 'web' && ({ userSelect: 'text', WebkitUserSelect: 'text', cursor: 'text' } as any)
                                    ]}
                                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                                    placeholderTextColor="rgba(0,0,0,0.3)"
                                    value={opt}
                                    editable={true}
                                    contextMenuHidden={false}
                                    onFocus={() => setCorrectIndex(i)}
                                    onChangeText={(text) => {
                                        const newOpts = [...options];
                                        newOpts[i] = text;
                                        setOptions(newOpts);
                                    }}
                                />
                                {correctIndex === i && <Text style={styles.correctTag}>✓ Correct</Text>}
                            </TouchableOpacity>
                        ))}

                        <View style={styles.btnRow}>
                            <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
                                <Text style={styles.backBtnTxt}>Back</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.85}>
                                <Text style={styles.submitBtnTxt}>Submit & Pay {COST} 🪙</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FDFDFD' },
    scrollContent: { paddingBottom: 100 },

    header: { padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: Platform.OS === 'android' ? 40 : 20 },
    title: { fontSize: 40, fontWeight: '900', color: '#000', lineHeight: 40, letterSpacing: -1 },
    costPill: { backgroundColor: '#FFB4E4', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
    costPillTxt: { fontWeight: '900', color: '#000', fontSize: 14 },

    stepsRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 30, marginBottom: 20 },
    stepDot: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#E0E0E0', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
    stepDotActive: { backgroundColor: '#8B75F3', borderColor: '#8B75F3' },
    stepDotTxt: { fontWeight: '900', color: '#CCC', fontSize: 14 },
    stepDotTxtActive: { color: '#FFF' },
    stepLine: { flex: 1, height: 2, backgroundColor: '#E0E0E0', marginHorizontal: 8 },
    stepLineActive: { backgroundColor: '#8B75F3' },

    stepContainer: { paddingHorizontal: 20 },
    stepTitle: { fontSize: 22, fontWeight: '900', color: '#000', marginBottom: 6 },
    stepSubtitle: { fontSize: 14, color: 'rgba(0,0,0,0.5)', fontWeight: '600', marginBottom: 20 },

    platformRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    platformBtn: { flex: 1, padding: 14, borderRadius: 16, backgroundColor: '#F0F0F0', alignItems: 'center', borderWidth: 2, borderColor: 'transparent' },
    platformBtnActive: { backgroundColor: '#EDE9FF', borderColor: '#8B75F3' },
    platformTxt: { fontWeight: '800', color: '#888', fontSize: 14 },
    platformTxtActive: { color: '#8B75F3' },

    input: { backgroundColor: '#F5F5F5', color: '#000', minHeight: 60, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, fontSize: 16, fontWeight: '600', marginBottom: 16, borderWidth: 1, borderColor: '#EBEBEB' },
    textArea: { minHeight: 100, textAlignVertical: 'top' },

    instructionBox: { backgroundColor: '#FFF8DC', borderRadius: 20, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#FFE680' },
    instructionTitle: { fontWeight: '900', color: '#000', fontSize: 16, marginBottom: 12 },
    instructionItem: { color: 'rgba(0,0,0,0.7)', fontWeight: '600', fontSize: 13, lineHeight: 22 },

    nextBtn: { backgroundColor: '#8B75F3', height: 65, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    nextBtnTxt: { color: '#FFF', fontSize: 18, fontWeight: '900' },

    optionsLabel: { fontWeight: '800', color: '#000', fontSize: 15, marginBottom: 12 },

    optionRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 16, padding: 12, marginBottom: 12, borderWidth: 2, borderColor: 'transparent', gap: 12 },
    optionRowCorrect: { backgroundColor: '#EDFCE5', borderColor: '#A1F480' },
    optionCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#DDD', justifyContent: 'center', alignItems: 'center' },
    optionCircleActive: { backgroundColor: '#A1F480' },
    optionCircleTxt: { fontWeight: '900', color: '#888', fontSize: 13 },
    optionCircleTxtActive: { color: '#000' },
    optionInput: { flex: 1, fontSize: 15, fontWeight: '700', color: '#000' },
    correctTag: { color: '#2E8B00', fontWeight: '800', fontSize: 12 },

    btnRow: { flexDirection: 'row', gap: 12, marginTop: 10 },
    backBtn: { flex: 1, height: 65, borderRadius: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFB4B4' },
    backBtnTxt: { color: '#000', fontSize: 16, fontWeight: '800' },
    submitBtn: { flex: 2, height: 65, borderRadius: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: '#A1F480' },
    submitBtnTxt: { color: '#000', fontSize: 16, fontWeight: '900' },
});
