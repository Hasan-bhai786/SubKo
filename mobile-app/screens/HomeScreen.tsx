import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { API_URL } from '../config';
import {
  colors, typography, spacing, radii, shadows, fontFamily, animation,
} from '../theme/designSystem';
import { AnimatedPressable, StaggeredItem } from '../theme/animations';
import { COPY } from '../theme/copy';
import Y2KCharacter from '../theme/Y2KCharacter';
import Y2KNote from '../theme/Y2KNote';
import Y2KAlertPopup from '../theme/Y2KAlertPopup';
import Y2KCelebrationOverlay from '../theme/Y2KCelebrationOverlay';
import ConfettiCannon from 'react-native-confetti-cannon';
import { Audio } from 'expo-av';



function useCardAnimation(delay = 0) {
  const fade = React.useRef(new Animated.Value(0)).current;
  const translateY = React.useRef(new Animated.Value(20)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: animation.duration.slow, useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, ...animation.spring.soft, useNativeDriver: true }),
      ]).start();
    }, delay);
    return () => clearTimeout(timer);
  }, []);

  return { opacity: fade, transform: [{ translateY }] };
}

function ActionBtn({
  icon, label, bg, iconColor, onPress, delay = 0,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  bg: string;
  iconColor?: string;
  onPress: () => void;
  delay?: number;
}) {
  const anim = useCardAnimation(delay);
  const ic = iconColor || colors.black;

  return (
    <Animated.View style={[{ ...anim, flex: 1, alignItems: 'center' }]}>
      <AnimatedPressable
        style={[styles.actionBtn, { backgroundColor: bg }]}
        onPress={onPress}
        scaleTo={animation.pressScale}
      >
        <Ionicons name={icon} size={24} color={ic} style={{ marginBottom: 4 }} />
        <Text style={[styles.actionLabel, { color: ic }]}>{label}</Text>
      </AnimatedPressable>
    </Animated.View>
  );
}

function BalanceCard({ points }: { points: number }) {
  const anim = useCardAnimation(80);

  return (
    <Animated.View style={[{ ...anim }, styles.balanceCardOuter]}>
      <View style={[styles.balanceCard, { backgroundColor: colors.pink }]}>
        <View style={styles.balanceInner}>
          <Text style={styles.balanceLabel}>Your Balance</Text>
          <Text style={styles.balanceAmount}>{points.toLocaleString()} BUG's</Text>
          <Text style={styles.parityLabel}>~₹{points.toLocaleString()} INR (1 BUG = ₹1.00 INR)</Text>
          <View style={[styles.chip, { backgroundColor: colors.white }]}>
            <View style={styles.chipDot} />
            <Text style={styles.chipText}>POINTS ECONOMY</Text>
            <Ionicons name="chevron-down" size={12} color={colors.black} />
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const TX_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  earn: 'wallet-outline',
  reward: 'gift-outline',
  topup: 'cash-outline',
  spend: 'heart-outline',
  refund: 'return-down-back-outline',
};

function TransactionItem({ item, index }: { item: any; index: number }) {
  const isPositive = item.amount > 0;
  const date = item.created_at
    ? new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '';

  return (
    <StaggeredItem index={index} style={styles.transactionItem}>
      <View style={styles.transactionLeft}>
        <View style={styles.transactionIconBg}>
          <Ionicons name={TX_ICONS[item.type] || 'ellipse-outline'} size={20} color={colors.white} />
        </View>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionName} numberOfLines={1}>
            {item.description || item.type}
          </Text>
          <Text style={styles.transactionDate}>{date}</Text>
        </View>
      </View>
      <View style={styles.transactionRight}>
        <Text style={[styles.transactionAmount, isPositive ? styles.positiveAmount : styles.negativeAmount]}>
          {isPositive ? '+' : '-'}{Math.abs(item.amount)}
        </Text>
        <Text style={styles.transactionType}>{item.type}</Text>
      </View>
    </StaggeredItem>
  );
}

export default function HomeScreen({ navigation }: any) {
  const { user, token, justLoggedIn, setJustLoggedIn } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);

  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (justLoggedIn) {
      // Play celebration sound
      Audio.Sound.createAsync({ uri: 'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3' })
        .then(({ sound }) => sound.playAsync())
        .catch(() => {});

      setShowConfetti(true);
      
      const timer = setTimeout(() => {
        setShowWelcomePopup(true);
        setJustLoggedIn(false);
      }, 1000); // Show popup after 1s
      
      const timer2 = setTimeout(() => {
        setShowConfetti(false);
      }, 5000); // Hide confetti after 5s

      return () => {
        clearTimeout(timer);
        clearTimeout(timer2);
      };
    }
  }, [justLoggedIn, setJustLoggedIn]);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const [txRes, tasksRes] = await Promise.all([
        axios.get(`${API_URL}/api/transactions`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/api/tasks`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setTransactions((txRes.data || []).slice(0, 6));
      setTasks(tasksRes.data || []);
    } catch {
      setTransactions([]);
      setTasks([]);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
    const unsub = navigation.addListener('focus', fetchData);
    return unsub;
  }, [navigation, fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const headerAnim = useCardAnimation(0);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.black} />
        }
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[{ ...headerAnim }, styles.header]}>
          <Text style={styles.greeting}>Home</Text>
          <View style={styles.coinsBadge}>
            <Y2KNote size={14} style={{ marginRight: 6 }} />
            <Text style={styles.coinsText}>{(user?.points || 0).toLocaleString()}</Text>
          </View>
        </Animated.View>

        <View style={styles.tasksSection}>
          <Text style={styles.sectionTitle}>{COPY.home.tasksTitle}</Text>
          
          {/* VIP Sliding Banners */}
          {tasks.filter(t => t.is_vip).length > 0 && (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              snapToInterval={300 + spacing[4]}
              decelerationRate="fast"
              contentContainerStyle={styles.vipBannerContainer}
            >
              {tasks.filter(t => t.is_vip).map((task, i) => (
                <AnimatedPressable
                  key={`vip-${task.id}`}
                  style={[styles.vipCard, { backgroundColor: colors.black }]}
                  onPress={() => navigation.navigate('TaskScreen', { task })}
                  scaleTo={animation.pressScale}
                >
                  <View style={styles.vipHeader}>
                    <View style={styles.taskBadgeVip}>
                      <Ionicons name="sparkles" size={12} color={colors.black} style={{ marginRight: 4 }} />
                      <Text style={styles.taskBadgeText}>PREMIUM</Text>
                    </View>
                    <Ionicons name={task.platform === 'instagram' ? 'logo-instagram' : 'logo-youtube'} size={24} color={colors.white} />
                  </View>
                  <Text style={styles.vipTitle} numberOfLines={2}>{task.title}</Text>
                  <View style={styles.vipFooter}>
                    <Text style={styles.vipReward}>+{task.reward_points} BUG's</Text>
                  </View>
                </AnimatedPressable>
              ))}
            </ScrollView>
          )}

          {tasks.filter(t => !t.is_vip).length === 0 ? (
            <View style={styles.emptyTx}>
              <Y2KCharacter type="bored" size={70} animate={true} style={{ marginBottom: spacing[3] }} />
              <Text style={styles.emptyTxText}>{COPY.home.tasksEmpty}</Text>
            </View>
          ) : (
            tasks.filter(t => !t.is_vip).map((task, i) => {
              const CARD_BG_COLORS = [colors.blue, colors.lavender, colors.peach, colors.lime, colors.bgSecondary];
              const CARD_TEXT_COLORS = [colors.white, colors.black, colors.black, colors.black, colors.black];
              const CARD_BADGE_BGS = ['rgba(255,255,255,0.25)', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0.08)'];
              const CARD_MUTED_COLORS = ['rgba(255,255,255,0.7)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.5)'];

              const colorIdx = i % CARD_BG_COLORS.length;
              const cardBg = CARD_BG_COLORS[colorIdx];
              const cardText = CARD_TEXT_COLORS[colorIdx];
              const cardBadgeBg = CARD_BADGE_BGS[colorIdx];
              const cardMuted = CARD_MUTED_COLORS[colorIdx];

              return (
                <StaggeredItem key={task.id} index={i} style={styles.taskCard}>
                  <AnimatedPressable
                    style={[
                      styles.taskCardInner,
                      {
                        backgroundColor: cardBg,
                        flexDirection: 'column',
                        alignItems: 'stretch',
                        padding: spacing[5],
                        height: 140,
                        justifyContent: 'space-between',
                      }
                    ]}
                    onPress={() => navigation.navigate('TaskScreen', { task })}
                    scaleTo={animation.pressScale}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={[styles.taskBadge, { backgroundColor: cardBadgeBg }]}>
                        <Text style={[styles.taskBadgeText, { color: cardText }]}>TASK</Text>
                      </View>
                      <Ionicons name={task.platform === 'instagram' ? 'logo-instagram' : 'logo-youtube'} size={22} color={cardText} />
                    </View>

                    <Text style={[styles.taskTitle, { color: cardText, fontSize: typography.size.lg, fontWeight: '700' }]} numberOfLines={1}>
                      {task.title}
                    </Text>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontFamily, fontSize: typography.size.xs, fontWeight: '700', color: cardMuted }}>
                        CLICK TO START
                      </Text>
                      <Text style={[styles.taskReward, { color: cardText, fontWeight: '800', fontSize: typography.size.base, marginTop: 0 }]}>
                        +{task.reward_points} BUG's
                      </Text>
                    </View>
                  </AnimatedPressable>
                </StaggeredItem>
              );
            })
          )}
        </View>

        <View style={styles.transactionsSection}>
          <Text style={styles.sectionTitle}>{COPY.home.transactionsTitle}</Text>
          <View style={styles.transactionList}>
            {transactions.length === 0 ? (
              <View style={styles.emptyTx}>
                <Y2KCharacter type="sensitive" size={70} animate={true} style={{ marginBottom: spacing[3] }} />
                <Text style={styles.emptyTxText}>{COPY.home.transactionsEmpty}</Text>
              </View>
            ) : (
              transactions.map((tx, i) => (
                <TransactionItem key={tx.id || i} item={tx} index={i} />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* Celebration Overlay (Sparkles) */}
      <Y2KCelebrationOverlay active={showWelcomePopup} type="explode" showText={false} />

      {/* Welcome Popup */}
      <Y2KAlertPopup
        visible={showWelcomePopup}
        onClose={() => setShowWelcomePopup(false)}
        characterType="none"
        title="Welcome Back!"
        description="Logged in successfully! Ready to discover creators and earn rewards?"
        actionText="Let's Go!"
      />

      {showConfetti && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, transform: [{ scale: 1.4 }] }} pointerEvents="none">
          <ConfettiCannon
            count={120}
            origin={{x: 200, y: -20}}
            explosionSpeed={350}
            fallSpeed={3500}
            fadeOut={true}
            autoStart={true}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingBottom: 100,
    paddingHorizontal: spacing[6],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing[4],
    marginBottom: spacing[6],
  },
  greeting: {
    fontFamily,
    fontSize: 24,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    letterSpacing: typography.tracking.tight,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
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
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.pink,
    borderWidth: 2,
    borderColor: colors.white,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
    padding: 3,
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: radii.sm - 3,
    backgroundColor: colors.lavender,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceCardOuter: {
    marginBottom: spacing[6],
  },
  balanceCard: {
    borderRadius: radii['2xl'],
    padding: spacing[6],
    ...shadows.md,
  },
  balanceInner: {
    flex: 1,
    justifyContent: 'center',
  },
  balanceLabel: {
    fontFamily,
    color: 'rgba(0,0,0,0.65)',
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    marginBottom: spacing[2],
  },
  balanceAmount: {
    fontFamily,
    color: colors.black,
    fontSize: typography.size['3xl'],
    fontWeight: typography.weight.black,
    letterSpacing: typography.tracking.tight,
    marginBottom: spacing[1],
  },
  parityLabel: {
    fontFamily,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.black,
    opacity: 0.8,
    marginBottom: spacing[4],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.full,
    alignSelf: 'flex-start',
    gap: 6,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.blue,
  },
  chipText: {
    fontFamily,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.black,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginBottom: spacing[8],
  },
  actionBtn: {
    width: 96,
    height: 84,
    borderRadius: radii.lg,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
    paddingTop: spacing[1],
    paddingBottom: spacing[1],
  },
  actionLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: typography.weight.bold,
    textAlign: 'center',
  },
  tasksSection: {
    marginBottom: spacing[8],
    gap: spacing[3],
  },
  taskCard: {
    marginBottom: spacing[2],
  },
  taskCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radii.xl,
    padding: spacing[4],
    gap: spacing[3],
    ...shadows.sm,
  },
  taskBadge: {
    backgroundColor: colors.lime,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  taskBadgeVip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.peach,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  taskBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: typography.weight.bold,
    color: colors.black,
  },
  vipBannerContainer: {
    paddingBottom: spacing[4],
    gap: spacing[4],
  },
  vipCard: {
    width: 300,
    height: 160,
    borderRadius: radii.xl,
    padding: spacing[5],
    justifyContent: 'space-between',
    ...shadows.md,
  },
  vipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vipTitle: {
    fontFamily,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.white,
    lineHeight: 28,
  },
  vipFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vipReward: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.black,
    color: colors.peach,
  },
  taskCardBody: {
    flex: 1,
  },
  taskTitle: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  taskReward: {
    fontFamily,
    fontSize: typography.size.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing[4],
  },
  taskCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.lime,
    borderRadius: radii['2xl'],
    padding: spacing[5],
    ...shadows.md,
  },
  taskCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    flex: 1,
  },
  taskIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(0,0,0,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  taskCtaTitle: {
    fontFamily,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.black,
  },
  taskCtaSub: {
    fontFamily,
    fontSize: typography.size.xs,
    color: 'rgba(0,0,0,0.55)',
    marginTop: 2,
  },
  transactionsSection: {
    marginTop: spacing[2],
  },
  transactionList: {
    gap: 0,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    backgroundColor: colors.white,
    borderRadius: radii.md,
    marginBottom: spacing[2],
    ...shadows.sm,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    flex: 1,
    marginRight: spacing[3],
  },
  transactionIconBg: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.black,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionInfo: {
    flex: 1,
    gap: 2,
  },
  transactionName: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  transactionDate: {
    fontFamily,
    fontSize: typography.size.xs,
    color: colors.textMuted,
  },
  transactionRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  transactionAmount: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
  },
  positiveAmount: {
    color: colors.textPrimary,
  },
  negativeAmount: {
    color: colors.pink,
  },
  transactionType: {
    fontFamily,
    fontSize: typography.size.xs,
    color: colors.textMuted,
    textTransform: 'capitalize',
  },
  emptyTx: {
    backgroundColor: colors.white,
    borderRadius: radii.xl,
    padding: spacing[8],
    alignItems: 'center',
  },
  emptyTxText: {
    fontFamily,
    fontSize: typography.size.sm,
    color: colors.textMuted,
  },
});
