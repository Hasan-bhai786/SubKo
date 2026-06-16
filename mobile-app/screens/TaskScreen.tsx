import React, { useState, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, Image, Alert, StyleSheet,
    ActivityIndicator, Linking, ScrollView, RefreshControl, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import { supabase } from '../lib/supabase';
import { colors, typography, spacing, radii, shadows, fontFamily } from '../theme/designSystem';
import { AnimatedPressable, StaggeredItem } from '../theme/animations';
import { COPY } from '../theme/copy';
import Y2KNote from '../theme/Y2KNote';
import Y2KAlertPopup from '../theme/Y2KAlertPopup';


export default function TaskScreen({ route, navigation }: any) {
    const { task: initialTask } = route.params;
    const [task, setTask] = useState(initialTask);
    const { token, user } = useAuthStore();
    const [timer, setTimer] = useState(0);
    const [image, setImage] = useState<any>(null);
    const [answer, setAnswer] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);

    const handlePopupClose = () => {
        setShowSuccessPopup(false);
        navigation.goBack();
    };

    useEffect(() => {
        axios.post(`${API_URL}/api/tasks/${task.id}/start`, {}, { headers: { Authorization: `Bearer ${token}` } })
            .catch(err => console.error('Session start error:', err));
        const interval = setInterval(() => setTimer(t => t + 1), 1000);
        return () => clearInterval(interval);
    }, []);

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            const response = await axios.get(`${API_URL}/api/tasks`, { headers: { Authorization: `Bearer ${token}` } });
            const updatedTask = response.data.find((t: any) => t.id === task.id);
            if (updatedTask) setTask(updatedTask);
        } catch (e) {}
        setRefreshing(false);
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            base64: true,
        });
        if (!result.canceled) setImage(result.assets[0]);
    };

    const submitTask = async () => {
        if (submitting) return;
        if (timer < task.required_watch_time) return Alert.alert('Error', 'Watch time not met.');
        if (!image) return Alert.alert('Error', 'Please upload your screenshot.');
        if (task.mcq_question && !answer) return Alert.alert('Error', 'Please select an answer.');

        setSubmitting(true);
        try {
            const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, image.base64);
            const ext = image.uri.split('.').pop() || 'jpg';
            const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;

            const formData = new FormData() as any;
            formData.append('files', { uri: image.uri, name: fileName, type: `image/${ext}` });

            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('screenshots')
                .upload(fileName, formData, { cacheControl: '3600', upsert: false });

            if (uploadError) throw uploadError;
            const publicUrl = supabase.storage.from('screenshots').getPublicUrl(fileName).data.publicUrl;

            await axios.post(`${API_URL}/api/tasks/${task.id}/submit`, {
                screenshot_url: publicUrl,
                image_hash: hash,
                mcq_answer: answer
            }, { headers: { Authorization: `Bearer ${token}` } });

            setShowSuccessPopup(true);
        } catch (error: any) {
            Alert.alert('Error', error.response?.data?.error || error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const mcqDone = !task.mcq_question || answer !== null;
    const isReady = timer >= task.required_watch_time && image && mcqDone;
    const progress = Math.min(timer / task.required_watch_time, 1);

    // Entry animation
    const fadeAnim = React.useRef(new Animated.Value(0)).current;
    const slideAnim = React.useRef(new Animated.Value(20)).current;
    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
            Animated.spring(slideAnim, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
        ]).start();
    }, []);

    return (
        <SafeAreaView style={styles.screen}>
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Task</Text>
                    <View style={styles.coinsBadge}>
                        <Y2KNote size={14} style={{ marginRight: 6 }} />
                        <Text style={styles.coinsText}>{(user?.points || 0).toLocaleString()}</Text>
                    </View>
                </View>

                <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.charcoal} />}
                    contentContainerStyle={styles.scrollContent}
                >
                    {/* Task Title & Reward Card */}
                    <View style={styles.taskHeaderCard}>
                        <Text style={styles.taskCardTitle}>{task.title}</Text>
                        <View style={styles.rewardBadge}>
                            <Ionicons name="gift-outline" size={16} color={colors.black} />
                            <Text style={styles.rewardBadgeText}>+{task.reward_points} BUG's</Text>
                        </View>
                    </View>

                    {/* Video Card */}
                    <View style={styles.videoCard}>
                        <TouchableOpacity style={styles.videoInner} onPress={() => Linking.openURL(task.video_url)}>
                            <Image 
                                source={{ uri: `https://img.youtube.com/vi/${task.video_url?.split('v=')[1]?.split('&')[0] || ''}/mqdefault.jpg` }}
                                style={styles.videoThumb}
                            />
                            <View style={styles.playOverlay}>
                                <View style={styles.playBtn}>
                                    <Ionicons name="play" size={28} color={colors.charcoal} style={{ marginLeft: 4 }} />
                                </View>
                                <Text style={styles.playText}>Watch to Earn</Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* Timer */}
                    <View style={styles.timerRow}>
                        <View style={styles.timerInfo}>
                            <Ionicons name="time-outline" size={16} color={colors.textMuted} />
                            <Text style={styles.timerText}>{timer}s <Text style={{ color: colors.textMuted }}>/ {task.required_watch_time}s</Text></Text>
                        </View>
                        <View style={styles.timerBarBg}><View style={[styles.timerBarFill, { width: `${progress * 100}%`, backgroundColor: progress >= 1 ? colors.mint : colors.blue }]} /></View>
                    </View>

                    {/* Info Card */}
                    <View style={styles.infoCard}>
                        <Text style={styles.infoTitle}>How it works</Text>
                        <Text style={styles.infoItem}>• {COPY.task.watchHint}</Text>
                        <Text style={styles.infoItem}>• Watch at least {task.required_watch_time} seconds (server-verified)</Text>
                        <Text style={styles.infoItem}>• Upload a screenshot as proof of completion</Text>
                        <Text style={styles.infoHint}>{COPY.task.timerCosmetic}</Text>
                    </View>

                    {/* MCQ */}
                    {task.mcq_question && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Knowledge Check</Text>
                            <Text style={styles.questionText}>{task.mcq_question}</Text>
                            <View style={styles.optionsWrap}>
                                {(task.mcq_options || []).map((opt: string, i: number) => (
                                    <AnimatedPressable key={opt} 
                                        style={[styles.option, answer === opt && styles.optionSel]} 
                                        onPress={() => setAnswer(opt)}
                                    >
                                        <View style={[styles.optRadio, answer === opt && styles.optRadioSel]}>
                                            {answer === opt && <View style={styles.optDot} />}
                                        </View>
                                        <Text style={[styles.optText, answer === opt && styles.optTextSel]}>{opt}</Text>
                                    </AnimatedPressable>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* Upload */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Proof of Completion</Text>
                        {image ? (
                            <TouchableOpacity style={styles.previewCard} onPress={pickImage}>
                                <Image source={{ uri: image.uri }} style={styles.previewImg} />
                                <View style={styles.changeBadge}>
                                    <Ionicons name="camera" size={14} color={colors.white} />
                                    <Text style={styles.changeText}>Change</Text>
                                </View>
                            </TouchableOpacity>
                        ) : (
                            <AnimatedPressable style={styles.uploadCard} onPress={pickImage}>
                                <View style={styles.uploadIconBg}>
                                    <Ionicons name="cloud-upload-outline" size={26} color={colors.blue} />
                                </View>
                                <Text style={styles.uploadTitle}>Upload Screenshot</Text>
                                <Text style={styles.uploadSubtitle}>Take a screenshot of the video</Text>
                            </AnimatedPressable>
                        )}
                    </View>

                    {/* Submit */}
                    <View style={styles.submitWrap}>
                        <AnimatedPressable
                            style={[styles.submitBtn, (!isReady || submitting) && styles.submitDisabled]}
                            onPress={submitTask}
                            disabled={!isReady || submitting}
                        >
                            {submitting ? <ActivityIndicator color={colors.charcoal} /> : (
                                <>
                                    <Text style={styles.submitText}>{isReady ? COPY.task.submit : 'Complete all steps'}</Text>
                                    {isReady && <Ionicons name="checkmark-circle" size={20} color={colors.charcoal} />}
                                </>
                            )}
                        </AnimatedPressable>
                        {!isReady && !submitting && <Text style={styles.remaining}>{timer < task.required_watch_time ? `Watch ${task.required_watch_time - timer}s more` : !answer ? 'Answer the question' : 'Upload proof'}</Text>}
                    </View>
                </ScrollView>
            </Animated.View>
        </View>

            <Y2KAlertPopup
                visible={showSuccessPopup}
                onClose={handlePopupClose}
                characterType="joyful"
                title="Task Completed!"
                description="Awesome job! Your proof has been submitted successfully and is now under manual verification. Keep discovering new creators to earn more points!"
                actionText="Got it!"
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bgPrimary },
    container: { flex: 1 },
    content: { flex: 1 },
    scrollContent: { paddingHorizontal: spacing[6], paddingBottom: 100 },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing[4],
        paddingHorizontal: spacing[6],
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
        letterSpacing: typography.tracking.tight,
    },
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
    taskHeaderCard: {
        backgroundColor: colors.white,
        borderRadius: radii['2xl'],
        padding: spacing[5],
        marginBottom: spacing[6],
        ...shadows.sm,
    },
    taskCardTitle: {
        fontSize: typography.size.lg,
        fontWeight: '800',
        color: colors.textPrimary,
        marginBottom: spacing[3],
    },
    rewardBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.lime,
        alignSelf: 'flex-start',
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1.5],
        borderRadius: radii.lg,
        gap: spacing[1.5],
    },
    rewardBadgeText: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },

    // Video Card
    videoCard: {
        marginTop: spacing[4],
        marginBottom: spacing[8],
        borderRadius: radii['2xl'],
        overflow: 'hidden',
        ...shadows.md,
    },
    videoInner: { height: 200, position: 'relative' },
    videoThumb: { width: '100%', height: '100%', opacity: 0.6 },
    playOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
    },
    playBtn: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.mint,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing[3],
    },
    playText: {
        color: colors.white,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
    },

    // Timer
    timerRow: { marginBottom: spacing[8] },
    timerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        marginBottom: spacing[1],
    },
    timerText: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
    },
    timerBarBg: {
        height: 6,
        backgroundColor: 'rgba(0,0,0,0.04)',
        borderRadius: 3,
        overflow: 'hidden',
    },
    timerBarFill: { height: '100%', borderRadius: 3 },

    // Info Card
    infoCard: {
        backgroundColor: colors.white,
        borderRadius: radii['2xl'],
        padding: spacing[6],
        marginBottom: spacing[8],
        ...shadows.sm,
    },
    infoTitle: {
        fontSize: typography.size.lg,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
        marginBottom: spacing[4],
    },
    infoItem: {
        fontSize: typography.size.sm,
        color: colors.textSecondary,
        lineHeight: 20,
        marginBottom: spacing[2],
    },
    infoHint: {
        fontSize: typography.size.xs,
        color: colors.textMuted,
        fontStyle: 'italic',
        marginTop: spacing[2],
    },

    // MCQ
    section: { marginBottom: spacing[8] },
    sectionTitle: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.textMuted,
        marginBottom: spacing[4],
    },
    questionText: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.medium,
        color: colors.textPrimary,
        marginBottom: spacing[4],
    },
    optionsWrap: { gap: spacing[3] },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        borderRadius: radii.lg,
        padding: spacing[4],
        gap: spacing[3],
        ...shadows.sm,
    },
    optionSel: {
        borderWidth: 1,
        borderColor: colors.mint + '40',
        backgroundColor: colors.mint + '08',
    },
    optRadio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: colors.textMuted,
        justifyContent: 'center',
        alignItems: 'center',
    },
    optRadioSel: { borderColor: colors.blue },
    optDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.blue },
    optText: { fontSize: typography.size.base, color: colors.textSecondary, flex: 1 },
    optTextSel: { color: colors.textPrimary, fontWeight: typography.weight.bold },

    // Upload
    uploadCard: {
        backgroundColor: colors.white,
        borderRadius: radii['2xl'],
        height: 140,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'rgba(0,0,0,0.04)',
        borderStyle: 'dashed',
        ...shadows.sm,
    },
    uploadIconBg: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.blue + '10',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing[3],
    },
    uploadTitle: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
    },
    uploadSubtitle: {
        fontSize: typography.size.xs,
        color: colors.textMuted,
        marginTop: 2,
    },
    previewCard: {
        height: 220,
        borderRadius: radii['2xl'],
        overflow: 'hidden',
        position: 'relative',
        ...shadows.sm,
    },
    previewImg: { width: '100%', height: '100%' },
    changeBadge: {
        position: 'absolute',
        bottom: spacing[4],
        right: spacing[4],
        backgroundColor: colors.charcoal,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[2],
        borderRadius: radii.lg,
        gap: spacing[2],
    },
    changeText: { color: colors.white, fontSize: typography.size.xs, fontWeight: typography.weight.bold },

    // Submit
    submitWrap: { marginTop: spacing[4], alignItems: 'center', gap: spacing[3] },
    submitBtn: {
        backgroundColor: colors.mint,
        height: 52,
        borderRadius: radii.lg,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: spacing[2],
        width: '100%',
        ...shadows.md,
    },
    submitDisabled: { backgroundColor: 'rgba(0,0,0,0.04)' },
    submitText: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.charcoal,
    },
    remaining: {
        fontSize: typography.size.xs,
        color: colors.pink,
        fontWeight: typography.weight.bold,
    },
});
