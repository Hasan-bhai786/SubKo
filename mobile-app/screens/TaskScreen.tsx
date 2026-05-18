import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, Alert, StyleSheet, SafeAreaView, Dimensions, Linking, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Crypto from 'expo-crypto';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import { supabase } from '../lib/supabase';
const { width } = Dimensions.get('window');

const AbstractBackground = () => (
    <View style={StyleSheet.absoluteFillObject}>
        <View style={[styles.blob, { backgroundColor: '#A9B8DF', top: -50, right: -100 }]} />
        <View style={[styles.blob, { backgroundColor: '#BE84F5', bottom: 50, left: -50, opacity: 0.1 }]} />
    </View>
);

export default function TaskScreen({ route, navigation }: any) {
    const { task } = route.params;
    const { token } = useAuthStore();
    const [timer, setTimer] = useState(0);
    const [image, setImage] = useState<any>(null);
    const [answer, setAnswer] = useState<string | null>(null);

    useEffect(() => {
        // Start server-side task session
        axios.post(`${API_URL}/api/tasks/${task.id}/start`, {}, { headers: { Authorization: `Bearer ${token}` } })
            .catch(err => console.error('Session start error:', err));

        const interval = setInterval(() => setTimer(t => t + 1), 1000);
        return () => clearInterval(interval);
    }, []);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            base64: true,
        });
        if (!result.canceled) {
            setImage(result.assets[0]);
        }
    };

    const submitTask = async () => {
        if (timer < task.required_watch_time) return Alert.alert('Error', 'Watch time not met. Keep watching!');
        if (!image) return Alert.alert('Error', 'Please upload your screenshot proof.');
        if (task.mcq_question && !answer) return Alert.alert('Error', 'Please select an answer for the question.');
        
        try {
            const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, image.base64);
            const ext = image.uri.split('.').pop();
            const fileName = `${Date.now()}.${ext}`;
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

            Alert.alert('Success', 'Submitted for admin review. Points will be credited upon approval!');
            navigation.goBack();
        } catch (error: any) {
            Alert.alert('Submission Error', error.response?.data?.error || error.message);
        }
    };

    const mcqDone = !task.mcq_question || answer !== null;
    const isReady = timer >= task.required_watch_time && image && mcqDone;

    return (
        <SafeAreaView style={styles.container}>
            <AbstractBackground />
            <View style={styles.content}>
                


                <View style={styles.header}>
                    <Text style={styles.hugeTitle} numberOfLines={3}>{task.title}</Text>
                    <Text style={styles.rewardText}>Reward: {task.reward_points} 🪙</Text>
                </View>

                {/* Bento layout for internal task components */}
                <View style={styles.bentoGrid}>
                    <View style={[styles.bentoBox, { backgroundColor: '#FFAEE6', flex: 1 }]}>
                         <Text style={styles.boxLabel}>Watch Time</Text>
                         <Text style={styles.boxValue}>{timer}s</Text>
                         <Text style={styles.boxSubValue}>Req: {task.required_watch_time}s</Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.bentoBox, { backgroundColor: '#D4F6A2', flex: 1, alignItems: 'center', justifyContent: 'center' }]}
                        onPress={() => {
                            if (task.video_url) {
                                Linking.openURL(task.video_url).catch(() => Alert.alert('Error', 'Could not open video link.'));
                            } else {
                                Alert.alert('No Video', 'No video URL available for this task.');
                            }
                        }}
                        activeOpacity={0.8}
                    >
                         <View style={[styles.circleShape, { backgroundColor: 'rgba(0,0,0,0.1)' }]} />
                         <Text style={[styles.boxValue, { color: '#000', zIndex: 2 }]}>Play{'\n'}Video</Text>
                    </TouchableOpacity>
                </View>

                {/* MCQ Section */}
                {task.mcq_question && (
                    <View style={styles.mcqSection}>
                        <Text style={styles.mcqQuestion}>{task.mcq_question}</Text>
                        {(task.mcq_options || []).map((opt: string, i: number) => (
                            <TouchableOpacity
                                key={i}
                                style={[styles.mcqOption, answer === opt && styles.mcqOptionSelected]}
                                onPress={() => setAnswer(opt)}
                                activeOpacity={0.85}
                            >
                                <View style={[styles.mcqCircle, answer === opt && styles.mcqCircleActive]}>
                                    <Text style={[styles.mcqCircleTxt, answer === opt && styles.mcqCircleTxtActive]}>
                                        {String.fromCharCode(65 + i)}
                                    </Text>
                                </View>
                                <Text style={[styles.mcqOptTxt, answer === opt && styles.mcqOptTxtActive]}>{opt}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                <View style={styles.uploadArea}>
                    {!image ? (
                        <TouchableOpacity style={[styles.bentoBox, { backgroundColor: 'rgba(255,255,255,0.05)', height: 160, justifyContent: 'center', alignItems: 'center' }]} onPress={pickImage}>
                             <Text style={{ fontSize: 24, paddingBottom: 10 }}>📸</Text>
                             <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Tap to upload screenshot</Text>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity onPress={pickImage} style={[styles.bentoBox, { backgroundColor: '#BE84F5', height: 160, padding: 0 }]}>
                            <Image source={{ uri: image.uri }} style={styles.previewImage} />
                            <View style={styles.replaceOverlay}>
                                <Text style={styles.replaceTxt}>Replace Image</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                </View>

                <TouchableOpacity 
                    style={[styles.submitBtn, { backgroundColor: isReady ? '#F9E77F' : 'rgba(255,255,255,0.1)' }]} 
                    onPress={submitTask} 
                    disabled={!isReady}
                    activeOpacity={0.8}
                >
                    <Text style={[styles.submitTxt, { color: isReady ? '#000' : 'rgba(255,255,255,0.4)' }]}>
                        {isReady ? 'Submit Task Proof' : 'Complete remaining requirements'}
                    </Text>
                </TouchableOpacity>

            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#070A11' },
    blob: { position: 'absolute', width: 400, height: 400, borderRadius: 200, opacity: 0.15, transform: [{ scale: 1.5 }] },
    content: { flex: 1, padding: 20, zIndex: 10 },

    header: { marginTop: 20, marginBottom: 30 },
    hugeTitle: { fontSize: 44, fontWeight: '900', color: '#FFFFFF', lineHeight: 46, letterSpacing: -1.5 },
    rewardText: { fontSize: 20, color: '#98CFA9', fontWeight: '800', marginTop: 15 },
    
    bentoGrid: { flexDirection: 'row', gap: 15, marginBottom: 15 },
    bentoBox: { borderRadius: 24, padding: 20, overflow: 'hidden', position: 'relative' },
    boxLabel: { fontSize: 13, fontWeight: '800', color: '#000', opacity: 0.6, textTransform: 'uppercase' },
    boxValue: { fontSize: 32, fontWeight: '900', color: '#000', marginVertical: 8, letterSpacing: -1 },
    boxSubValue: { fontSize: 14, fontWeight: '700', color: '#000', opacity: 0.8 },
    circleShape: { position: 'absolute', width: 80, height: 80, borderRadius: 40, bottom: -20, right: -20 },
    
    uploadArea: { marginBottom: 20 },
    previewImage: { width: '100%', height: '100%', resizeMode: 'cover' },
    replaceOverlay: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 12 },
    replaceTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },
    
    mcqSection: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, padding: 20, marginBottom: 15 },
    mcqQuestion: { color: '#FFF', fontSize: 16, fontWeight: '800', marginBottom: 15 },
    mcqOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 2, borderColor: 'transparent' },
    mcqOptionSelected: { backgroundColor: 'rgba(161,244,128,0.15)', borderColor: '#A1F480' },
    mcqCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    mcqCircleActive: { backgroundColor: '#A1F480' },
    mcqCircleTxt: { fontWeight: '900', color: 'rgba(255,255,255,0.5)', fontSize: 13 },
    mcqCircleTxtActive: { color: '#000' },
    mcqOptTxt: { color: 'rgba(255,255,255,0.7)', fontSize: 15, fontWeight: '700', flex: 1 },
    mcqOptTxtActive: { color: '#FFF' },

    submitBtn: { height: 75, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginTop: 'auto' },
    submitTxt: { fontSize: 20, fontWeight: '900', letterSpacing: -0.5 }
});
