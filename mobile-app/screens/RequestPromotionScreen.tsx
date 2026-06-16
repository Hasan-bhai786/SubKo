import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Alert, Platform, ActivityIndicator, Animated,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import { colors, typography, spacing, radii, shadows, fontFamily } from '../theme/designSystem';
import { AnimatedPressable, StaggeredItem } from '../theme/animations';
import { AppTextInput, InputBox } from '../theme/inputs';
import { COPY } from '../theme/copy';
import { LinearGradient } from 'expo-linear-gradient';
import Y2KNote from '../theme/Y2KNote';
import Y2KAlertPopup from '../theme/Y2KAlertPopup';

const COST = COPY.promotionCost;
const INSTRUCTIONS = COPY.promote.requirements;

export default function RequestPromotionScreen({ navigation }: any) {
    const { token, updateUser } = useAuthStore();
    const [livePoints, setLivePoints] = useState<number | null>(null);
    const [step, setStep] = useState(1);
    const [platform, setPlatform] = useState<'youtube' | 'instagram'>('youtube');
    const [isVip, setIsVip] = useState(false);
    const [channelLink, setChannelLink] = useState('');
    const [mcqQuestion, setMcqQuestion] = useState('');
    const [options, setOptions] = useState(['', '', '', '']);
    const [correctIndex, setCorrectIndex] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);

    const [refreshing, setRefreshing] = useState(false);
    const currentCost = isVip ? COPY.promote.premiumCost : COPY.promotionCost;

    const handlePopupClose = () => {
        setShowSuccessPopup(false);
        navigation.goBack();
    };

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            const res = await axios.get(`${API_URL}/api/users/me`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setLivePoints(res.data.points);
            updateUser({ points: res.data.points });
        } catch (e) { }
        setRefreshing(false);
    };

    useEffect(() => {
        const fetchBalance = async () => {
            try {
                const res = await axios.get(`${API_URL}/api/users/me`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setLivePoints(res.data.points);
                updateUser({ points: res.data.points });
            } catch (e) { }
        };
        fetchBalance();
        const unsub = navigation.addListener('focus', fetchBalance);
        return unsub;
    }, [navigation, token]);

    const fadeAnim = React.useRef(new Animated.Value(0)).current;
    const slideAnim = React.useRef(new Animated.Value(16)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
            Animated.spring(slideAnim, { toValue: 0, friction: 6, tension: 100, useNativeDriver: true }),
        ]).start();
    }, [step]);

    const canProceed = () => {
        if ((livePoints ?? 0) < currentCost) {
            Alert.alert('Insufficient Points', `You need ${currentCost} points to promote.`);
            return false;
        }
        if (!channelLink.trim()) {
            Alert.alert('Error', 'Please enter your link.');
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (submitting) return;
        if (!mcqQuestion.trim()) return Alert.alert('Error', 'Please enter your MCQ question.');
        if (options.some(o => !o.trim())) return Alert.alert('Error', 'Please fill all 4 options.');
        if (correctIndex === null) return Alert.alert('Error', 'Please select the correct answer.');

        setSubmitting(true);
        try {
            await axios.post(`${API_URL}/api/promotions/request`, {
                title: `${platform === 'youtube' ? 'YouTube' : 'Instagram'} Channel Promotion`,
                videoUrl: channelLink,
                mcqQuestion,
                mcqOptions: options,
                mcqAnswer: options[correctIndex],
                isVip,
                platform
            }, { headers: { Authorization: `Bearer ${token}` } });

            setShowSuccessPopup(true);
        } catch (error: any) {
            Alert.alert('Failed', error.response?.data?.error || error.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <SafeAreaView style={styles.screen}>
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>{COPY.promote.title}</Text>
                    <View style={styles.coinsBadge}>
                        <Y2KNote size={14} style={{ marginRight: 6 }} />
                        <Text style={styles.coinsText}>{(livePoints ?? 0).toLocaleString()}</Text>
                    </View>
                </View>

                <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.black} />}
                    >
                        {step === 1 ? (
                            <>
                                {/* BUG Currency Note */}
                                <View style={styles.noteOuter}>
                                    {/* Left Stub — dark band */}
                                    <View style={styles.noteStub}>
                                        <Text style={styles.noteStubText}>B{"\n"}U{"\n"}G</Text>
                                        <Text style={styles.noteStubSub}>NOTE</Text>
                                    </View>

                                    {/* Dashed perforation */}
                                    <View style={styles.notePerf}>
                                        {Array.from({ length: 10 }).map((_, i) => (
                                            <View key={i} style={styles.notePerfDot} />
                                        ))}
                                    </View>

                                    {/* Main note body */}
                                    <View style={styles.noteBody}>
                                        {/* Header row */}
                                        <View style={styles.noteBodyHeader}>
                                            <Text style={styles.noteBodyBrand}>SubKo Platform</Text>
                                            <Text style={styles.noteSerial}>#{String(COST).padStart(4, '0')}</Text>
                                        </View>

                                        {/* Big denomination */}
                                        <View style={styles.noteDenomRow}>
                                            <Text style={styles.noteDenom}>{currentCost}</Text>
                                            <View style={styles.noteStack}>
                                                <Text style={styles.noteBugLabel}>BUG</Text>
                                                <Text style={styles.noteNoteLabel}>{isVip ? 'Premium' : 'Standard'}</Text>
                                                <View style={styles.noteInrBadge}>
                                                    <Text style={styles.noteInrText}>≈ ₹{currentCost} INR</Text>
                                                </View>
                                            </View>
                                        </View>

                                        {/* Footer */}
                                        <Text style={styles.noteFooter}>One {isVip ? 'VIP Banner' : 'Promotion'} Campaign</Text>

                                        {/* Ghost watermark B */}
                                        <Text style={styles.noteWatermark}>B</Text>
                                    </View>
                                </View>

                                {/* Platform Selector */}
                                <Text style={styles.sectionLabel}>{COPY.promote.platformLabel}</Text>
                                <View style={{ flexDirection: 'row', gap: spacing[3], marginBottom: spacing[6] }}>
                                    <AnimatedPressable
                                        style={[
                                            styles.platformCard,
                                            platform === 'youtube' && { borderColor: '#FF0000', backgroundColor: colors.white }
                                        ]}
                                        onPress={() => setPlatform('youtube')}
                                        scaleTo={0.97}
                                    >
                                        <Ionicons name="logo-youtube" size={20} color={platform === 'youtube' ? '#FF0000' : colors.textMuted} />
                                        <Text style={[styles.platformCardText, platform === 'youtube' && { color: colors.black }]}>YouTube</Text>
                                    </AnimatedPressable>
                                    <AnimatedPressable
                                        style={[
                                            styles.platformCard,
                                            platform === 'instagram' && { borderColor: '#E1306C', backgroundColor: colors.white }
                                        ]}
                                        onPress={() => setPlatform('instagram')}
                                        scaleTo={0.97}
                                    >
                                        <Ionicons name="logo-instagram" size={20} color={platform === 'instagram' ? '#E1306C' : colors.textMuted} />
                                        <Text style={[styles.platformCardText, platform === 'instagram' && { color: colors.black }]}>Instagram</Text>
                                    </AnimatedPressable>
                                </View>

                                {/* Tier Selector */}
                                <Text style={styles.sectionLabel}>Promotion Tier</Text>
                                <View style={{ gap: spacing[3], marginBottom: spacing[6] }}>
                                    <AnimatedPressable
                                        style={[
                                            styles.tierCard,
                                            !isVip && { borderColor: colors.black, backgroundColor: colors.white }
                                        ]}
                                        onPress={() => setIsVip(false)}
                                        scaleTo={0.98}
                                    >
                                        <View style={styles.tierCardLeft}>
                                            <Ionicons name="star-outline" size={24} color={!isVip ? colors.black : colors.textMuted} />
                                            <View>
                                                <Text style={[styles.tierTitle, !isVip && { color: colors.black }]}>{COPY.promote.standardLabel}</Text>
                                                <Text style={styles.tierDesc}>Normal visibility feed</Text>
                                            </View>
                                        </View>
                                        <Text style={[styles.tierPrice, !isVip && { color: colors.black }]}>{COPY.promotionCost} BUG's</Text>
                                    </AnimatedPressable>

                                    <AnimatedPressable
                                        style={[
                                            styles.tierCard,
                                            isVip && { borderColor: colors.peach, backgroundColor: '#16120F' }
                                        ]}
                                        onPress={() => setIsVip(true)}
                                        scaleTo={0.98}
                                    >
                                        <View style={styles.tierCardLeft}>
                                            <Ionicons name="sparkles" size={24} color={isVip ? colors.peach : colors.textMuted} />
                                            <View>
                                                <Text style={[styles.tierTitle, isVip && { color: colors.white }]}>{COPY.promote.vipLabel}</Text>
                                                <Text style={[styles.tierDesc, isVip && { color: 'rgba(255,255,255,0.7)' }]}>Top sliding banner placement</Text>
                                            </View>
                                        </View>
                                        <Text style={[styles.tierPrice, isVip && { color: colors.peach }]}>{COPY.promote.premiumCost} BUG's</Text>
                                    </AnimatedPressable>
                                </View>

                                {/* Link Input */}
                                <Text style={styles.sectionLabel}>Paste your {platform === 'youtube' ? 'YouTube' : 'Instagram'} URL</Text>
                                <InputBox style={{ marginBottom: spacing[4] }}>
                                    <Ionicons name={platform === 'youtube' ? 'logo-youtube' : 'logo-instagram'} size={18} color={platform === 'youtube' ? "#FF0000" : "#E1306C"} style={{ marginRight: spacing[3] }} />
                                    <AppTextInput
                                        variant="flat"
                                        style={styles.input}
                                        placeholder={platform === 'youtube' ? "https://www.youtube.com/watch?v=..." : "https://www.instagram.com/p/..."}
                                        value={channelLink}
                                        onChangeText={setChannelLink}
                                        autoCapitalize="none"
                                    />
                                </InputBox>

                                {/* Requirements (How it works style) */}
                                <Text style={styles.sectionTitle}>Promotion Guidelines</Text>
                                <View style={styles.stepsWrap}>
                                    {[
                                        { num: '1', color: colors.charcoal, title: 'Real Discovery', desc: 'Legitimate video discovery & feedback only' },
                                        { num: '2', color: colors.lavender, title: 'No Manipulation', desc: 'No fake likes, subs, or comments' },
                                        { num: '3', color: colors.lime, title: 'Manual Approval', desc: 'Admin reviews every promotion request' },
                                    ].map((step, i) => (
                                        <View key={i} style={styles.step}>
                                            <View style={[styles.stepNum, { backgroundColor: step.color }]}>
                                                <Text style={[
                                                    styles.stepNumText,
                                                    { color: step.color === colors.charcoal ? colors.white : colors.black }
                                                ]}>
                                                    {step.num}
                                                </Text>
                                            </View>
                                            <View style={styles.stepContent}>
                                                <Text style={styles.stepTitle}>{step.title}</Text>
                                                <Text style={styles.stepDesc}>{step.desc}</Text>
                                            </View>
                                        </View>
                                    ))}
                                </View>

                                <AnimatedPressable
                                    style={[styles.mainBtn, { backgroundColor: colors.lavender }]}
                                    onPress={() => canProceed() && setStep(2)}
                                >
                                    <Text style={[styles.mainBtnText, { color: colors.black }]}>Continue</Text>
                                </AnimatedPressable>
                            </>
                        ) : (
                            <>
                                {/* MCQ Question */}
                                <Text style={styles.sectionLabel}>{COPY.promote.mcqLabel}</Text>
                                <InputBox multiline style={{ marginBottom: spacing[6] }}>
                                    <AppTextInput
                                        variant="multiline"
                                        style={styles.textArea}
                                        placeholder="Enter your question..."
                                        multiline
                                        value={mcqQuestion}
                                        onChangeText={setMcqQuestion}
                                    />
                                </InputBox>

                                <Text style={styles.sectionLabel}>Options (Select Correct)</Text>
                                {options.map((opt, i) => (
                                    <View key={i} style={[styles.optRow, correctIndex === i && styles.optRowActive]}>
                                        <TouchableOpacity
                                            style={[styles.checkbox, correctIndex === i && styles.checkboxActive]}
                                            onPress={() => setCorrectIndex(i)}
                                        >
                                            {correctIndex === i && <Ionicons name="checkmark" size={14} color={colors.white} />}
                                        </TouchableOpacity>
                                        <InputBox style={styles.optInputBox}>
                                            <AppTextInput
                                                variant="flat"
                                                style={styles.optInput}
                                                placeholder={`Option ${i + 1}`}
                                                value={opt}
                                                onChangeText={t => {
                                                    const n = [...options]; n[i] = t; setOptions(n);
                                                }}
                                            />
                                        </InputBox>
                                    </View>
                                ))}

                                <View style={styles.footerRow}>
                                    <TouchableOpacity style={styles.backBtnTxt} onPress={() => setStep(1)}>
                                        <Text style={styles.backBtnText}>Back</Text>
                                    </TouchableOpacity>
                                    <AnimatedPressable
                                        style={[styles.mainBtn, { flex: 2, backgroundColor: colors.lime }]}
                                        onPress={handleSubmit}
                                        disabled={submitting}
                                    >
                                        {submitting ? (
                                            <ActivityIndicator color={colors.black} />
                                        ) : (
                                            <Text style={[styles.mainBtnText, { color: colors.black }]}>{COPY.promote.payButton(currentCost)}</Text>
                                        )}
                                    </AnimatedPressable>
                                </View>
                            </>
                        )}
                    </ScrollView>
                </Animated.View>
            </View>

            <Y2KAlertPopup
                visible={showSuccessPopup}
                onClose={handlePopupClose}
                characterType="joyful"
                title="Promotion Created!"
                description="Congratulations! Your platform promotion has been successfully published. Creator watch-tasks are now live and active!"
                actionText="Awesome!"
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bgPrimary },
    container: { flex: 1 },
    content: { flex: 1 },
    scrollContent: { paddingHorizontal: spacing[6], paddingTop: spacing[2], paddingBottom: 100 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing[4],
        paddingHorizontal: spacing[4],
    },
    backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
    iconBtn: {
        width: 44,
        height: 44,
        borderRadius: radii.sm,
        backgroundColor: colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.sm,
    },
    coinsBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1.5],
        borderRadius: radii.lg,
        ...shadows.sm,
    },
    coinGold: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: colors.yellow,
        borderWidth: 1.5,
        borderColor: colors.black,
        marginRight: 6,
    },
    coinsText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
    },
    /* ── BUG Note Card ─────────────────────────── */
    noteOuter: {
        flexDirection: 'row',
        borderRadius: radii.xl,
        borderWidth: 1.5,
        borderColor: '#16120F',
        overflow: 'hidden',
        marginBottom: spacing[6],
        ...shadows.md,
    },
    noteStub: {
        width: 44,
        backgroundColor: '#1C3D0A',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: spacing[4],
        paddingBottom: spacing[3],
    },
    noteStubText: {
        fontFamily,
        fontSize: 13,
        fontWeight: '900',
        color: '#C2F687',
        letterSpacing: 2,
        textAlign: 'center',
        lineHeight: 16,
    },
    noteStubSub: {
        fontFamily,
        fontSize: 7,
        fontWeight: '700',
        color: 'rgba(194,246,135,0.5)',
        letterSpacing: 1.5,
    },
    notePerf: {
        width: 14,
        backgroundColor: '#C2F687',
        alignItems: 'center',
        justifyContent: 'space-evenly',
        paddingVertical: spacing[2],
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderStyle: 'dashed',
        borderColor: 'rgba(22,18,15,0.2)',
    },
    notePerfDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(22,18,15,0.18)',
    },
    noteBody: {
        flex: 1,
        backgroundColor: '#C2F687',
        paddingHorizontal: spacing[4],
        paddingTop: spacing[3],
        paddingBottom: spacing[3],
        position: 'relative',
        overflow: 'hidden',
        justifyContent: 'space-between',
    },
    noteBodyHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    noteBodyBrand: {
        fontFamily,
        fontSize: 8,
        fontWeight: '700',
        color: 'rgba(22,18,15,0.4)',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
    },
    noteSerial: {
        fontFamily,
        fontSize: 8,
        fontWeight: '700',
        color: 'rgba(22,18,15,0.35)',
        letterSpacing: 1,
    },
    noteDenomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        marginTop: 4,
    },
    noteDenom: {
        fontSize: 56,
        fontWeight: '900',
        color: '#16120F',
        lineHeight: 58,
        letterSpacing: -2,
    },
    noteStack: {
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 3,
    },
    noteBugLabel: {
        fontSize: 16,
        fontWeight: '900',
        color: '#16120F',
        letterSpacing: 1,
    },
    noteNoteLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(22,18,15,0.55)',
        marginTop: -2,
    },
    noteInrBadge: {
        marginTop: 4,
        borderWidth: 1,
        borderColor: 'rgba(22,18,15,0.3)',
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 2,
        alignSelf: 'flex-start',
    },
    noteInrText: {
        fontSize: 8,
        fontWeight: '700',
        color: 'rgba(22,18,15,0.5)',
        letterSpacing: 0.5,
    },
    noteFooter: {
        fontFamily,
        fontSize: 8,
        fontWeight: '600',
        color: 'rgba(22,18,15,0.35)',
        letterSpacing: 0.5,
        marginTop: 2,
    },
    noteWatermark: {
        position: 'absolute',
        right: -10,
        bottom: -24,
        fontSize: 120,
        fontWeight: '900',
        color: 'rgba(22,18,15,0.04)',
    },

    sectionLabel: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.textMuted,
        marginBottom: spacing[3],
        marginTop: spacing[4],
    },
    platformCard: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.white,
        borderWidth: 2,
        borderColor: colors.border,
        borderRadius: radii.xl,
        paddingVertical: spacing[3],
        gap: spacing[2],
        ...shadows.sm,
    },
    platformCardText: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.textMuted,
    },
    tierCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.bgSecondary,
        borderWidth: 2,
        borderColor: colors.border,
        borderRadius: radii.xl,
        padding: spacing[4],
        ...shadows.md,
    },
    tierCardLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
    },
    tierTitle: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.textMuted,
        marginBottom: 2,
    },
    tierDesc: {
        fontSize: typography.size.xs,
        color: colors.textMuted,
    },
    tierPrice: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.black,
        color: colors.textMuted,
    },
    input: {
        flex: 1,
        fontSize: typography.size.base,
        color: colors.textPrimary,
    },
    optInputBox: {
        flex: 1,
        minHeight: 48,
    },
    sectionTitle: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
        marginBottom: spacing[4],
        marginTop: spacing[6],
    },
    stepsWrap: { gap: spacing[4] },
    step: {
        flexDirection: 'row',
        gap: spacing[4],
        alignItems: 'flex-start',
    },
    stepNum: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepNumText: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
    },
    stepContent: { flex: 1 },
    stepTitle: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
        marginBottom: 2,
    },
    stepDesc: {
        fontSize: typography.size.sm,
        color: colors.textMuted,
        lineHeight: 18,
    },
    mainBtn: {
        height: 52,
        borderRadius: radii.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing[2],
        marginTop: spacing[8],
        ...shadows.md,
    },
    mainBtnText: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
    },

    // Text Area
    textArea: {
        backgroundColor: colors.white,
        borderRadius: radii.lg,
        padding: spacing[4],
        height: 120,
        textAlignVertical: 'top',
        ...shadows.sm,
        fontSize: typography.size.base,
        color: colors.textPrimary,
    },

    // Options
    optRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing[2],
        gap: spacing[3],
    },
    optRowActive: {
        borderWidth: 1,
        borderColor: colors.peach + '40',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxActive: {
        backgroundColor: colors.blue,
        borderColor: colors.blue,
    },
    optInput: {
        flex: 1,
        fontSize: typography.size.sm,
        color: colors.textPrimary,
    },
    footerRow: {
        flexDirection: 'row',
        gap: spacing[4],
        marginTop: spacing[4],
    },
    backBtnTxt: {
        flex: 1,
        height: 52,
        borderRadius: radii.lg,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.white,
        ...shadows.sm,
    },
    backBtnText: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.textMuted,
    },
});
