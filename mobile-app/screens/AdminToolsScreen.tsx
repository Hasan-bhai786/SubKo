import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, ActivityIndicator, Linking, RefreshControl,
    Animated, Dimensions, Platform, Image, Modal
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import * as Clipboard from 'expo-clipboard';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radii, sharedStyles, shadows, fontFamily, animation } from '../theme/designSystem';
import { AnimatedPressable, StaggeredItem } from '../theme/animations';
import Y2KNote from '../theme/Y2KNote';
import { AppTextInput, InputBox } from '../theme/inputs';

type TabType = 'analytics' | 'reviews' | 'payments' | 'tools';

export default function AdminToolsScreen({ navigation, route }: any) {
    const { token, user, setAdminMode } = useAuthStore();
    let tab = 'tools' as TabType;
    const [loading, setLoading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);

    // Sub-tab segment controls
    const [reviewSubTab, setReviewSubTab] = useState<'submissions' | 'promotions'>('submissions');
    const [toolsSubTab, setToolsSubTab] = useState<'menu' | 'create' | 'manage' | 'credit' | 'logs'>('menu');

    const [stats, setStats] = useState({ totalUsers: 0, pendingSubmissions: 0, pendingPayments: 0, totalPoints: 0 });
    const [analyticsData, setAnalyticsData] = useState<any>(null);
    const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
    const [submissions, setSubmissions] = useState<any[]>([]);
    const [promotions, setPromotions] = useState<any[]>([]);
    const [payments, setPayments] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [allTasks, setAllTasks] = useState<any[]>([]);
    const [sysLogs, setSysLogs] = useState<any[]>([]);

    const [query, setQuery] = useState('');
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');

    const [newTask, setNewTask] = useState({
        title: '', video_url: '', reward_points: '10', required_watch_time: '180',
        mcq_question: '', mcq_options: ['', '', '', ''], mcq_answer: '', is_vip: false
    });

    const insets = useSafeAreaInsets();

    useEffect(() => {
        Promise.all([fetchStats(), refreshData(true)]);
        const unsub = navigation.addListener('focus', () => {
            Promise.all([fetchStats(), refreshData(true)]);
        });
        return unsub;
    }, [navigation, token, tab, reviewSubTab, toolsSubTab]);

    const refreshAll = async () => {
        setRefreshing(true);
        await Promise.all([fetchStats(), refreshData(true)]);
        setRefreshing(false);
    };

    const refreshData = async (silent = false) => {
        if (tab === 'analytics') await fetchAnalytics(silent);
        if (tab === 'reviews') {
            if (reviewSubTab === 'submissions') await fetchSubmissions(silent);
            if (reviewSubTab === 'promotions') await fetchPromotions(silent);
        }
        if (tab === 'payments') await fetchPayments(silent);
        if (tab === 'tools') {
            if (toolsSubTab === 'manage') await fetchAllTasks(silent);
            if (toolsSubTab === 'logs') await fetchLogs(silent);
        }
    };

    const fetchStats = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/admin/stats`, { headers: { Authorization: `Bearer ${token}` } });
            setStats(res.data);
        } catch (e) { console.error(e); }
    };

    const fetchSubmissions = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/submissions/pending`, { headers: { Authorization: `Bearer ${token}` } });
            setSubmissions(res.data);
        } catch (e) { console.error(e); }
        finally { if (!silent) setLoading(false); }
    };

    const fetchPromotions = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/promotions/pending`, { headers: { Authorization: `Bearer ${token}` } });
            setPromotions(res.data);
        } catch (e) { console.error(e); }
        finally { if (!silent) setLoading(false); }
    };

    const fetchPayments = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/payments/pending`, { headers: { Authorization: `Bearer ${token}` } });
            setPayments(res.data);
        } catch (e) { console.error(e); }
        finally { if (!silent) setLoading(false); }
    };

    const fetchAnalytics = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/analytics`, { headers: { Authorization: `Bearer ${token}` } });
            setAnalyticsData(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    const fetchAllTasks = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/tasks`, { headers: { Authorization: `Bearer ${token}` } });
            setAllTasks(res.data);
        } catch (e) { console.error(e); }
        finally { if (!silent) setLoading(false); }
    };

    const fetchLogs = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/logs`, { headers: { Authorization: `Bearer ${token}` } });
            setSysLogs(res.data);
        } catch (e) { console.error(e); }
        finally { if (!silent) setLoading(false); }
    };

    const exportTransactionsCSV = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${API_URL}/api/admin/transactions/export`, { headers: { Authorization: `Bearer ${token}` } });
            if (res.data && res.data.csv) {
                await Clipboard.setStringAsync(res.data.csv);
                Alert.alert('Export Successful', 'Full transaction ledger has been copied as CSV to your clipboard! You can paste it into Excel or any notes app.');
            } else {
                throw new Error('Invalid CSV payload');
            }
        } catch (e: any) {
            Alert.alert('Export Failed', e.message || 'Unable to export ledger.');
        } finally {
            setLoading(false);
        }
    };

    const handleAction = async (type: string, id: string, action: 'approve' | 'reject' | 'toggle') => {
        try {
            await axios.post(`${API_URL}/api/admin/${type}/${id}/${action}`, {}, { headers: { Authorization: `Bearer ${token}` } });
            if (type === 'submissions') setSubmissions(p => p.filter(i => i.id !== id));
            else if (type === 'promotions') setPromotions(p => p.filter(i => i.id !== id));
            else if (type === 'payments') setPayments(p => p.filter(i => i.id !== id));
            else if (type === 'tasks' && action === 'toggle') fetchAllTasks();
            fetchStats();
        } catch (e: any) { Alert.alert('Error', 'Action failed'); }
    };

    const handleDeleteTask = async (id: string) => {
        try {
            await axios.delete(`${API_URL}/api/admin/tasks/${id}`, { headers: { Authorization: `Bearer ${token}` } });
            setAllTasks(p => p.filter(i => i.id !== id));
            Alert.alert('Deleted', 'Task has been removed');
        } catch (e: any) { Alert.alert('Error', 'Could not delete task'); }
    };

    const searchUsers = async () => {
        if (query.length < 2) return;
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/users/search?q=${encodeURIComponent(query)}`, { headers: { Authorization: `Bearer ${token}` } });
            setUsers(res.data);
        } catch (e) { Alert.alert('Error', 'Search failed'); }
        finally { setLoading(false); }
    };

    const creditUser = async () => {
        if (!selectedUser || !amount) return;
        try {
            await axios.post(`${API_URL}/api/admin/users/credit`, {
                userId: selectedUser.id, amount: parseInt(amount), description: note
            }, { headers: { Authorization: `Bearer ${token}` } });
            Alert.alert('Success', 'Credits applied successfully');
            setSelectedUser(null); setQuery(''); setAmount(''); setNote(''); fetchStats();
        } catch (e) { Alert.alert('Error', 'Failed to credit user'); }
    };

    const handleCreateTask = async () => {
        if (!newTask.title || !newTask.video_url) return Alert.alert('Error', 'Fill required fields');
        try {
            await axios.post(`${API_URL}/api/admin/tasks`, newTask, { headers: { Authorization: `Bearer ${token}` } });
            Alert.alert('Published', 'Task is now live');
            setNewTask({
                title: '', video_url: '', reward_points: '10', required_watch_time: '180',
                mcq_question: '', mcq_options: ['', '', '', ''], mcq_answer: '', is_vip: false
            });
            navigation.navigate('Reviews');
            setReviewSubTab('submissions');
        } catch (e) { Alert.alert('Error', 'Failed to create task'); }
    };

    const getTabColor = (t: TabType) => {
        switch(t) {
            case 'analytics': return colors.blue;
            case 'reviews': return colors.lavender;
            case 'payments': return colors.peach;
            case 'tools': return colors.lime;
            default: return colors.black;
        }
    };

    return (
        <View style={styles.screen}>
            <View style={[styles.container, { paddingTop: Math.max(insets.top, 16) }]}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Admin Tools</Text>
                </View>

                {/* Main Content Area */}
                <ScrollView 
                    style={styles.content}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={getTabColor(tab)} />}
                    contentContainerStyle={styles.scrollContent}
                >
                    {loading && (
                        <ActivityIndicator color={getTabColor(tab)} style={{ marginVertical: spacing[4] }} />
                    )}

                    {/* 1. DASHBOARD / ANALYTICS TAB */}
                    {tab === 'analytics' && !loading && (
                        <View style={styles.sectionContainer}>
                            {/* Key Stats Cards */}
                            <View style={styles.bentoGrid}>
                                <View style={[styles.bentoCard, { backgroundColor: colors.lavender }]}>
                                    <View style={styles.bentoCardHeader}>
                                        <Ionicons name="people" size={18} color={colors.black} />
                                        <Text style={styles.bentoCardTitle}>Users</Text>
                                    </View>
                                    <Text style={styles.bentoCardValue}>{stats.totalUsers}</Text>
                                    <Text style={styles.bentoCardSub}>Registered accounts</Text>
                                </View>

                                <View style={[styles.bentoCard, { backgroundColor: colors.peach }]}>
                                    <View style={styles.bentoCardHeader}>
                                        <Ionicons name="cash" size={18} color={colors.black} />
                                        <Text style={styles.bentoCardTitle}>Circulation</Text>
                                    </View>
                                    <Text style={styles.bentoCardValue}>{(analyticsData?.stats?.totalPoints || 0).toLocaleString()}</Text>
                                    <Text style={styles.bentoCardSub}>BUG's (~₹{(analyticsData?.stats?.totalPoints || 0).toLocaleString()} INR)</Text>
                                </View>
                            </View>

                            <View style={[styles.bentoGrid, { marginTop: spacing[3] }]}>
                                <View style={[styles.bentoCard, { backgroundColor: colors.lime }]}>
                                    <View style={styles.bentoCardHeader}>
                                        <Ionicons name="checkmark-done-circle" size={18} color={colors.black} />
                                        <Text style={styles.bentoCardTitle}>Task Submissions</Text>
                                    </View>
                                    <Text style={styles.bentoCardValue}>{stats.pendingSubmissions}</Text>
                                    <Text style={styles.bentoCardSub}>Pending reviews</Text>
                                </View>

                                <View style={[styles.bentoCard, { backgroundColor: colors.blue }]}>
                                    <View style={styles.bentoCardHeader}>
                                        <Ionicons name="wallet" size={18} color={colors.white} />
                                        <Text style={[styles.bentoCardTitle, { color: colors.white }]}>Payments</Text>
                                    </View>
                                    <Text style={[styles.bentoCardValue, { color: colors.white }]}>{stats.pendingPayments}</Text>
                                    <Text style={[styles.bentoCardSub, { color: 'rgba(255,255,255,0.75)' }]}>Pending top-ups</Text>
                                </View>
                            </View>

                            {/* Point Activity Visual Bar Chart */}
                            <View style={styles.chartCard}>
                                <Text style={styles.chartTitle}>Economy Activity</Text>
                                
                                {/* Timeframe Toggles positioned nicely below the title */}
                                <View style={styles.timeframeToggleRow}>
                                    <View style={styles.timeframeToggle}>
                                        {(['daily', 'weekly', 'monthly'] as const).map(tf => (
                                            <TouchableOpacity 
                                                key={tf} 
                                                style={[styles.toggleBtn, timeframe === tf && styles.toggleBtnActive]}
                                                onPress={() => setTimeframe(tf)}
                                            >
                                                <Text style={[styles.toggleBtnText, timeframe === tf && styles.toggleBtnTextActive]}>
                                                    {tf.toUpperCase()}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <View style={styles.legendContainer}>
                                    <View style={styles.legendItem}>
                                        <View style={[styles.legendDot, { backgroundColor: colors.lime }]} />
                                        <Text style={styles.legendLabel}>Earned</Text>
                                    </View>
                                    <View style={styles.legendItem}>
                                        <View style={[styles.legendDot, { backgroundColor: colors.pink }]} />
                                        <Text style={styles.legendLabel}>Spent</Text>
                                    </View>
                                </View>

                                <View style={styles.chartWrapper}>
                                    {/* Grid Lines */}
                                    <View style={styles.gridLinesContainer}>
                                        <View style={styles.gridLine} />
                                        <View style={styles.gridLine} />
                                        <View style={styles.gridLine} />
                                        <View style={styles.gridLine} />
                                    </View>

                                    <View style={styles.barsContainer}>
                                        {(() => {
                                            const chartData = analyticsData?.charts?.[timeframe] || [];
                                            const maxVal = Math.max(...chartData.map((d: any) => Math.max(d.earned, d.spent)), 1);

                                            return chartData.map((d: any, idx: number) => {
                                                const earnedHeight = (d.earned / maxVal) * 80;
                                                const spentHeight = (d.spent / maxVal) * 80;

                                                return (
                                                    <View key={idx} style={styles.barGroup}>
                                                        <View style={styles.barsRow}>
                                                            {/* Earned Bar */}
                                                            <View style={styles.barOuter}>
                                                                <View style={[styles.barInner, { height: Math.max(earnedHeight, 4), backgroundColor: colors.lime }]} />
                                                            </View>
                                                            {/* Spent Bar */}
                                                            <View style={styles.barOuter}>
                                                                <View style={[styles.barInner, { height: Math.max(spentHeight, 4), backgroundColor: colors.pink }]} />
                                                            </View>
                                                        </View>
                                                        <Text style={styles.barLabel}>{d.label}</Text>
                                                    </View>
                                                );
                                            });
                                        })()}
                                    </View>
                                </View>
                            </View>

                            {/* Audit Ledger Export Card */}
                            <View style={styles.exportCard}>
                                <Ionicons name="shield-checkmark" size={24} color={colors.blue} style={{ marginBottom: spacing[2] }} />
                                <Text style={styles.exportTitle}>System Audit & Ledger</Text>
                                <Text style={styles.exportDesc}>
                                    Export the complete immutable transaction ledger as a CSV file to inspect referral credits, payouts, or account tasks.
                                </Text>
                                <AnimatedPressable 
                                    style={styles.exportBtn} 
                                    onPress={exportTransactionsCSV} 
                                    scaleTo={animation.pressScale}
                                >
                                    <Ionicons name="cloud-download" size={18} color={colors.white} style={{ marginRight: 6 }} />
                                    <Text style={styles.exportBtnText}>Copy CSV Ledger</Text>
                                </AnimatedPressable>
                            </View>
                        </View>
                    )}

                    {/* 2. APPROVALS / REVIEWS TAB */}
                    {tab === 'reviews' && !loading && (
                        <View style={styles.sectionContainer}>
                            {/* Segmented Pill Switcher */}
                            <View style={styles.segmentContainer}>
                                <TouchableOpacity 
                                    style={[styles.segmentBtn, reviewSubTab === 'submissions' && styles.segmentBtnActive]}
                                    onPress={() => setReviewSubTab('submissions')}
                                >
                                    <Text style={[styles.segmentText, reviewSubTab === 'submissions' && styles.segmentTextActive]}>Tasks</Text>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={[styles.segmentBtn, reviewSubTab === 'promotions' && styles.segmentBtnActive]}
                                    onPress={() => setReviewSubTab('promotions')}
                                >
                                    <Text style={[styles.segmentText, reviewSubTab === 'promotions' && styles.segmentTextActive]}>Promotions</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Task Submissions Review */}
                            {reviewSubTab === 'submissions' && (
                                submissions.length > 0 ? (
                                    submissions.map((sub, i) => (
                                        <StaggeredItem key={sub.id} index={i} style={styles.reviewCard}>
                                            <View style={styles.cardHeaderRow}>
                                                <Ionicons name="videocam" size={20} color={colors.blue} />
                                                <View style={styles.cardHeaderInfo}>
                                                    <Text style={styles.cardTitle}>{sub.tasks?.title}</Text>
                                                    <Text style={styles.cardUser}>by @{sub.users?.username}</Text>
                                                </View>
                                            </View>

                                            <TouchableOpacity style={styles.viewMediaBtn} onPress={() => setPreviewUrl(sub.screenshot_url)}>
                                                <Ionicons name="image" size={16} color={colors.black} />
                                                <Text style={styles.viewMediaText}>View Screenshot Proof</Text>
                                            </TouchableOpacity>

                                            <View style={styles.cardActions}>
                                                <AnimatedPressable style={[styles.actionBtn, styles.rejectBtn]} onPress={() => handleAction('submissions', sub.id, 'reject')} scaleTo={animation.pressScale}>
                                                    <Text style={styles.rejectText}>Reject</Text>
                                                </AnimatedPressable>
                                                <AnimatedPressable style={[styles.actionBtn, styles.approveBtn, { backgroundColor: colors.lime }]} onPress={() => handleAction('submissions', sub.id, 'approve')} scaleTo={animation.pressScale}>
                                                    <Text style={styles.approveText}>Approve</Text>
                                                </AnimatedPressable>
                                            </View>
                                        </StaggeredItem>
                                    ))
                                ) : (
                                    <View style={styles.emptyState}>
                                        <Ionicons name="checkmark-done-circle" size={64} color={colors.lime} />
                                        <Text style={styles.emptyText}>All task submissions reviewed!</Text>
                                    </View>
                                )
                            )}

                            {/* Promotion Requests Review */}
                            {reviewSubTab === 'promotions' && (
                                promotions.length > 0 ? (
                                    promotions.map((p, i) => (
                                        <StaggeredItem key={p.id} index={i} style={styles.reviewCard}>
                                            <View style={styles.cardHeaderRow}>
                                                <Ionicons name="megaphone" size={20} color={colors.peach} />
                                                <View style={styles.cardHeaderInfo}>
                                                    <Text style={styles.cardTitle}>{p.title}</Text>
                                                    <Text style={styles.cardUser}>by @{p.users?.username}</Text>
                                                </View>
                                            </View>

                                            <TouchableOpacity style={styles.viewMediaBtn} onPress={() => Linking.openURL(p.video_url)}>
                                                <Ionicons name="link" size={16} color={colors.black} />
                                                <Text style={styles.viewMediaText}>Verify Video Link</Text>
                                            </TouchableOpacity>

                                            <View style={styles.cardActions}>
                                                <AnimatedPressable style={[styles.actionBtn, styles.rejectBtn]} onPress={() => handleAction('promotions', p.id, 'reject')} scaleTo={animation.pressScale}>
                                                    <Text style={styles.rejectText}>Reject</Text>
                                                </AnimatedPressable>
                                                <AnimatedPressable style={[styles.actionBtn, styles.approveBtn, { backgroundColor: colors.lime }]} onPress={() => handleAction('promotions', p.id, 'approve')} scaleTo={animation.pressScale}>
                                                    <Text style={styles.approveText}>Publish Promo</Text>
                                                </AnimatedPressable>
                                            </View>
                                        </StaggeredItem>
                                    ))
                                ) : (
                                    <View style={styles.emptyState}>
                                        <Ionicons name="notifications-off" size={64} color={colors.peach} />
                                        <Text style={styles.emptyText}>No pending promotions to review</Text>
                                    </View>
                                )
                            )}
                        </View>
                    )}

                    {/* 3. PAYMENTS / TOP-UPS TAB */}
                    {tab === 'payments' && !loading && (
                        <View style={styles.sectionContainer}>
                            {payments.length > 0 ? (
                                payments.map((pay, i) => (
                                    <StaggeredItem key={pay.id} index={i} style={styles.reviewCard}>
                                        <View style={styles.cardHeaderRow}>
                                            <Ionicons name="cash" size={20} color={colors.lime} />
                                            <View style={styles.cardHeaderInfo}>
                                                <Text style={styles.cardTitle}>₹{pay.amount} BUG's Recharge</Text>
                                                <Text style={styles.cardUser}>by @{pay.users?.username}</Text>
                                                <Text style={styles.utrText}>UTR / Transaction ID: {pay.utr_number}</Text>
                                            </View>
                                        </View>

                                        <TouchableOpacity style={styles.viewMediaBtn} onPress={() => setPreviewUrl(pay.screenshot_url)}>
                                            <Ionicons name="document" size={16} color={colors.black} />
                                            <Text style={styles.viewMediaText}>View Receipt Proof</Text>
                                        </TouchableOpacity>

                                        <View style={styles.cardActions}>
                                            <AnimatedPressable style={[styles.actionBtn, styles.rejectBtn]} onPress={() => handleAction('payments', pay.id, 'reject')} scaleTo={animation.pressScale}>
                                                <Text style={styles.rejectText}>Reject</Text>
                                            </AnimatedPressable>
                                            <AnimatedPressable style={[styles.actionBtn, styles.approveBtn, { backgroundColor: colors.lime }]} onPress={() => handleAction('payments', pay.id, 'approve')} scaleTo={animation.pressScale}>
                                                <Text style={styles.approveText}>Confirm Payment</Text>
                                            </AnimatedPressable>
                                        </View>
                                    </StaggeredItem>
                                ))
                            ) : (
                                <View style={styles.emptyState}>
                                    <Ionicons name="card" size={64} color={colors.lavender} />
                                    <Text style={styles.emptyText}>No pending UPI recharges</Text>
                                </View>
                            )}
                        </View>
                    )}

                    {/* 4. ADMIN TOOLS TAB (CREATE TASK & CREDIT USER) */}
                    {tab === 'tools' && (
                        <View style={styles.sectionContainer}>
                            {/* Tools Menu */}
                            {toolsSubTab === 'menu' && (
                                <View style={styles.toolsMenuGrid}>
                                    <TouchableOpacity style={styles.toolsMenuBtn} onPress={() => setToolsSubTab('create')}>
                                        <View style={[styles.toolsIconBox, { backgroundColor: colors.blue }]}>
                                            <Ionicons name="add-circle" size={24} color={colors.white} />
                                        </View>
                                        <View style={styles.toolsMenuTextWrap}>
                                            <Text style={styles.toolsMenuTitle}>Publish Task</Text>
                                            <Text style={styles.toolsMenuSub}>Create a new video task</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                                    </TouchableOpacity>

                                    <TouchableOpacity style={styles.toolsMenuBtn} onPress={() => setToolsSubTab('manage')}>
                                        <View style={[styles.toolsIconBox, { backgroundColor: colors.lime }]}>
                                            <Ionicons name="list" size={24} color={colors.black} />
                                        </View>
                                        <View style={styles.toolsMenuTextWrap}>
                                            <Text style={styles.toolsMenuTitle}>Manage Tasks</Text>
                                            <Text style={styles.toolsMenuSub}>Edit or delete active tasks</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                                    </TouchableOpacity>

                                    <TouchableOpacity style={styles.toolsMenuBtn} onPress={() => setToolsSubTab('credit')}>
                                        <View style={[styles.toolsIconBox, { backgroundColor: colors.peach }]}>
                                            <Ionicons name="wallet" size={24} color={colors.black} />
                                        </View>
                                        <View style={styles.toolsMenuTextWrap}>
                                            <Text style={styles.toolsMenuTitle}>Credit User</Text>
                                            <Text style={styles.toolsMenuSub}>Add or remove BUG's</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                                    </TouchableOpacity>

                                    <TouchableOpacity style={styles.toolsMenuBtn} onPress={() => setToolsSubTab('logs')}>
                                        <View style={[styles.toolsIconBox, { backgroundColor: colors.lavender }]}>
                                            <Ionicons name="shield-checkmark" size={24} color={colors.black} />
                                        </View>
                                        <View style={styles.toolsMenuTextWrap}>
                                            <Text style={styles.toolsMenuTitle}>Audit Logs</Text>
                                            <Text style={styles.toolsMenuSub}>View system events</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                                    </TouchableOpacity>

                                    {/* Exit Admin Mode */}
                                    <TouchableOpacity style={styles.exitBentoBtn} onPress={() => setAdminMode(false)}>
                                        <Ionicons name="log-out" size={20} color={colors.white} />
                                        <Text style={styles.exitBentoBtnText}>Exit Admin Mode</Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* Back Button for sub-views */}
                            {toolsSubTab !== 'menu' && (
                                <TouchableOpacity style={styles.backToMenuBtn} onPress={() => setToolsSubTab('menu')}>
                                    <Ionicons name="arrow-back" size={18} color={colors.black} />
                                    <Text style={styles.backToMenuText}>Back to Tools</Text>
                                </TouchableOpacity>
                            )}

                            {/* Publish Task View */}
                            {toolsSubTab === 'create' && (
                                <View style={styles.formCard}>
                                    <Text style={styles.formTitle}>Publish Video Task</Text>

                                    <Text style={styles.formLabel}>Task Title</Text>
                                    <InputBox style={styles.formInputBox}>
                                        <AppTextInput 
                                            variant="flat" 
                                            placeholder="e.g. SubKo Launch Trailer Review" 
                                            value={newTask.title} 
                                            onChangeText={t => setNewTask({...newTask, title: t})} 
                                        />
                                    </InputBox>

                                    <Text style={styles.formLabel}>YouTube Video URL</Text>
                                    <InputBox style={styles.formInputBox}>
                                        <AppTextInput 
                                            variant="flat" 
                                            placeholder="https://youtu.be/..." 
                                            value={newTask.video_url} 
                                            onChangeText={t => setNewTask({...newTask, video_url: t})} 
                                        />
                                    </InputBox>

                                    <View style={styles.formGrid}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.formLabel}>Reward BUG's</Text>
                                            <InputBox style={styles.formInputBox}>
                                                <AppTextInput 
                                                    variant="flat" 
                                                    placeholder="10" 
                                                    keyboardType="numeric" 
                                                    value={newTask.reward_points} 
                                                    onChangeText={t => setNewTask({...newTask, reward_points: t})} 
                                                />
                                            </InputBox>
                                        </View>
                                        <View style={{ flex: 1, marginLeft: spacing[4] }}>
                                            <Text style={styles.formLabel}>Watch Time (Secs)</Text>
                                            <InputBox style={styles.formInputBox}>
                                                <AppTextInput 
                                                    variant="flat" 
                                                    placeholder="180" 
                                                    keyboardType="numeric" 
                                                    value={newTask.required_watch_time} 
                                                    onChangeText={t => setNewTask({...newTask, required_watch_time: t})} 
                                                />
                                            </InputBox>
                                        </View>
                                    </View>

                                    <Text style={styles.formLabel}>Anti-Cheat MCQ Question</Text>
                                    <InputBox style={styles.formInputBox}>
                                        <AppTextInput 
                                            variant="flat" 
                                            placeholder="e.g. What color is the ball at 1:12?" 
                                            value={newTask.mcq_question} 
                                            onChangeText={t => setNewTask({...newTask, mcq_question: t})} 
                                        />
                                    </InputBox>

                                    <Text style={styles.formLabel}>Anti-Cheat MCQ Options (Separate with Comma)</Text>
                                    <InputBox style={styles.formInputBox}>
                                        <AppTextInput 
                                            variant="flat" 
                                            placeholder="Red, Green, Blue, Yellow" 
                                            onChangeText={t => {
                                                const opts = t.split(',').map(o => o.trim());
                                                setNewTask({...newTask, mcq_options: opts});
                                            }} 
                                        />
                                    </InputBox>

                                    <Text style={styles.formLabel}>Correct MCQ Option (Must match exactly)</Text>
                                    <InputBox style={styles.formInputBox}>
                                        <AppTextInput 
                                            variant="flat" 
                                            placeholder="Red" 
                                            value={newTask.mcq_answer} 
                                            onChangeText={t => setNewTask({...newTask, mcq_answer: t.trim()})} 
                                        />
                                    </InputBox>

                                    <AnimatedPressable 
                                        style={[styles.actionSubmitBtn, { backgroundColor: colors.lime }]} 
                                        onPress={handleCreateTask} 
                                        scaleTo={animation.pressScale}
                                    >
                                        <Text style={styles.actionSubmitText}>Publish Task</Text>
                                    </AnimatedPressable>
                                </View>
                            )}

                            {/* Credit User View */}
                            {toolsSubTab === 'credit' && (
                                <View style={styles.creditFormCard}>
                                    <Text style={styles.formTitle}>Credit User Wallet</Text>
                                    
                                    <InputBox style={styles.searchBar}>
                                        <Ionicons name="search" size={20} color={colors.textMuted} style={{ marginRight: spacing[2] }} />
                                        <AppTextInput
                                            variant="flat"
                                            style={styles.searchInput}
                                            placeholder="Search username or email..."
                                            value={query}
                                            onChangeText={setQuery}
                                            onSubmitEditing={searchUsers}
                                        />
                                        {query.length > 0 && (
                                            <TouchableOpacity onPress={() => { setQuery(''); setUsers([]); setSelectedUser(null); }}>
                                                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                                            </TouchableOpacity>
                                        )}
                                    </InputBox>

                                    {users.length > 0 && (
                                        <View style={styles.userListContainer}>
                                            {users.map((u) => (
                                                <TouchableOpacity 
                                                    key={u.id} 
                                                    style={[styles.userRow, selectedUser?.id === u.id && styles.userRowActive]} 
                                                    onPress={() => setSelectedUser(u)}
                                                >
                                                    <View style={styles.userAvatarBlock}>
                                                        <Text style={styles.avatarText}>{u.username[0].toUpperCase()}</Text>
                                                    </View>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.userRowUsername}>@{u.username}</Text>
                                                        <Text style={styles.userRowEmail}>{u.email}</Text>
                                                    </View>
                                                    <View style={styles.userPointsBlock}>
                                                        <Y2KNote size={10} style={{ marginRight: 4 }} />
                                                        <Text style={styles.userPointsText}>{u.points}</Text>
                                                    </View>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    )}

                                    {selectedUser && (
                                        <View style={styles.creditFormInputs}>
                                            <Text style={styles.selectedUserText}>Ref: @{selectedUser.username}</Text>
                                            
                                            <Text style={styles.formLabel}>Amount (BUG's)</Text>
                                            <InputBox style={styles.formInputBox}>
                                                <AppTextInput 
                                                    variant="flat" 
                                                    placeholder="e.g. 50 or -50" 
                                                    keyboardType="numbers-and-punctuation"
                                                    value={amount} 
                                                    onChangeText={setAmount} 
                                                />
                                            </InputBox>

                                            <Text style={styles.formLabel}>Reason / Note</Text>
                                            <InputBox style={styles.formInputBox}>
                                                <AppTextInput 
                                                    variant="flat" 
                                                    placeholder="Manual reward or top-up adjustment" 
                                                    value={note} 
                                                    onChangeText={setNote} 
                                                />
                                            </InputBox>

                                            <AnimatedPressable 
                                                style={[styles.actionSubmitBtn, { backgroundColor: colors.peach }]} 
                                                onPress={creditUser} 
                                                scaleTo={animation.pressScale}
                                            >
                                                <Text style={styles.actionSubmitText}>Credit BUG's</Text>
                                            </AnimatedPressable>
                                        </View>
                                    )}
                                </View>
                            )}

                            {/* Manage Tasks View */}
                            {toolsSubTab === 'manage' && (
                                <View style={styles.sectionContainer}>
                                    {allTasks.length > 0 ? allTasks.map((t, i) => (
                                        <StaggeredItem key={t.id} index={i} style={styles.reviewCard}>
                                            <View style={styles.cardHeaderRow}>
                                                <Ionicons name="videocam" size={20} color={t.is_active ? colors.lime : colors.textMuted} />
                                                <View style={styles.cardHeaderInfo}>
                                                    <Text style={styles.cardTitle}>{t.title}</Text>
                                                    <Text style={styles.cardUser}>{t.reward_points} BUG's | {t.is_vip ? 'VIP' : 'Standard'}</Text>
                                                </View>
                                            </View>
                                            <View style={styles.cardActions}>
                                                <AnimatedPressable style={[styles.actionBtn, styles.rejectBtn]} onPress={() => handleDeleteTask(t.id)} scaleTo={animation.pressScale}>
                                                    <Text style={styles.rejectText}>Delete</Text>
                                                </AnimatedPressable>
                                                <AnimatedPressable style={[styles.actionBtn, styles.approveBtn, { backgroundColor: t.is_active ? colors.peach : colors.lime }]} onPress={() => handleAction('tasks', t.id, 'toggle')} scaleTo={animation.pressScale}>
                                                    <Text style={styles.approveText}>{t.is_active ? 'Pause Task' : 'Activate'}</Text>
                                                </AnimatedPressable>
                                            </View>
                                        </StaggeredItem>
                                    )) : (
                                        <Text style={styles.emptyText}>No tasks found</Text>
                                    )}
                                </View>
                            )}

                            {/* Audit Logs View */}
                            {toolsSubTab === 'logs' && (
                                <View style={styles.sectionContainer}>
                                    {sysLogs.length > 0 ? sysLogs.map((log, i) => (
                                        <StaggeredItem key={log.id} index={i} style={styles.reviewCard}>
                                            <View style={styles.cardHeaderRow}>
                                                <Ionicons name="shield-half" size={20} color={colors.pink} />
                                                <View style={styles.cardHeaderInfo}>
                                                    <Text style={styles.cardTitle}>{log.action}</Text>
                                                    <Text style={styles.cardUser}>User: @{log.users?.username || 'Unknown'} | IP: {log.ip_address || 'N/A'}</Text>
                                                    <Text style={styles.utrText}>{new Date(log.created_at).toLocaleString()}</Text>
                                                </View>
                                            </View>
                                        </StaggeredItem>
                                    )) : (
                                        <Text style={styles.emptyText}>No logs found</Text>
                                    )}
                                </View>
                            )}


                        </View>
                    )}
                </ScrollView>
            </View>
            
            <Modal
                visible={previewUrl !== null}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setPreviewUrl(null)}
            >
                <View style={styles.modalBackdrop}>
                    <TouchableOpacity style={styles.modalCloseOverlay} activeOpacity={1} onPress={() => setPreviewUrl(null)} />
                    <View style={styles.modalCard}>
                        {/* Title Bar */}
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Receipt / Screenshot Preview</Text>
                            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setPreviewUrl(null)}>
                                <Ionicons name="close" size={20} color={colors.black} />
                            </TouchableOpacity>
                        </View>
                        {/* Image body */}
                        <View style={styles.modalBody}>
                            {previewUrl && (
                                <Image
                                    source={{ uri: previewUrl }}
                                    style={styles.previewImg}
                                    resizeMode="contain"
                                />
                            )}
                        </View>
                        {/* Action buttons */}
                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={styles.modalOpenExternalBtn}
                                onPress={() => {
                                    if (previewUrl) {
                                        Linking.openURL(previewUrl);
                                        setPreviewUrl(null);
                                    }
                                }}
                            >
                                <Ionicons name="open-outline" size={16} color={colors.white} style={{ marginRight: 6 }} />
                                <Text style={styles.modalOpenExternalText}>Open External Link</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bgPrimary },
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing[6],
        paddingVertical: spacing[4],
    },
    headerTitle: {
        fontFamily,
        fontSize: 24,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
        letterSpacing: typography.tracking.tight,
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
        marginRight: 6,
    },
    coinsText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    headerExitBtn: {
        backgroundColor: colors.pink,
        width: 36,
        height: 36,
        borderRadius: radii.md,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.sm,
    },
    exitBentoBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.black,
        height: 52,
        borderRadius: radii.lg,
        gap: spacing[2],
        ...shadows.sm,
        marginTop: spacing[4],
    },
    exitBentoBtnText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.white,
    },
    content: { flex: 1 },
    scrollContent: { paddingHorizontal: spacing[6], paddingBottom: 160 },
    sectionContainer: { gap: spacing[4] },

    // Bento Grid Dashboard Layout
    bentoGrid: {
        flexDirection: 'row',
        gap: spacing[3],
    },
    bentoCard: {
        flex: 1,
        borderRadius: radii.xl,
        padding: spacing[4],
        ...shadows.sm,
    },
    bentoCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        marginBottom: spacing[2],
    },
    bentoCardTitle: {
        fontFamily,
        fontSize: typography.size.xs,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    bentoCardValue: {
        fontFamily,
        fontSize: 22,
        fontWeight: typography.weight.black,
        color: colors.black,
        marginVertical: spacing[1],
    },
    bentoCardSub: {
        fontFamily,
        fontSize: 9,
        color: colors.textSecondary,
        fontWeight: typography.weight.bold,
    },

    // Point Activity Visual Bar Chart
    chartCard: {
        backgroundColor: colors.white,
        borderRadius: radii.xl,
        padding: spacing[5],
        ...shadows.sm,
    },
    chartTitle: {
        fontFamily,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.black,
        marginBottom: spacing[2],
    },
    timeframeToggleRow: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        marginBottom: spacing[4],
    },
    chartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing[2],
    },
    timeframeToggle: {
        flexDirection: 'row',
        backgroundColor: colors.bgSecondary,
        borderRadius: radii.sm,
        padding: 2,
    },
    toggleBtn: {
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1.5],
        borderRadius: radii.xs,
    },
    toggleBtnActive: {
        backgroundColor: colors.lime,
    },
    toggleBtnText: {
        fontFamily,
        fontSize: 8,
        fontWeight: typography.weight.bold,
        color: colors.textSecondary,
    },
    toggleBtnTextActive: {
        color: colors.black,
    },
    legendContainer: {
        flexDirection: 'row',
        gap: spacing[4],
        marginBottom: spacing[6],
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1.5],
    },
    legendDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    legendLabel: {
        fontFamily,
        fontSize: 10,
        fontWeight: typography.weight.bold,
        color: colors.textSecondary,
    },
    chartWrapper: {
        height: 120,
        position: 'relative',
        justifyContent: 'flex-end',
    },
    gridLinesContainer: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        justifyContent: 'space-between',
        zIndex: 0,
    },
    gridLine: {
        height: 1,
        backgroundColor: 'rgba(22, 18, 15, 0.1)',
        width: '100%',
        borderStyle: 'dashed',
    },
    barsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        height: '100%',
        zIndex: 1,
    },
    barGroup: {
        alignItems: 'center',
        flex: 1,
    },
    barsRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 2,
        height: 80,
    },
    barOuter: {
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    barInner: {
        width: 8,
        borderTopLeftRadius: radii.xs,
        borderTopRightRadius: radii.xs,
    },
    barLabel: {
        fontFamily,
        fontSize: 9,
        fontWeight: typography.weight.bold,
        color: colors.textSecondary,
        marginTop: spacing[2],
        textAlign: 'center',
    },

    // Audit Export Card
    exportCard: {
        backgroundColor: colors.white,
        borderRadius: radii.xl,
        padding: spacing[5],
        ...shadows.sm,
    },
    exportTitle: {
        fontFamily,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.black,
        marginBottom: spacing[1],
    },
    exportDesc: {
        fontFamily,
        fontSize: typography.size.xs,
        color: colors.textSecondary,
        lineHeight: 16,
        marginBottom: spacing[4],
    },
    exportBtn: {
        height: 48,
        borderRadius: radii.lg,
        backgroundColor: colors.black,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        ...shadows.sm,
    },
    exportBtnText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.white,
    },

    // Segment Control Switcher
    segmentContainer: {
        flexDirection: 'row',
        backgroundColor: colors.white,
        borderRadius: radii.lg,
        padding: 4,
        marginBottom: spacing[4],
        gap: 4,
        ...shadows.sm,
    },
    segmentBtn: {
        flex: 1,
        height: 46,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.md,
    },
    segmentBtnActive: {
        backgroundColor: colors.lime,
    },
    segmentText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.textSecondary,
    },
    segmentTextActive: {
        color: colors.black,
    },

    // Review Cards
    reviewCard: {
        backgroundColor: colors.white,
        borderRadius: radii.xl,
        padding: spacing[5],
        marginBottom: spacing[4],
        ...shadows.sm,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing[3],
        marginBottom: spacing[4],
    },
    cardHeaderInfo: {
        flex: 1,
    },
    cardTitle: {
        fontFamily,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
        lineHeight: 18,
    },
    cardUser: {
        fontFamily,
        fontSize: typography.size.xs,
        color: colors.textMuted,
        marginTop: 2,
    },
    utrText: {
        fontSize: 10,
        color: colors.blue,
        fontWeight: typography.weight.bold,
        marginTop: 4,
    },
    viewMediaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bgSecondary,
        borderRadius: radii.md,
        paddingVertical: spacing[3],
        marginBottom: spacing[4],
        gap: spacing[2],
    },
    viewMediaText: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    cardActions: {
        flexDirection: 'row',
        gap: spacing[3],
    },
    actionBtn: {
        flex: 1,
        height: 46,
        borderRadius: radii.lg,
        justifyContent: 'center',
        alignItems: 'center',
    },
    rejectBtn: {
        backgroundColor: colors.bgSecondary,
    },
    approveBtn: {
        backgroundColor: colors.lime,
        ...shadows.sm,
    },
    rejectText: {
        color: colors.black,
        fontWeight: typography.weight.bold,
        fontSize: typography.size.sm,
    },
    approveText: {
        fontFamily,
        color: colors.black,
        fontWeight: typography.weight.bold,
        fontSize: typography.size.sm,
    },
    emptyState: {
        paddingVertical: 80,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing[3],
    },
    emptyText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.textMuted,
    },

    // Custom Forms
    formCard: {
        paddingVertical: spacing[4],
    },
    formTitle: {
        fontFamily,
        fontSize: typography.size.lg,
        fontWeight: typography.weight.bold,
        color: colors.black,
        marginBottom: spacing[2],
    },
    formLabel: {
        fontFamily,
        fontSize: 11,
        fontWeight: typography.weight.bold,
        color: colors.textMuted,
        marginBottom: spacing[2],
        marginTop: spacing[4],
        marginLeft: 2,
    },
    formInputBox: {
        minHeight: 52,
    },
    formGrid: {
        flexDirection: 'row',
    },
    actionSubmitBtn: {
        height: 52,
        borderRadius: radii.lg,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: spacing[6],
        ...shadows.sm,
    },
    actionSubmitText: {
        fontFamily,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },

    // Credit User Panel
    creditFormCard: {
        paddingVertical: spacing[4],
    },
    searchBar: {
        minHeight: 52,
        marginBottom: spacing[4],
    },
    searchInput: {
        flex: 1,
        fontSize: typography.size.sm,
        color: colors.textPrimary,
    },
    userListContainer: {
        borderRadius: radii.lg,
        backgroundColor: colors.bgSecondary,
        padding: 4,
        gap: 4,
        marginBottom: spacing[4],
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        padding: spacing[3],
        borderRadius: radii.md,
        gap: spacing[3],
    },
    userRowActive: {
        backgroundColor: colors.lime,
    },
    userAvatarBlock: {
        width: 36,
        height: 36,
        borderRadius: radii.xs,
        backgroundColor: colors.black,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: colors.white,
        fontWeight: typography.weight.bold,
        fontSize: typography.size.sm,
    },
    userRowUsername: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    userRowEmail: {
        fontSize: 10,
        color: colors.textMuted,
        marginTop: 1,
    },
    userPointsBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.bgSecondary,
        paddingHorizontal: spacing[2],
        paddingVertical: spacing[1],
        borderRadius: radii.sm,
    },
    miniCoin: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.yellow,
        marginRight: 4,
    },
    userPointsText: {
        fontSize: typography.size.xs,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    creditFormInputs: {
        marginTop: spacing[2],
        paddingTop: spacing[4],
        borderTopWidth: 1.5,
        borderColor: 'rgba(22, 18, 15, 0.15)',
    },
    selectedUserText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },



    // Modal Preview Styling (Neobrutalist Y2K Theme)
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(22, 18, 15, 0.75)', // Dim warm-toned black overlay
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing[4],
    },
    modalCloseOverlay: {
        ...StyleSheet.absoluteFillObject,
    },
    modalCard: {
        width: '100%',
        maxHeight: '80%',
        backgroundColor: colors.white,
        borderRadius: radii.xl,
        overflow: 'hidden',
        elevation: 10,
        shadowColor: colors.black,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colors.lavender,
        borderBottomWidth: 2,
        borderColor: colors.border,
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
    },
    modalTitle: {
        fontFamily,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    modalCloseBtn: {
        width: 28,
        height: 28,
        borderRadius: radii.xs,
        backgroundColor: colors.white,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBody: {
        backgroundColor: '#F9F8F6', // Parchment canvas
        alignItems: 'center',
        justifyContent: 'center',
        height: 380,
        padding: spacing[2],
    },
    previewImg: {
        width: '100%',
        height: '100%',
    },
    modalFooter: {
        backgroundColor: colors.white,
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
        borderTopWidth: 1.5,
        borderColor: 'rgba(22, 18, 15, 0.15)',
        alignItems: 'center',
    },
    modalOpenExternalBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.black,
        borderRadius: radii.lg,
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[4],
    },
    modalOpenExternalText: {
        fontFamily,
        color: colors.white,
        fontSize: typography.size.xs,
        fontWeight: typography.weight.bold,
    },
    toolsMenuGrid: {
        gap: spacing[3],
        marginTop: spacing[2],
    },
    toolsMenuBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        padding: spacing[4],
        borderRadius: radii.xl,
        ...shadows.sm,
    },
    toolsIconBox: {
        width: 48,
        height: 48,
        borderRadius: radii.lg,
        justifyContent: 'center',
        alignItems: 'center',
    },
    toolsMenuTextWrap: {
        flex: 1,
        marginLeft: spacing[4],
    },
    toolsMenuTitle: {
        fontFamily,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.textPrimary,
    },
    toolsMenuSub: {
        fontFamily,
        fontSize: typography.size.xs,
        color: colors.textMuted,
        marginTop: 2,
    },
    backToMenuBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: colors.white,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[2],
        borderRadius: radii.md,
        marginBottom: spacing[4],
        ...shadows.sm,
    },
    backToMenuText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.black,
        marginLeft: spacing[2],
    },
});
