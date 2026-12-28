import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Share,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import GlassBackground from '../components/GlassBackground';
import GlassCard from '../components/GlassCard';
import Header from '../components/Header';
import { useTheme } from '../components/ThemeContext';
import { useRaidStore } from '../store/useRaidStore';
import { useRoutineStore } from '../store/useRoutineStore';
import {
  BossHealthBar,
  HalftoneBoss,
  MemberAvatarAura,
} from '../components/BossArtwork';
import {
  COSMETIC_LOOT,
  getCosmeticById,
  getRarityColor,
  WEEKLY_BOSSES,
} from '../constants/bosses';
import { getCategoryById } from '../constants/categories';
import { fontFamily } from '../constants/typography';
import { getDaysLeftInWeek } from '../utils/raidEngine';
import {
  triggerLightHaptic,
  triggerMediumHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '../utils/haptics';
import { CosmeticSlot } from '../types/raid';

type RaidSubTab = 'arena' | 'log' | 'loot';

export default function RaidScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const {
    party,
    unlockedLootIds,
    equipped,
    playerId,
    isLoading,
    isSyncing,
    isOnline,
    loadRaid,
    refreshRemoteRaid,
    startNewParty,
    joinPartyByCode,
    leaveParty,
    triggerCounterAttack,
    summonNextBossAction,
    equipCosmetic,
  } = useRaidStore();

  const { routines, loadRoutines, updateRoutine } = useRoutineStore();

  const [subTab, setSubTab] = useState<RaidSubTab>('arena');
  const [partyNameInput, setPartyNameInput] = useState('Clã Solar');
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [withAllies, setWithAllies] = useState(true);
  const [joinError, setJoinError] = useState<string | null>(null);

  // Animation triggers for the boss canvas
  const [hitNonce, setHitNonce] = useState(0);
  const [lastDamage, setLastDamage] = useState<number | null>(null);
  const [lastHitCrit, setLastHitCrit] = useState(false);
  const [counterNonce, setCounterNonce] = useState(0);
  const [bannerFeedback, setBannerFeedback] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadRaid();
      loadRoutines();
    }, [])
  );

  const todayDayOfWeek = new Date().getDay();
  const todayPendingRoutines = useMemo(() => {
    return routines.filter(
      (r) =>
        !r.isPaused &&
        !r.isCompleted &&
        (!Array.isArray(r.days) || r.days.length === 0 || r.days.includes(todayDayOfWeek))
    );
  }, [routines, todayDayOfWeek]);

  const showTempBanner = (msg: string) => {
    setBannerFeedback(msg);
    setTimeout(() => {
      setBannerFeedback((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  const handleCreateParty = async () => {
    triggerMediumHaptic();
    await startNewParty(partyNameInput, { withAllies });
    showTempBanner('Sala criada! Conclua hábitos para causar dano no chefão.');
  };

  const handleJoinParty = async () => {
    setJoinError(null);
    triggerLightHaptic();
    const res = await joinPartyByCode(inviteCodeInput);
    if (!res.success) {
      setJoinError(res.error || 'Não foi possível entrar na sala.');
      triggerWarningHaptic();
    } else {
      setInviteCodeInput('');
      triggerSuccessHaptic();
      showTempBanner('Você entrou na Raid cooperativa!');
    }
  };

  const handleQuickStrike = async (routineId: string) => {
    const routine = routines.find((r) => r.id === routineId);
    if (!routine || !party || party.boss.defeated) return;

    await updateRoutine({
      ...routine,
      progress: routine.goal,
      isCompleted: true,
    });

    // Give Zustand a tick to resolve attackWithRoutine triggered inside updateRoutine
    setTimeout(() => {
      const atk = useRaidStore.getState().lastAttack;
      if (atk && atk.applied) {
        setLastDamage(atk.damage);
        setLastHitCrit(atk.isCrit);
        setHitNonce((n) => n + 1);
        if (atk.bossDefeated) {
          triggerSuccessHaptic();
          showTempBanner(`🏆 ${atk.bossName} derrotado! Novo loot desbloqueado no Cofre.`);
        } else if (atk.isCrit) {
          triggerMediumHaptic();
          showTempBanner(`🔥 CRÍTICO! -${atk.damage} HP em ${atk.bossName}!`);
        } else {
          triggerLightHaptic();
          showTempBanner(
            `${atk.isWeakness ? '⚡ Super efetivo! ' : ''}-${atk.damage} HP em ${atk.bossName}`
          );
        }
      }
    }, 60);
  };

  const handleTriggerCounterAttack = async () => {
    if (!party || party.boss.defeated) return;
    const missedCount = Math.max(1, todayPendingRoutines.length);
    const res = await triggerCounterAttack(missedCount);
    if (res && res.triggered) {
      setCounterNonce((n) => n + 1);
      triggerWarningHaptic();
      showTempBanner(
        `⚡ ${res.bossName} usou ${res.attackName}! -${res.damagePerMember} HP em todo o grupo.`
      );
    }
  };

  const handleShareCode = async () => {
    if (!party) return;
    triggerLightHaptic();
    try {
      await Share.share({
        message: `Entre na minha Raid do Florescer contra ${party.boss.name}! Use o código da sala: ${party.code}`,
      });
    } catch {}
  };

  const handleLeaveParty = () => {
    Alert.alert(
      'Sair da Raid atual?',
      'Seu loot cosmético desbloqueado continuará salvo na sua conta.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: () => leaveParty(),
        },
      ]
    );
  };

  const daysLeft = getDaysLeftInWeek();
  const boss = party?.boss;
  const hpRatio = boss && boss.maxHp > 0 ? boss.currentHp / boss.maxHp : 0;

  const sortedMembers = useMemo(() => {
    if (!party) return [];
    return [...party.members].sort((a, b) => b.totalDamage - a.totalDamage);
  }, [party]);

  if (isLoading) {
    return (
      <GlassBackground>
        <SafeAreaView style={styles.centered}>
          <ActivityIndicator size="large" color="#E85D22" />
        </SafeAreaView>
      </GlassBackground>
    );
  }

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safeArea}>
        <Header
          title="Raid Cooperativa"
          subtitle={party ? `${party.name} • Sala ${party.code}` : 'Boss Fight Semanal'}
          right={
            party ? (
              <TouchableOpacity
                onPress={() => {
                  triggerLightHaptic();
                  refreshRemoteRaid();
                }}
                style={[
                  styles.syncPill,
                  {
                    backgroundColor: isDark ? '#161513' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(9,8,7,0.06)',
                  },
                ]}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.syncDot,
                    { backgroundColor: isOnline ? '#10B981' : '#E85D22' },
                  ]}
                />
                <Text style={[styles.syncText, { color: theme.colors.onSurface }]}>
                  {isSyncing ? 'Sinc...' : isOnline ? 'Online' : 'Local'}
                </Text>
              </TouchableOpacity>
            ) : undefined
          }
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Floating Feedback Banner */}
          {bannerFeedback && (
            <View
              style={[
                styles.feedbackBanner,
                { backgroundColor: isDark ? '#F5F4F2' : '#090807' },
              ]}
            >
              <Ionicons
                name="flame"
                size={16}
                color="#E85D22"
                style={{ marginRight: 8 }}
              />
              <Text
                style={[
                  styles.feedbackBannerText,
                  { color: isDark ? '#090807' : '#FFFFFF' },
                ]}
              >
                {bannerFeedback}
              </Text>
            </View>
          )}

          {/* LOBBY STATE: No active party yet */}
          {!party ? (
            <View style={styles.lobbyContainer}>
              <GlassCard style={styles.lobbyHeroCard}>
                <View style={styles.lobbyBossPreview}>
                  <HalftoneBoss
                    archetype={WEEKLY_BOSSES[0].archetype}
                    hpRatio={1}
                    accentColor={WEEKLY_BOSSES[0].accentColor}
                    coreColor={WEEKLY_BOSSES[0].coreColor}
                    size={150}
                    isDark={isDark}
                  />
                </View>
                <Text style={[styles.lobbyTitle, { color: theme.colors.onSurface }]}>
                  Enfrente o Chefão Semanal
                </Text>
                <Text style={[styles.lobbySubtitle, { color: theme.colors.onSurfaceVariant }]}>
                  Cada treino, hora de estudo ou hábito concluído causa dano no boss. Se o grupo
                  vacilar no dia, o chefão contra-ataca e tira HP de todo mundo!
                </Text>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: theme.colors.onSurfaceVariant }]}>
                    NOME DO GRUPO
                  </Text>
                  <TextInput
                    value={partyNameInput}
                    onChangeText={setPartyNameInput}
                    placeholder="Ex: Clã Solar"
                    placeholderTextColor={theme.colors.placeholder}
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: theme.colors.glassInputBg,
                        color: theme.colors.onSurface,
                        borderColor: theme.colors.outline,
                      },
                    ]}
                  />
                </View>

                <TouchableOpacity
                  onPress={() => setWithAllies((prev) => !prev)}
                  style={styles.toggleRow}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        backgroundColor: withAllies ? '#E85D22' : 'transparent',
                        borderColor: withAllies ? '#E85D22' : theme.colors.onSurfaceMuted,
                      },
                    ]}
                  >
                    {withAllies && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
                  </View>
                  <Text style={[styles.toggleLabel, { color: theme.colors.onSurface }]}>
                    Incluir 2 aliados do Florescer para começar rápido
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleCreateParty}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: isDark ? '#F5F4F2' : '#090807' },
                  ]}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="flame"
                    size={18}
                    color="#E85D22"
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={[
                      styles.primaryBtnText,
                      { color: isDark ? '#090807' : '#FFFFFF' },
                    ]}
                  >
                    Criar Sala de Raid
                  </Text>
                </TouchableOpacity>
              </GlassCard>

              <GlassCard style={styles.joinCard}>
                <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                  Entrar com Código de Convite
                </Text>
                <Text style={[styles.joinHint, { color: theme.colors.onSurfaceVariant }]}>
                  Peça o código da sala para seus amigos e lutem juntos na mesma barra de vida.
                </Text>
                <View style={styles.joinRow}>
                  <TextInput
                    value={inviteCodeInput}
                    onChangeText={(t) => {
                      setInviteCodeInput(t.toUpperCase());
                      setJoinError(null);
                    }}
                    placeholder="EX: SOL482"
                    autoCapitalize="characters"
                    maxLength={8}
                    placeholderTextColor={theme.colors.placeholder}
                    style={[
                      styles.textInput,
                      styles.joinInput,
                      {
                        backgroundColor: theme.colors.glassInputBg,
                        color: theme.colors.onSurface,
                        borderColor: theme.colors.outline,
                      },
                    ]}
                  />
                  <TouchableOpacity
                    onPress={handleJoinParty}
                    style={styles.joinBtn}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.joinBtnText}>Entrar</Text>
                  </TouchableOpacity>
                </View>
                {joinError && <Text style={styles.errorText}>{joinError}</Text>}
              </GlassCard>
            </View>
          ) : (
            /* ACTIVE RAID ARENA */
            <>
              {/* Boss Arena Hero Card */}
              <GlassCard style={styles.arenaCard}>
                <View style={styles.arenaTopRow}>
                  <View style={styles.bossLevelBadge}>
                    <Text style={styles.bossLevelText}>NV. {boss?.level || 1}</Text>
                  </View>
                  <Text style={[styles.weekCountdown, { color: theme.colors.onSurfaceVariant }]}>
                    {boss?.defeated
                      ? 'Chefão derrotado!'
                      : `Faltam ${daysLeft} ${daysLeft === 1 ? 'dia' : 'dias'} na semana`}
                  </Text>
                </View>

                <View style={styles.bossCanvasRow}>
                  <HalftoneBoss
                    archetype={boss!.archetype}
                    hpRatio={hpRatio}
                    defeated={boss!.defeated}
                    accentColor={boss!.accentColor}
                    coreColor={boss!.coreColor}
                    size={172}
                    isDark={isDark}
                    hitNonce={hitNonce}
                    lastDamage={lastDamage}
                    lastHitCrit={lastHitCrit}
                    counterNonce={counterNonce}
                  />
                </View>

                <Text style={[styles.bossName, { color: theme.colors.onSurface }]}>
                  {boss!.name}
                </Text>
                <Text style={[styles.bossTitle, { color: theme.colors.onSurfaceVariant }]}>
                  {boss!.title}
                </Text>

                {/* Weakness Chips */}
                <View style={styles.weaknessRow}>
                  <Text style={[styles.weaknessLabel, { color: theme.colors.onSurfaceMuted }]}>
                    FRAQUEZAS (1.35x):
                  </Text>
                  {boss!.weakCategories.slice(0, 3).map((catId) => {
                    const cat = getCategoryById(catId);
                    return (
                      <View
                        key={catId}
                        style={[
                          styles.weaknessChip,
                          {
                            backgroundColor: isDark
                              ? 'rgba(232, 93, 34, 0.14)'
                              : '#FFF1EA',
                          },
                        ]}
                      >
                        <Ionicons
                          name={cat.icon as any}
                          size={12}
                          color="#E85D22"
                          style={{ marginRight: 4 }}
                        />
                        <Text style={styles.weaknessChipText}>
                          {cat.name.split(' ')[0]}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <BossHealthBar
                  currentHp={boss!.currentHp}
                  maxHp={boss!.maxHp}
                  accentColor={boss!.accentColor}
                  isDark={isDark}
                />

                {/* Victory Action vs Counter-Attack Action */}
                {boss!.defeated ? (
                  <TouchableOpacity
                    onPress={() => {
                      triggerSuccessHaptic();
                      summonNextBossAction();
                    }}
                    style={[
                      styles.primaryBtn,
                      { marginTop: 18, backgroundColor: '#E85D22' },
                    ]}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="sparkles"
                      size={18}
                      color="#FFFFFF"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>
                      Invocar Próximo Chefão
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.arenaActionsRow}>
                    <TouchableOpacity
                      onPress={handleShareCode}
                      style={[
                        styles.secondaryActionBtn,
                        {
                          backgroundColor: isDark ? '#201E1B' : '#F2F2F2',
                        },
                      ]}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="share-social-outline"
                        size={15}
                        color={theme.colors.onSurface}
                      />
                      <Text
                        style={[
                          styles.secondaryActionText,
                          { color: theme.colors.onSurface },
                        ]}
                      >
                        Convidar ({party.code})
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={handleTriggerCounterAttack}
                      style={[
                        styles.secondaryActionBtn,
                        {
                          backgroundColor: isDark
                            ? 'rgba(205, 64, 28, 0.16)'
                            : '#FDECE8',
                        },
                      ]}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="flash-outline" size={15} color="#CD401C" />
                      <Text style={[styles.secondaryActionText, { color: '#CD401C' }]}>
                        Contra-Ataque
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </GlassCard>

              {/* Sub-Navigation Pills */}
              <View
                style={[
                  styles.subTabBar,
                  { backgroundColor: isDark ? '#161513' : '#E6E5E2' },
                ]}
              >
                {(
                  [
                    { key: 'arena', label: 'Grupo & Golpes' },
                    { key: 'log', label: `Batalha (${party.battleLog.length})` },
                    { key: 'loot', label: `Loot (${unlockedLootIds.length})` },
                  ] as const
                ).map((tab) => {
                  const active = subTab === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      onPress={() => {
                        triggerLightHaptic();
                        setSubTab(tab.key);
                      }}
                      style={[
                        styles.subTabPill,
                        active && {
                          backgroundColor: isDark ? '#F5F4F2' : '#090807',
                        },
                      ]}
                      activeOpacity={0.85}
                    >
                      <Text
                        style={[
                          styles.subTabText,
                          {
                            color: active
                              ? isDark
                                ? '#090807'
                                : '#FFFFFF'
                              : theme.colors.onSurfaceVariant,
                          },
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* TAB 1: QUICK STRIKES & PARTY ROSTER */}
              {subTab === 'arena' && (
                <>
                  {/* Quick Strike from Today's Habits */}
                  {!boss!.defeated && (
                    <GlassCard style={styles.sectionCard}>
                      <View style={styles.sectionHeaderRow}>
                        <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                          Atacar com Hábitos de Hoje
                        </Text>
                        <Text
                          style={[
                            styles.sectionCounter,
                            { color: theme.colors.onSurfaceVariant },
                          ]}
                        >
                          {todayPendingRoutines.length} prontos
                        </Text>
                      </View>

                      {todayPendingRoutines.length === 0 ? (
                        <View style={styles.emptyStrikeBox}>
                          <Text
                            style={[
                              styles.emptyStrikeText,
                              { color: theme.colors.onSurfaceVariant },
                            ]}
                          >
                            Todos os hábitos de hoje foram concluídos! Crie um novo hábito para
                            desferir mais golpes.
                          </Text>
                          <TouchableOpacity
                            onPress={() => router.push('/new')}
                            style={styles.miniAddBtn}
                          >
                            <Text style={styles.miniAddBtnText}>+ Novo Hábito</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        todayPendingRoutines.slice(0, 5).map((r) => {
                          const isWeak =
                            !!r.category && boss!.weakCategories.includes(r.category);
                          return (
                            <TouchableOpacity
                              key={r.id}
                              onPress={() => handleQuickStrike(r.id)}
                              style={[
                                styles.strikeRow,
                                {
                                  backgroundColor: isDark ? '#1E1C19' : '#F7F7F6',
                                },
                              ]}
                              activeOpacity={0.8}
                            >
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[
                                    styles.strikeName,
                                    { color: theme.colors.onSurface },
                                  ]}
                                >
                                  {r.name}
                                </Text>
                                <Text
                                  style={[
                                    styles.strikeMeta,
                                    { color: isWeak ? '#E85D22' : theme.colors.onSurfaceVariant },
                                  ]}
                                >
                                  {isWeak
                                    ? '⚡ Fraqueza do Boss (1.35x dano)'
                                    : `Ofensiva: ${r.streak || 0}d • Meta: ${r.goal}`}
                                </Text>
                              </View>
                              <View style={styles.strikeActionPill}>
                                <Ionicons name="flash" size={13} color="#FFFFFF" />
                                <Text style={styles.strikeActionText}>Atacar</Text>
                              </View>
                            </TouchableOpacity>
                          );
                        })
                      )}
                    </GlassCard>
                  )}

                  {/* Party Roster */}
                  <GlassCard style={styles.sectionCard}>
                    <View style={styles.sectionHeaderRow}>
                      <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                        Grupo ({party.members.length})
                      </Text>
                      <TouchableOpacity onPress={handleLeaveParty}>
                        <Text style={styles.leaveText}>Sair da sala</Text>
                      </TouchableOpacity>
                    </View>

                    {sortedMembers.map((member, index) => {
                      const titleItem = getCosmeticById(member.equipped?.title);
                      const memberHpPct = Math.round((member.hp / member.maxHp) * 100);
                      const isMe = member.id === playerId;
                      return (
                        <View
                          key={member.id}
                          style={[
                            styles.memberRow,
                            index < sortedMembers.length - 1 && {
                              borderBottomWidth: 1,
                              borderBottomColor: theme.colors.outline,
                            },
                          ]}
                        >
                          <MemberAvatarAura
                            name={member.name}
                            equipped={member.equipped}
                            isStunned={member.isStunned}
                            isDark={isDark}
                          />

                          <View style={styles.memberInfo}>
                            <View style={styles.memberNameRow}>
                              <Text
                                style={[
                                  styles.memberName,
                                  { color: theme.colors.onSurface },
                                ]}
                              >
                                {member.name} {isMe ? '(Você)' : ''}
                              </Text>
                              {member.isStunned && (
                                <View style={styles.stunnedBadge}>
                                  <Text style={styles.stunnedText}>ATORDOADO</Text>
                                </View>
                              )}
                            </View>

                            {titleItem && (
                              <Text
                                style={[
                                  styles.memberTitleTag,
                                  { color: titleItem.accentColor },
                                ]}
                              >
                                {titleItem.name}
                              </Text>
                            )}

                            <View style={styles.memberHpTrack}>
                              <View
                                style={[
                                  styles.memberHpFill,
                                  {
                                    width: `${memberHpPct}%`,
                                    backgroundColor:
                                      memberHpPct <= 30 ? '#CD401C' : '#10B981',
                                  },
                                ]}
                              />
                            </View>
                          </View>

                          <View style={styles.memberStatsRight}>
                            <Text
                              style={[
                                styles.memberDamageValue,
                                { color: theme.colors.onSurface },
                              ]}
                            >
                              {member.totalDamage}
                            </Text>
                            <Text
                              style={[
                                styles.memberDamageLabel,
                                { color: theme.colors.onSurfaceMuted },
                              ]}
                            >
                              DANO • {member.hp} HP
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </GlassCard>
                </>
              )}

              {/* TAB 2: BATTLE LOG */}
              {subTab === 'log' && (
                <GlassCard style={styles.sectionCard}>
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: theme.colors.onSurface, marginBottom: 12 },
                    ]}
                  >
                    Histórico de Batalha
                  </Text>
                  {party.battleLog.length === 0 ? (
                    <Text style={{ color: theme.colors.onSurfaceVariant }}>
                      Nenhuma ação registrada ainda.
                    </Text>
                  ) : (
                    party.battleLog.map((entry) => {
                      const isDanger = entry.type === 'counterattack';
                      const isVictory = entry.type === 'victory';
                      const isCrit = entry.type === 'crit';
                      const iconName = isDanger
                        ? 'flash'
                        : isVictory
                        ? 'trophy'
                        : isCrit
                        ? 'flame'
                        : entry.type === 'heal'
                        ? 'heart'
                        : 'sparkles';
                      const badgeColor = isDanger
                        ? '#CD401C'
                        : isVictory
                        ? '#F59E0B'
                        : isCrit
                        ? '#E85D22'
                        : theme.colors.onSurface;

                      return (
                        <View
                          key={entry.id}
                          style={[
                            styles.logItem,
                            { borderBottomColor: theme.colors.outline },
                          ]}
                        >
                          <View
                            style={[
                              styles.logIconCircle,
                              {
                                backgroundColor: isDanger
                                  ? 'rgba(205,64,28,0.14)'
                                  : isDark
                                  ? '#201E1B'
                                  : '#F2F2F2',
                              },
                            ]}
                          >
                            <Ionicons name={iconName as any} size={15} color={badgeColor} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.logMessage,
                                { color: theme.colors.onSurface },
                              ]}
                            >
                              {entry.message}
                            </Text>
                            <Text
                              style={[
                                styles.logTimestamp,
                                { color: theme.colors.onSurfaceMuted },
                              ]}
                            >
                              {new Date(entry.timestamp).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </Text>
                          </View>
                        </View>
                      );
                    })
                  )}
                </GlassCard>
              )}

              {/* TAB 3: COSMETIC LOOT VAULT */}
              {subTab === 'loot' && (
                <GlassCard style={styles.sectionCard}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                    Cofre de Loot Cosmético
                  </Text>
                  <Text
                    style={[
                      styles.lootSubtitle,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                  >
                    Derrote chefões semanais para desbloquear auras, títulos e emblemas exibidos
                    para todo o grupo.
                  </Text>

                  {(['aura', 'title', 'emblem'] as CosmeticSlot[]).map((slot) => {
                    const slotLabel =
                      slot === 'aura'
                        ? 'Auras de Avatar'
                        : slot === 'title'
                        ? 'Títulos de Batalha'
                        : 'Emblemas';
                    const items = COSMETIC_LOOT.filter((c) => c.slot === slot);

                    return (
                      <View key={slot} style={styles.lootSlotSection}>
                        <Text
                          style={[
                            styles.lootSlotHeader,
                            { color: theme.colors.onSurfaceMuted },
                          ]}
                        >
                          {slotLabel.toUpperCase()}
                        </Text>

                        {items.map((item) => {
                          const unlocked = unlockedLootIds.includes(item.id);
                          const isEquipped = equipped[slot] === item.id;
                          const rarityColor = getRarityColor(item.rarity);

                          return (
                            <TouchableOpacity
                              key={item.id}
                              disabled={!unlocked}
                              onPress={() => {
                                triggerLightHaptic();
                                equipCosmetic(slot, item.id);
                              }}
                              style={[
                                styles.lootItemRow,
                                {
                                  backgroundColor: isEquipped
                                    ? isDark
                                      ? '#F5F4F2'
                                      : '#090807'
                                    : isDark
                                    ? '#1E1C19'
                                    : '#F7F7F6',
                                  opacity: unlocked ? 1 : 0.62,
                                },
                              ]}
                              activeOpacity={0.85}
                            >
                              <View
                                style={[
                                  styles.lootIconBox,
                                  {
                                    backgroundColor: unlocked
                                      ? `${item.accentColor}22`
                                      : isDark
                                      ? '#2A2825'
                                      : '#E5E4E1',
                                  },
                                ]}
                              >
                                <Ionicons
                                  name={unlocked ? (item.icon as any) : 'lock-closed'}
                                  size={18}
                                  color={unlocked ? item.accentColor : theme.colors.onSurfaceMuted}
                                />
                              </View>

                              <View style={{ flex: 1 }}>
                                <View style={styles.lootTitleRow}>
                                  <Text
                                    style={[
                                      styles.lootName,
                                      {
                                        color: isEquipped
                                          ? isDark
                                            ? '#090807'
                                            : '#FFFFFF'
                                          : theme.colors.onSurface,
                                      },
                                    ]}
                                  >
                                    {item.name}
                                  </Text>
                                  <View
                                    style={[
                                      styles.rarityBadge,
                                      { backgroundColor: `${rarityColor}22` },
                                    ]}
                                  >
                                    <Text
                                      style={[styles.rarityText, { color: rarityColor }]}
                                    >
                                      {item.rarity}
                                    </Text>
                                  </View>
                                </View>
                                <Text
                                  style={[
                                    styles.lootDesc,
                                    {
                                      color: isEquipped
                                        ? isDark
                                          ? '#615E59'
                                          : '#A8A6A2'
                                        : theme.colors.onSurfaceVariant,
                                    },
                                  ]}
                                >
                                  {unlocked ? item.description : item.unlockHint}
                                </Text>
                              </View>

                              {unlocked && (
                                <Text
                                  style={[
                                    styles.equipActionText,
                                    {
                                      color: isEquipped ? '#E85D22' : theme.colors.onSurface,
                                    },
                                  ]}
                                >
                                  {isEquipped ? 'Equipado' : 'Equipar'}
                                </Text>
                              )}
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    );
                  })}
                </GlassCard>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 118,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9999,
    borderWidth: 1,
    gap: 6,
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  syncText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    marginBottom: 14,
  },
  feedbackBannerText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
  },
  lobbyContainer: {
    gap: 16,
  },
  lobbyHeroCard: {
    padding: 22,
    alignItems: 'center',
  },
  lobbyBossPreview: {
    marginBottom: 10,
  },
  lobbyTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 22,
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: 8,
  },
  lobbySubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
  inputGroup: {
    width: '100%',
    marginBottom: 14,
  },
  inputLabel: {
    fontFamily: fontFamily.bold,
    fontSize: 10.5,
    letterSpacing: 0.9,
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fontFamily.medium,
    fontSize: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: 10,
    marginBottom: 18,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleLabel: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 13,
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 9999,
  },
  primaryBtnText: {
    fontFamily: fontFamily.bold,
    fontSize: 14.5,
  },
  joinCard: {
    padding: 20,
  },
  joinHint: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: 14,
  },
  joinRow: {
    flexDirection: 'row',
    gap: 10,
  },
  joinInput: {
    flex: 1,
    letterSpacing: 1.5,
  },
  joinBtn: {
    backgroundColor: '#E85D22',
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontFamily: fontFamily.bold,
    fontSize: 14,
  },
  errorText: {
    color: '#CD401C',
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    marginTop: 8,
  },
  arenaCard: {
    padding: 20,
    alignItems: 'center',
    marginBottom: 14,
  },
  arenaTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bossLevelBadge: {
    backgroundColor: 'rgba(232, 93, 34, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  bossLevelText: {
    color: '#E85D22',
    fontFamily: fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  weekCountdown: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  bossCanvasRow: {
    marginVertical: 6,
  },
  bossName: {
    fontFamily: fontFamily.bold,
    fontSize: 21,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  bossTitle: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    marginTop: 2,
    marginBottom: 12,
    textAlign: 'center',
  },
  weaknessRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 12,
  },
  weaknessLabel: {
    fontFamily: fontFamily.bold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  weaknessChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  weaknessChipText: {
    color: '#E85D22',
    fontFamily: fontFamily.semiBold,
    fontSize: 11.5,
  },
  arenaActionsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 16,
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 9999,
  },
  secondaryActionText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12.5,
  },
  subTabBar: {
    flexDirection: 'row',
    borderRadius: 9999,
    padding: 4,
    marginBottom: 14,
  },
  subTabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9999,
    alignItems: 'center',
  },
  subTabText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12,
  },
  sectionCard: {
    padding: 18,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    letterSpacing: -0.3,
  },
  sectionCounter: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  emptyStrikeBox: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 10,
  },
  emptyStrikeText: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  miniAddBtn: {
    backgroundColor: '#E85D22',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
  },
  miniAddBtnText: {
    color: '#FFFFFF',
    fontFamily: fontFamily.bold,
    fontSize: 12.5,
  },
  strikeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    marginBottom: 8,
    gap: 10,
  },
  strikeName: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
  },
  strikeMeta: {
    fontFamily: fontFamily.medium,
    fontSize: 11.5,
    marginTop: 2,
  },
  strikeActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E85D22',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9999,
    gap: 4,
  },
  strikeActionText: {
    color: '#FFFFFF',
    fontFamily: fontFamily.bold,
    fontSize: 12,
  },
  leaveText: {
    color: '#CD401C',
    fontFamily: fontFamily.semiBold,
    fontSize: 12.5,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberName: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
  },
  stunnedBadge: {
    backgroundColor: 'rgba(205, 64, 28, 0.16)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stunnedText: {
    color: '#CD401C',
    fontFamily: fontFamily.bold,
    fontSize: 9.5,
  },
  memberTitleTag: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11.5,
    marginTop: 1,
  },
  memberHpTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(150, 148, 144, 0.22)',
    overflow: 'hidden',
    marginTop: 6,
  },
  memberHpFill: {
    height: '100%',
    borderRadius: 3,
  },
  memberStatsRight: {
    alignItems: 'flex-end',
  },
  memberDamageValue: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  memberDamageLabel: {
    fontFamily: fontFamily.bold,
    fontSize: 9.5,
    letterSpacing: 0.4,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  logIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  logMessage: {
    fontFamily: fontFamily.medium,
    fontSize: 13.5,
    lineHeight: 19,
  },
  logTimestamp: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    marginTop: 3,
  },
  lootSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: 14,
  },
  lootSlotSection: {
    marginBottom: 16,
  },
  lootSlotHeader: {
    fontFamily: fontFamily.bold,
    fontSize: 10.5,
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  lootItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
    gap: 12,
  },
  lootIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lootTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lootName: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
  },
  rarityBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  rarityText: {
    fontFamily: fontFamily.bold,
    fontSize: 9.5,
    textTransform: 'uppercase',
  },
  lootDesc: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  equipActionText: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
  },
});
