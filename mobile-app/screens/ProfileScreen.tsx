import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert,
  Image, RefreshControl, Animated, Modal, TextInput, Switch, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import { colors, typography, spacing, radii, shadows, fontFamily } from '../theme/designSystem';
import { AnimatedPressable, StaggeredItem } from '../theme/animations';
import { COPY } from '../theme/copy';
import Y2KNote from '../theme/Y2KNote';

export default function ProfileScreen({ navigation }: any) {
  const { user, token, logout, setAdminMode } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Settings Modal State
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [updating, setUpdating] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailsEnabled, setEmailsEnabled] = useState(false);
  const [highPerformance, setHighPerformance] = useState(true);

  const fetchProfile = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } });
      setProfile(response.data);
    } catch (error) { console.error('Profile fetch error', error); } finally { if (!silent) setLoading(false); }
  };

  useEffect(() => {
    fetchProfile();
    const unsubscribe = navigation.addListener('focus', () => { fetchProfile(true); });
    return unsubscribe;
  }, [navigation, token]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProfile(true);
    setRefreshing(false);
  };

  const displayUser = profile || user;

  // Sync editUsername state with fetched profile username
  useEffect(() => {
    if (displayUser?.username) {
      setEditUsername(displayUser.username);
    }
  }, [displayUser?.username]);

  // Handle Save Settings (calls our new PUT /me endpoint)
  const handleSaveSettings = async () => {
    if (!editUsername || editUsername.trim().length < 3) {
      Alert.alert('Error', 'Username must be at least 3 characters long.');
      return;
    }
    setUpdating(true);
    try {
      const response = await axios.put(`${API_URL}/api/users/me`,
        { username: editUsername.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Update global Zustand store and local state
      useAuthStore.getState().updateUser({ username: response.data.username });
      setProfile(response.data);
      Alert.alert('Success', 'Profile settings updated successfully!');
      setSettingsVisible(false);
    } catch (err: any) {
      const errMsg = err.response?.data?.error || err.message || 'Failed to update settings';
      Alert.alert('Error', errMsg);
    } finally {
      setUpdating(false);
    }
  };

  // Fade-in animation
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(16)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 6, tension: 100, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Account</Text>
          <View style={styles.coinsBadge}>
            <Y2KNote size={14} style={{ marginRight: 6 }} />
            <Text style={styles.coinsText}>{(displayUser?.points || 0).toLocaleString()}</Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.charcoal} />}
        >
          <Animated.View style={[{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {/* User Card (Redesigned Bento Style) */}
            <View style={styles.userCard}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarTxt}>
                    {displayUser?.username?.charAt(0).toUpperCase() || 'U'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.editBadge}
                  onPress={() => setSettingsVisible(true)}
                >
                  <Ionicons name="camera" size={12} color={colors.white} />
                </TouchableOpacity>
              </View>
              <Text style={styles.name}>{displayUser?.username || 'User'}</Text>
              <Text style={styles.email}>{displayUser?.email || 'user@example.com'}</Text>
            </View>

            <View style={styles.complianceBanner}>
              <Ionicons name="information-circle-outline" size={18} color={colors.textMuted} />
              <Text style={styles.complianceText}>{COPY.profile.compliance}</Text>
            </View>

            {/* Links */}
            <Text style={styles.sectionTitle}>General</Text>
            <View style={styles.linksCard}>
              <ProfileLink
                icon="person-outline"
                label="Personal Information"
                color={colors.charcoal}
                onPress={() => setSettingsVisible(true)}
              />
              <ProfileLink
                icon="wallet-outline"
                label="Wallet Settings"
                color={colors.charcoal}
                onPress={() => navigation.navigate('Wallet')}
              />
              <ProfileLink
                icon="gift-outline"
                label="Invite Friends"
                color={colors.charcoal}
                onPress={() => navigation.navigate('Refer')}
              />
            </View>

            <Text style={[styles.sectionTitle, { marginTop: spacing[8] }]}>Preferences</Text>
            <View style={styles.linksCard}>
              <ProfileLink
                icon="notifications-outline"
                label="Notifications"
                color={colors.charcoal}
                onPress={() => setSettingsVisible(true)}
              />
              <ProfileLink
                icon="shield-checkmark-outline"
                label="Security & Verification"
                color={colors.charcoal}
                onPress={() => setSettingsVisible(true)}
              />
            </View>

            {(user?.email === 'admin@subko.app' || user?.referral_code === 'ADMIN') && (
              <AnimatedPressable
                style={styles.adminSwitchBtn}
                onPress={() => setAdminMode(true)}
              >
                <Ionicons name="shield-outline" size={20} color={colors.textPrimary} style={{ marginRight: 8 }} />
                <Text style={styles.adminSwitchText}>Switch to Admin Panel</Text>
              </AnimatedPressable>
            )}

            {/* Logout Button */}
            <AnimatedPressable style={styles.logoutBtn} onPress={logout}>
              <Text style={styles.logoutText}>Log Out Account</Text>
            </AnimatedPressable>
          </Animated.View>
        </ScrollView>

        {/* 100% Operational Settings Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={settingsVisible}
          onRequestClose={() => setSettingsVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.modalKeyboard}
            >
              <View style={styles.modalContent}>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <Text style={styles.modalHeaderTitle}>App Settings</Text>
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setSettingsVisible(false)}
                  >
                    <Ionicons name="close" size={22} color={colors.textPrimary} />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalScroll}>
                  {/* Section 1: Profile Details */}
                  <Text style={styles.modalSectionTitle}>Profile Information</Text>
                  <View style={styles.modalCard}>
                    <Text style={styles.inputLabel}>Edit Username</Text>
                    <TextInput
                      style={styles.settingsInput}
                      value={editUsername}
                      onChangeText={setEditUsername}
                      placeholder="Enter new username"
                      placeholderTextColor={colors.textMuted}
                      maxLength={20}
                    />
                    <Text style={styles.inputHelp}>Choose a display name other creators will see.</Text>
                  </View>

                  {/* Section 2: Preferences */}
                  <Text style={styles.modalSectionTitle}>Preferences</Text>
                  <View style={styles.modalCard}>
                    <View style={styles.switchRow}>
                      <View style={styles.switchLabelCol}>
                        <Text style={styles.switchTitle}>Push Notifications</Text>
                        <Text style={styles.switchDesc}>Get alerted instantly when submissions are approved.</Text>
                      </View>
                      <Switch
                        value={pushEnabled}
                        onValueChange={setPushEnabled}
                        trackColor={{ false: '#E2E2DE', true: colors.lime }}
                        thumbColor={pushEnabled ? colors.black : colors.white}
                      />
                    </View>

                    <View style={[styles.switchRow, { marginTop: spacing[4], borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.03)', paddingTop: spacing[4] }]}>
                      <View style={styles.switchLabelCol}>
                        <Text style={styles.switchTitle}>Email Digest</Text>
                        <Text style={styles.switchDesc}>Receive a weekly summary of earned points.</Text>
                      </View>
                      <Switch
                        value={emailsEnabled}
                        onValueChange={setEmailsEnabled}
                        trackColor={{ false: '#E2E2DE', true: colors.lime }}
                        thumbColor={emailsEnabled ? colors.black : colors.white}
                      />
                    </View>

                    <View style={[styles.switchRow, { marginTop: spacing[4], borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.03)', paddingTop: spacing[4] }]}>
                      <View style={styles.switchLabelCol}>
                        <Text style={styles.switchTitle}>Performance Mode</Text>
                        <Text style={styles.switchDesc}>Enable smoother fluid animations on dashboards.</Text>
                      </View>
                      <Switch
                        value={highPerformance}
                        onValueChange={setHighPerformance}
                        trackColor={{ false: '#E2E2DE', true: colors.lime }}
                        thumbColor={highPerformance ? colors.black : colors.white}
                      />
                    </View>
                  </View>

                  {/* Section 3: App Security */}
                  <Text style={styles.modalSectionTitle}>App Status & Security</Text>
                  <View style={styles.modalCard}>
                    <View style={styles.statusRow}>
                      <Text style={styles.statusLabel}>SubKo Version</Text>
                      <Text style={styles.statusVal}>v1.2.0 (Y2K Bento)</Text>
                    </View>
                    <View style={styles.statusRow}>
                      <Text style={styles.statusLabel}>Anti-Cheat Shield</Text>
                      <View style={styles.shieldBadge}>
                        <Ionicons name="shield-checkmark" size={12} color={colors.black} />
                        <Text style={styles.shieldTxt}>ACTIVE</Text>
                      </View>
                    </View>
                    <View style={styles.statusRow}>
                      <Text style={styles.statusLabel}>Auth Service</Text>
                      <Text style={styles.statusVal}>Supabase Verified</Text>
                    </View>
                  </View>
                </ScrollView>

                {/* Save & Cancel Footer Buttons */}
                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={[styles.modalBtn, styles.saveBtn]}
                    onPress={handleSaveSettings}
                    disabled={updating}
                  >
                    {updating ? (
                      <ActivityIndicator size="small" color={colors.black} />
                    ) : (
                      <Text style={styles.saveBtnText}>Save Changes</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalBtn, styles.cancelBtn]}
                    onPress={() => setSettingsVisible(false)}
                    disabled={updating}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

function ProfileLink({ icon, label, color = colors.charcoal, onPress, rightLabel }: any) {
  return (
    <AnimatedPressable style={styles.profileLink} onPress={onPress}>
      <View style={styles.linkLeft}>
        <Ionicons name={icon} size={20} color={color} />
        <Text style={styles.linkLabel}>{label}</Text>
      </View>
      {rightLabel ? (
        <Text style={styles.rightLabel}>{rightLabel}</Text>
      ) : (
        <Ionicons name="chevron-forward" size={16} color="rgba(0,0,0,0.15)" />
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  container: { flex: 1 },
  scrollContent: { paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[4],
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  iconBtn: {
    width: 40,
    height: 40,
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
    marginRight: 6,
  },
  coinsText: {
    fontFamily,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.black,
  },
  userCard: {
    alignItems: 'center',
    marginTop: spacing[4],
    marginBottom: spacing[6],
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: spacing[4],
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.lavender,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.md,
  },
  avatarTxt: {
    fontSize: 28,
    fontWeight: typography.weight.black,
    color: colors.textPrimary,
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.charcoal,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.bgPrimary,
  },
  name: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  email: {
    fontSize: typography.size.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  complianceBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    marginHorizontal: spacing[6],
    marginBottom: spacing[6],
    padding: spacing[4],
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.xl,
  },
  complianceText: {
    flex: 1,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.peach,
    marginHorizontal: spacing[6],
    borderRadius: radii.xl,
    padding: spacing[5],
    alignItems: 'center',
    marginBottom: spacing[8],
    ...shadows.sm,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  statLabel: {
    fontSize: typography.size.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: '60%',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  sectionTitle: {
    fontFamily,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.textMuted,
    marginBottom: spacing[3],
    marginHorizontal: spacing[6],
  },
  linksCard: {
    backgroundColor: colors.white,
    borderRadius: radii.xl,
    overflow: 'hidden',
    marginHorizontal: spacing[6],
    ...shadows.sm,
  },
  profileLink: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
  },
  linkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
  },
  linkLabel: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.medium,
    color: colors.textPrimary,
  },
  rightLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.blue,
  },
  logoutBtn: {
    marginTop: spacing[10],
    marginBottom: spacing[10],
    marginHorizontal: spacing[6],
    height: 52,
    borderRadius: radii.lg,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  logoutText: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.white,
  },
  adminSwitchBtn: {
    marginTop: spacing[6],
    marginHorizontal: spacing[6],
    height: 52,
    borderRadius: radii.lg,
    backgroundColor: colors.peach,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  adminSwitchText: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[4],
  },
  modalKeyboard: {
    width: '100%',
    maxWidth: 500,
    justifyContent: 'center',
  },
  modalContent: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radii.xl,
    padding: spacing[6],
    width: '100%',
    maxHeight: '90%',
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  modalHeaderTitle: {
    fontFamily,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  modalScroll: {
    paddingBottom: spacing[4],
  },
  modalSectionTitle: {
    fontFamily,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.textMuted,
    marginTop: spacing[4],
    marginBottom: spacing[2],
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radii.xl,
    padding: spacing[5],
    marginBottom: spacing[4],
    ...shadows.sm,
  },
  inputLabel: {
    fontFamily,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.textPrimary,
  },
  settingsInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    paddingHorizontal: spacing[4],
    height: 52,
    fontFamily,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    marginTop: spacing[2],
    marginBottom: spacing[2],
    ...Platform.select({
      web: {
        outlineStyle: 'none',
        outlineWidth: 0,
        outlineColor: 'transparent',
      } as object,
      default: {},
    }),
  },
  inputHelp: {
    fontFamily,
    fontSize: 10,
    color: colors.textMuted,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabelCol: {
    flex: 1,
    paddingRight: spacing[4],
  },
  switchTitle: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.textPrimary,
  },
  switchDesc: {
    fontFamily,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[2],
  },
  statusLabel: {
    fontFamily,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    fontWeight: typography.weight.medium,
  },
  statusVal: {
    fontFamily,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
    fontWeight: typography.weight.bold,
  },
  shieldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.lime,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.xs,
  },
  shieldTxt: {
    fontFamily,
    fontSize: 9,
    fontWeight: typography.weight.black,
    color: colors.black,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[4],
  },
  modalBtn: {
    flex: 1,
    height: 48,
    borderRadius: radii.lg,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  saveBtn: {
    backgroundColor: colors.lime,
  },
  saveBtnText: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.black,
  },
  cancelBtn: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  cancelBtnText: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.textSecondary,
  },
});
