import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, SafeAreaView, Platform, RefreshControl } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';

export default function HomeScreen({ navigation }: any) {
    const { token, user } = useAuthStore();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => { fetchTasks(); });
        return unsubscribe;
    }, [navigation]);

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchTasks();
        setRefreshing(false);
    };

    const fetchTasks = async () => {
        try {
            setLoading(true);
            setError('');
            const response = await axios.get(`${API_URL}/api/tasks`, { headers: { Authorization: `Bearer ${token}` }});
            setTasks(response.data);
        } catch (error: any) {
            setError(error.response?.data?.error || 'Failed to load tasks');
        } finally { setLoading(false); }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Daily Tasks</Text>
            </View>

            {/* Neon Pastel Green Hero Card */}
            <View style={styles.heroCard}>
                <Text style={styles.heroTitle}>Level up your profile</Text>
                <Text style={styles.heroSubtitle}>Complete today's exclusive tasks</Text>
                {/* Pink marker scribble effect simulated via background container */}
                <View style={styles.heroScribble} />
            </View>

            <View style={styles.listContainer}>
                {error ? (
                    <Text style={styles.emptyText}>{error}</Text>
                ) : loading ? <ActivityIndicator size="large" color="#000000" style={{marginTop: 50}} /> : tasks.length === 0 ? (
                    <Text style={styles.emptyText}>No available tasks right now.</Text>
                ) : (
                    <ScrollView 
                        showsVerticalScrollIndicator={false} 
                        contentContainerStyle={styles.scrollContent}
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#000000" />}
                    >
                        {tasks.map((task: any) => (
                            <TouchableOpacity 
                                key={task.id} 
                                style={styles.taskCard}
                                onPress={() => navigation.navigate('TaskScreen', { task })}
                                activeOpacity={0.9}
                            >
                                <View style={styles.taskHeader}>
                                    <View style={styles.badge}>
                                        <Text style={styles.badgeText}>{task.is_vip ? 'VIP ⭐' : 'EARN'}</Text>
                                    </View>
                                    <Text style={styles.reward}>{task.reward_points} 🪙</Text>
                                </View>
                                <Text style={styles.taskTitle}>{task.title}</Text>
                                <Text style={styles.taskDetail}>Watch required: {task.required_watch_time} seconds</Text>
                                {/* Abstract solid pastel styling elements */}
                                <View style={styles.abstractShape} />
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: Platform.OS === 'android' ? 40 : 20 },
    title: { fontSize: 32, fontWeight: '900', color: '#000000', letterSpacing: -1 },
    refreshBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
    refreshIcon: { fontSize: 24, fontWeight: '900', color: '#000000', marginTop: -2 },
    
    heroCard: { marginHorizontal: 20, backgroundColor: '#A1F480', borderRadius: 24, padding: 25, position: 'relative', overflow: 'hidden', marginBottom: 20 },
    heroTitle: { fontSize: 28, fontWeight: '900', color: '#000000', letterSpacing: -0.5, zIndex: 2 },
    heroSubtitle: { fontSize: 16, fontWeight: '700', color: 'rgba(0,0,0,0.6)', marginTop: 5, zIndex: 2 },
    heroScribble: { position: 'absolute', bottom: -20, right: -20, width: 120, height: 120, borderRadius: 60, backgroundColor: '#FFB4E4', zIndex: 1, transform: [{ scaleX: 1.5 }, { rotate: '-15deg' }] },
    
    listContainer: { flex: 1, paddingHorizontal: 20 },
    scrollContent: { paddingBottom: 100 },
    
    taskCard: { backgroundColor: '#F5F5F5', borderRadius: 20, padding: 20, marginBottom: 15, position: 'relative', overflow: 'hidden', borderWidth: 1, borderColor: '#EEEEEE' },
    taskHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, zIndex: 2 },
    badge: { backgroundColor: '#000000', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
    reward: { fontSize: 18, fontWeight: '900', color: '#000000' },
    taskTitle: { fontSize: 20, fontWeight: '800', color: '#000000', lineHeight: 24, zIndex: 2 },
    taskDetail: { fontSize: 14, fontWeight: '700', color: 'rgba(0,0,0,0.5)', marginTop: 8, zIndex: 2 },
    
    abstractShape: { position: 'absolute', right: -20, top: -20, width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFFFFF', opacity: 0.5, zIndex: 1 },
    
    emptyText: { textAlign: 'center', color: '#000000', marginTop: 20, fontWeight: '700' }
});
