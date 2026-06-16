import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, ActivityIndicator, Modal, Image, RefreshControl
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radii, shadows, fontFamily, animation } from '../theme/designSystem';
import { AnimatedPressable } from '../theme/animations';
import Y2KNote from '../theme/Y2KNote';
import { AppTextInput, InputBox } from '../theme/inputs';

export default function AdminUsersScreen({ navigation }: any) {
    const { token, user } = useAuthStore();
    const [loading, setLoading] = useState(false);
    const [query, setQuery] = useState('');
    const [users, setUsers] = useState<any[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    const insets = useSafeAreaInsets();

    const searchUsers = async () => {
        if (query.length < 2) return;
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/api/admin/users/search?q=${encodeURIComponent(query)}`, { headers: { Authorization: `Bearer ${token}` } });
            setUsers(res.data);
        } catch (e) { Alert.alert('Error', 'Search failed'); }
        finally { setLoading(false); setRefreshing(false); }
    };

    const onRefresh = () => {
        setRefreshing(true);
        if (query.length >= 2) {
            searchUsers();
        } else {
            // If no search query, just stop refreshing
            setRefreshing(false);
        }
    };

    const toggleBanStatus = async (targetUser: any) => {
        const action = targetUser.status === 'banned' ? 'unban' : 'ban';
        Alert.alert(
            action === 'ban' ? 'Ban User' : 'Unban User',
            `Are you sure you want to ${action} @${targetUser.username}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm', 
                    style: action === 'ban' ? 'destructive' : 'default',
                    onPress: async () => {
                        setLoading(true);
                        try {
                            const res = await axios.post(`${API_URL}/api/admin/users/${targetUser.id}/ban`, { action }, { headers: { Authorization: `Bearer ${token}` } });
                            setUsers(users.map(u => u.id === targetUser.id ? res.data : u));
                            Alert.alert('Success', `User @${targetUser.username} is now ${res.data.status}`);
                        } catch (e) { Alert.alert('Error', 'Failed to update user status'); }
                        finally { setLoading(false); }
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.screen}>
            <View style={[styles.container, { paddingTop: Math.max(insets.top, 16) }]}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>User Management</Text>
                </View>

                {/* Main Content Area */}
                <ScrollView 
                    style={styles.content}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.black} />}
                >
                    <View style={styles.sectionContainer}>
                        <View style={styles.searchCard}>
                            <Text style={styles.formTitle}>Search Users</Text>
                            
                            <InputBox style={styles.searchBar}>
                                <Ionicons name="search" size={20} color={colors.textMuted} style={{ marginRight: spacing[2] }} />
                                <AppTextInput
                                    variant="flat"
                                    style={styles.searchInput}
                                    placeholder="Search username or email..."
                                    value={query}
                                    onChangeText={setQuery}
                                    onSubmitEditing={searchUsers}
                                    returnKeyType="search"
                                />
                                {loading ? (
                                    <ActivityIndicator size="small" color={colors.black} />
                                ) : query.length > 0 ? (
                                    <TouchableOpacity onPress={() => { setQuery(''); setUsers([]); }}>
                                        <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                                    </TouchableOpacity>
                                ) : null}
                            </InputBox>
                        </View>

                        {users.length > 0 && (
                            <View style={styles.userListContainer}>
                                {users.map((u) => (
                                    <View key={u.id} style={styles.userCard}>
                                        <View style={styles.userInfoRow}>
                                            <View style={styles.userAvatarBlock}>
                                                <Text style={styles.avatarText}>{u.username[0].toUpperCase()}</Text>
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.userRowUsername}>@{u.username}</Text>
                                                <Text style={styles.userRowEmail}>{u.email}</Text>
                                            </View>
                                            <View style={[styles.statusBadge, { backgroundColor: u.status === 'banned' ? colors.pink : colors.lime }]}>
                                                <Text style={styles.statusBadgeText}>{u.status?.toUpperCase() || 'ACTIVE'}</Text>
                                            </View>
                                        </View>
                                        
                                        <View style={styles.userStatsRow}>
                                            <View style={styles.userStatBlock}>
                                                <Y2KNote size={14} style={{ marginRight: 6 }} />
                                                <Text style={styles.userStatText}>{u.points} BUG's</Text>
                                            </View>
                                            <View style={styles.userStatBlock}>
                                                <Ionicons name="gift" size={14} color={colors.charcoal} style={{ marginRight: 6 }} />
                                                <Text style={styles.userStatText}>{u.referral_code}</Text>
                                            </View>
                                        </View>

                                        <AnimatedPressable 
                                            style={[styles.banBtn, { backgroundColor: u.status === 'banned' ? colors.lavender : colors.black }]} 
                                            onPress={() => toggleBanStatus(u)} 
                                            scaleTo={animation.pressScale}
                                        >
                                            <Ionicons name={u.status === 'banned' ? 'shield-checkmark' : 'shield'} size={16} color={u.status === 'banned' ? colors.black : colors.white} style={{ marginRight: 6 }} />
                                            <Text style={[styles.banBtnText, { color: u.status === 'banned' ? colors.black : colors.white }]}>
                                                {u.status === 'banned' ? 'Unban User' : 'Ban User'}
                                            </Text>
                                        </AnimatedPressable>
                                    </View>
                                ))}
                            </View>
                        )}
                        
                        {!loading && query.length > 2 && users.length === 0 && (
                             <View style={styles.emptyState}>
                                 <Ionicons name="search-outline" size={48} color={colors.textMuted} />
                                 <Text style={styles.emptyText}>No users found</Text>
                             </View>
                        )}
                    </View>
                </ScrollView>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bgPrimary },
    container: { flex: 1, paddingHorizontal: 0 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing[6],
        paddingVertical: spacing[4],
    },
    headerTitle: {
        fontFamily,
        fontSize: typography.size.xl,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    content: { flex: 1 },
    scrollContent: { paddingHorizontal: spacing[6], paddingBottom: 160 },
    sectionContainer: { marginTop: spacing[2], marginBottom: spacing[8] },
    
    searchCard: {
        paddingVertical: spacing[4],
        borderBottomWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
        marginBottom: spacing[4],
    },
    formTitle: {
        fontFamily,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.black,
        marginBottom: spacing[4],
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
    searchBtn: {
        height: 52,
        borderRadius: radii.lg,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.sm,
    },
    searchBtnText: {
        fontFamily,
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.white,
    },
    
    userListContainer: { gap: spacing[4] },
    userCard: {
        paddingVertical: spacing[5],
        borderBottomWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
        marginBottom: spacing[2],
    },
    userInfoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        marginBottom: spacing[4],
    },
    userAvatarBlock: {
        width: 44,
        height: 44,
        borderRadius: radii.sm,
        backgroundColor: colors.black,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: colors.white,
        fontWeight: typography.weight.bold,
        fontSize: typography.size.lg,
        fontFamily,
    },
    userRowUsername: {
        fontSize: typography.size.base,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    userRowEmail: {
        fontSize: typography.size.sm,
        color: colors.textMuted,
        marginTop: 2,
    },
    statusBadge: {
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1],
        borderRadius: radii.full,
    },
    statusBadgeText: {
        fontSize: 10,
        fontWeight: typography.weight.bold,
        color: colors.black,
        fontFamily,
    },
    
    userStatsRow: {
        flexDirection: 'row',
        gap: spacing[4],
        marginBottom: spacing[4],
        paddingTop: spacing[4],
        borderTopWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    userStatBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.bgSecondary,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[2],
        borderRadius: radii.md,
    },
    userStatText: {
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
        color: colors.black,
    },
    
    banBtn: {
        flexDirection: 'row',
        height: 48,
        borderRadius: radii.lg,
        justifyContent: 'center',
        alignItems: 'center',
    },
    banBtnText: {
        fontFamily,
        fontSize: typography.size.sm,
        fontWeight: typography.weight.bold,
    },
    
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[12],
    },
    emptyText: {
        marginTop: spacing[4],
        fontFamily,
        fontSize: typography.size.sm,
        color: colors.textMuted,
    },
});
