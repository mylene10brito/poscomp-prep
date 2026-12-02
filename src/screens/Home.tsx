import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../controllers/AuthContext';
import { COLORS } from '../styles/colors';
import { getDashboardStats, getTotalQuestions, getQuestionsForToday, calculateLevel } from '../services/database';

export default function Home({ navigation }: any) {
  const { user } = useAuth();
  
  const [stats, setStats] = useState({ 
    total: 0, correct: 0, accuracy: 0, notes: 0, favorites: 0, exams: [] as any[],
    xp: 0, streak: 0, dailyGoal: 10, todayQuestions: 0 
  });
  
  const [totalDBQuestions, setTotalDBQuestions] = useState(0);
  const [pendingReviews, setPendingReviews] = useState(0); 
  const [loading, setLoading] = useState(true);

  const firstName = user?.name ? user.name.split(' ')[0] : 'Estudante';
  const userInitial = firstName.charAt(0).toUpperCase();

  // ✅ Saudação baseada no horário
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  const calculateDaysLeft = (targetDate: string | null | undefined) => {
    if (!targetDate) return null;
    try {
      const examDate = new Date(targetDate).getTime();
      const today = new Date().setHours(0, 0, 0, 0);
      const diff = examDate - today;
      const days = Math.ceil(diff / (1000 * 3600 * 24));
      return days > 0 ? days : 0;
    } catch {
      return null;
    }
  };

  const daysLeft = calculateDaysLeft(user?.target_exam_date);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        try {
          if (!user?.id) return;

          const dbStats = await getDashboardStats(user.id);
          const totalDB = await getTotalQuestions();
          const todayRevisions = await getQuestionsForToday(user.id);
          
          setStats(dbStats);
          setTotalDBQuestions(totalDB);
          setPendingReviews(todayRevisions.length);
        } catch (error) {
          console.error("❌ Erro ao carregar dashboard:", error);
        } finally {
          setLoading(false);
        }
      };

      loadData();
    }, [user?.id])
  );

  const progressPercent = totalDBQuestions > 0 ? Math.round((stats.total / totalDBQuestions) * 100) : 0;
  const levelData = calculateLevel(stats.xp || 0);
  const xpPercent = (levelData.xpInCurrentLevel / levelData.xpToNextLevel) * 100;
  const dailyPercent = stats.dailyGoal > 0 ? Math.min((stats.todayQuestions / stats.dailyGoal) * 100, 100) : 0;

  const getAccuracyColor = () => {
    if (stats.accuracy >= 70) return COLORS.success;
    if (stats.accuracy >= 40) return COLORS.warning;
    return COLORS.danger;
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      
      {/* HEADER COM SAUDAÇÃO E AVATAR */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}, {firstName}! 👋</Text>
          <Text style={styles.subtitle}>Pronto para evoluir hoje?</Text>
        </View>
        <TouchableOpacity 
          style={styles.avatar} 
          onPress={() => navigation.navigate('Perfil')}
          activeOpacity={0.8}
        >
          <Text style={styles.avatarText}>{userInitial}</Text>
        </TouchableOpacity>
      </View>

      {/* CARD DE GAMIFICAÇÃO */}
      <View style={styles.gamificationCard}>
        <View style={styles.gamificationHeader}>
          <View style={styles.badgeContainer}>
            <View style={styles.badgeIconBg}>
              <Text style={{ fontSize: 18 }}>🔥</Text>
            </View>
            <View>
              <Text style={styles.badgeValue}>{stats.streak || 0} Dias</Text>
              <Text style={styles.badgeLabel}>Ofensiva</Text>
            </View>
          </View>
          
          <View style={styles.badgeContainer}>
            <View style={[styles.badgeIconBg, { backgroundColor: COLORS.xpBg }]}>
              <Ionicons name="star" size={18} color={COLORS.xp} />
            </View>
            <View>
              <Text style={[styles.badgeValue, { color: COLORS.xpDark }]}>Nível {levelData.level}</Text>
              <Text style={styles.badgeLabel}>{stats.xp || 0} XP</Text>
            </View>
          </View>
        </View>

        {/* BARRAS DE PROGRESSO */}
        <View style={styles.barsContainer}>
          <View style={styles.barWrapper}>
            <View style={styles.barHeader}>
              <Text style={styles.barLabel}>Evolução de Nível</Text>
              <Text style={styles.barValue}>{levelData.xpInCurrentLevel}/{levelData.xpToNextLevel} XP</Text>
            </View>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${xpPercent}%`, backgroundColor: COLORS.primary }]} />
            </View>
          </View>

          <View style={styles.barWrapper}>
            <View style={styles.barHeader}>
              <Text style={styles.barLabel}>Meta Diária</Text>
              <Text style={styles.barValue}>{stats.todayQuestions}/{stats.dailyGoal} Qs</Text>
            </View>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${dailyPercent}%`, backgroundColor: dailyPercent >= 100 ? COLORS.success : COLORS.secondary }]} />
            </View>
          </View>
        </View>
      </View>

      {/* CONTAGEM REGRESSIVA PARA A PROVA */}
      {daysLeft !== null ? (
        <View style={[styles.countdownCard, daysLeft <= 30 && styles.countdownCardUrgent]}>
          <View style={[styles.countdownIconBg, daysLeft <= 30 && { backgroundColor: '#FEE2E2' }]}>
            <Ionicons name="calendar" size={24} color={daysLeft <= 30 ? COLORS.danger : COLORS.primary} />
          </View>
          <View style={styles.countdownContent}>
            <Text style={styles.countdownTitle}>
              {daysLeft === 0 ? 'É HOJE! 🎯' : `Faltam ${daysLeft} dias`}
            </Text>
            <Text style={styles.countdownSubtitle}>
              {daysLeft === 0 ? 'Boa sorte!' : `para a sua prova`}
            </Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Perfil')} style={styles.countdownEditBtn}>
            <Ionicons name="pencil" size={16} color={COLORS.textLight} />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity 
          style={styles.countdownEmptyCard} 
          onPress={() => navigation.navigate('Perfil')}
          activeOpacity={0.8}
        >
          <View style={styles.countdownIconBg}>
            <Ionicons name="calendar-outline" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.countdownContent}>
            <Text style={styles.countdownTitle}>Agende sua prova</Text>
            <Text style={styles.countdownSubtitle}>Defina a data do POSCOMP</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
        </TouchableOpacity>
      )}

      {/* CARD DE PERFORMANCE / DASHBOARD */}
      <View style={styles.dashboardCard}>
        <View style={styles.dashboardHeader}>
          <TouchableOpacity 
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} 
            onPress={() => navigation.navigate('StatsDashboard')}
            activeOpacity={0.7}
          >
            <Text style={styles.dashboardTitle}>Seu Desempenho</Text>
            <Ionicons name="stats-chart" size={18} color={COLORS.primary} />
          </TouchableOpacity>
          
          <View style={[styles.badge, { backgroundColor: stats.accuracy >= 70 ? COLORS.successBg : stats.accuracy >= 40 ? COLORS.warningBg : COLORS.dangerBg }]}>
            <Text style={[styles.badgeText, { color: getAccuracyColor() }]}>
              {stats.accuracy}% Acertos
            </Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 20 }} />
        ) : (
          <>
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{stats.total}</Text>
                <Text style={styles.statLabel}>Resolvidas</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: COLORS.success }]}>{stats.correct}</Text>
                <Text style={styles.statLabel}>Acertos</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: COLORS.danger }]}>{stats.total - stats.correct}</Text>
                <Text style={styles.statLabel}>Erros</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: COLORS.warning }]}>{stats.favorites}</Text>
                <Text style={styles.statLabel}>Favoritas</Text>
              </View>
            </View>

            <View style={styles.progressContainer}>
              <View style={styles.progressTextRow}>
                <Text style={styles.progressLabel}>Progresso no Edital</Text>
                <Text style={styles.progressValue}>{progressPercent}%</Text>
              </View>
              <View style={styles.progressBarBackground}>
                <View style={[styles.progressBarFill, { width: `${Math.min(progressPercent, 100)}%` }]} />
              </View>
              <Text style={styles.progressSubtext}>
                {stats.total} de {totalDBQuestions} questões concluídas
              </Text>
            </View>

            <View style={styles.miniStatsRow}>
              <View style={styles.miniStatItem}>
                <Ionicons name="timer-outline" size={16} color={COLORS.secondary} />
                <Text style={styles.miniStatValue}>{stats.exams.length}</Text>
                <Text style={styles.miniStatLabel}>Simulados</Text>
              </View>
              <View style={styles.miniStatDivider} />
              <View style={styles.miniStatItem}>
                <Ionicons name="document-text-outline" size={16} color={COLORS.warning} />
                <Text style={styles.miniStatValue}>{stats.notes}</Text>
                <Text style={styles.miniStatLabel}>Anotações</Text>
              </View>
            </View>
          </>
        )}
      </View>

      {/* BANNER: REVISÃO INTELIGENTE (SRS) */}
      <TouchableOpacity 
        style={styles.reviewCard} 
        onPress={() => navigation.navigate('ReviewDashboard')}
        activeOpacity={0.85}
      >
        <View style={styles.simuladoIconContainer}>
          <Ionicons name="repeat" size={24} color={COLORS.white} />
        </View>
        <View style={styles.simuladoContent}>
          <Text style={styles.simuladoTitle}>Revisão Inteligente</Text>
          <Text style={styles.simuladoSubtitle}>
            {pendingReviews > 0 
              ? `${pendingReviews} questões para revisar hoje` 
              : 'Tudo em dia! Nenhuma revisão pendente'}
          </Text>
        </View>
        {pendingReviews > 0 && (
          <View style={styles.reviewBadge}>
            <Text style={styles.reviewBadgeText}>{pendingReviews}</Text>
          </View>
        )}
        <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
      </TouchableOpacity>

      {/* BANNER: SIMULAÇÃO POSCOMP */}
      <TouchableOpacity 
        style={styles.examSimulationCard} 
        onPress={() => navigation.navigate('ExamSimulationSetup')}
        activeOpacity={0.85}
      >
        <View style={styles.simuladoIconContainer}>
          <Ionicons name="shield-checkmark" size={24} color={COLORS.white} />
        </View>
        <View style={styles.simuladoContent}>
          <Text style={styles.simuladoTitle}>Simulação POSCOMP</Text>
          <Text style={styles.simuladoSubtitle}>Modo Prova Real • Sem feedback</Text>
        </View>
        <View style={styles.provaRealBadge}>
          <Text style={styles.provaRealBadgeText}>PRO</Text>
        </View>
        <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
      </TouchableOpacity>

      {/* GRID DE ESTUDOS */}
      <Text style={styles.sectionTitle}>O que vamos estudar?</Text>
      
      <View style={styles.menuGrid}>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('PracticeSelection')} activeOpacity={0.8}>
          <View style={[styles.menuIconBg, { backgroundColor: COLORS.iconBlueBg }]}>
            <Ionicons name="book-outline" size={22} color={COLORS.iconBlue} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>Praticar</Text>
            <Text style={styles.menuSubtitle}>Questões livres</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.border} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('NotebooksList')} activeOpacity={0.8}>
          <View style={[styles.menuIconBg, { backgroundColor: COLORS.iconOrangeBg }]}>
            <Ionicons name="folder-outline" size={22} color={COLORS.iconOrange} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>Cadernos</Text>
            <Text style={styles.menuSubtitle}>Focados</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.border} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('KnowledgeMap')} activeOpacity={0.8}>
          <View style={[styles.menuIconBg, { backgroundColor: COLORS.iconPurpleBg }]}>
            <Ionicons name="map-outline" size={22} color={COLORS.iconPurple} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>Meu Mapa</Text>
            <Text style={styles.menuSubtitle}>Por matéria</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.border} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('StudyPlanDashboard')} activeOpacity={0.8}>
          <View style={[styles.menuIconBg, { backgroundColor: COLORS.iconGreenBg }]}>
            <Ionicons name="calendar-outline" size={22} color={COLORS.iconGreen} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>Meu Plano</Text>
            <Text style={styles.menuSubtitle}>Cronograma</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.border} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Notes')} activeOpacity={0.8}>
          <View style={[styles.menuIconBg, { backgroundColor: COLORS.iconPinkBg }]}>
            <Ionicons name="document-text-outline" size={22} color={COLORS.iconPink} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>Anotações</Text>
            <Text style={styles.menuSubtitle}>{stats.notes} salvas</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.border} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Favorites')} activeOpacity={0.8}>
          <View style={[styles.menuIconBg, { backgroundColor: COLORS.iconYellowBg }]}>
            <Ionicons name="star-outline" size={22} color={COLORS.iconYellow} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>Favoritas</Text>
            <Text style={styles.menuSubtitle}>{stats.favorites} questões</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.border} />
        </TouchableOpacity>
      </View>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20 },
  
  // Header
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 24 },
  greeting: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark },
  subtitle: { fontSize: 14, color: COLORS.textLight, marginTop: 4 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4 },
  avatarText: { color: COLORS.white, fontSize: 22, fontWeight: 'bold' },

  // Gamificação
  gamificationCard: { 
    backgroundColor: COLORS.white, borderRadius: 20, padding: 20, marginBottom: 20, 
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8,
    borderWidth: 1, borderColor: '#F3F4F6'
  },
  gamificationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  badgeContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badgeIconBg: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.streakBg, justifyContent: 'center', alignItems: 'center' },
  badgeValue: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark },
  badgeLabel: { fontSize: 11, color: COLORS.textLight, fontWeight: '500' },
  
  barsContainer: { gap: 16 },
  barWrapper: { gap: 8 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barLabel: { fontSize: 13, fontWeight: 'bold', color: COLORS.textDark },
  barValue: { fontSize: 12, color: COLORS.textLight, fontWeight: '500' },
  barBg: { height: 10, backgroundColor: '#F3F4F6', borderRadius: 5, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 5 },

  // Countdown Cards
  countdownCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 16, borderRadius: 16, marginBottom: 20, elevation: 2, borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  countdownCardUrgent: { borderLeftColor: COLORS.danger },
  countdownIconBg: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#E0F2FE', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  countdownContent: { flex: 1 },
  countdownTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark },
  countdownSubtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  countdownEditBtn: { padding: 8 },
  countdownEmptyCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 16, borderRadius: 16, marginBottom: 20, elevation: 2, borderWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed' },

  // Dashboard Card
  dashboardCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 20, marginBottom: 20, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 },
  dashboardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  dashboardTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.textDark },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  statBox: { alignItems: 'center', flex: 1 },
  statNumber: { fontSize: 22, fontWeight: 'bold', color: COLORS.textDark },
  statLabel: { fontSize: 11, color: COLORS.textLight, marginTop: 4 },

  // Progress Bar
  progressContainer: { marginBottom: 20 },
  progressTextRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { fontSize: 13, fontWeight: 'bold', color: COLORS.textDark },
  progressValue: { fontSize: 13, color: COLORS.primary, fontWeight: 'bold' },
  progressBarBackground: { height: 10, backgroundColor: '#F3F4F6', borderRadius: 5, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: COLORS.secondary, borderRadius: 5 },
  progressSubtext: { fontSize: 11, color: COLORS.textLight, marginTop: 8, textAlign: 'center', fontStyle: 'italic' },

  // Mini Stats Row
  miniStatsRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  miniStatItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniStatValue: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark },
  miniStatLabel: { fontSize: 12, color: COLORS.textLight },
  miniStatDivider: { width: 1, height: 20, backgroundColor: COLORS.border },

  // Banners
  reviewCard: { backgroundColor: COLORS.srs, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 12, elevation: 4, shadowColor: COLORS.srs, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 },
  examSimulationCard: { backgroundColor: COLORS.danger, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 24, elevation: 4, shadowColor: COLORS.danger, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 },
  
  reviewBadge: { backgroundColor: COLORS.white, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2, marginRight: 12 },
  reviewBadgeText: { color: COLORS.srs, fontWeight: 'bold', fontSize: 12 },
  provaRealBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginRight: 8 },
  provaRealBadgeText: { color: COLORS.white, fontWeight: 'bold', fontSize: 10 },

  simuladoIconContainer: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  simuladoContent: { flex: 1 },
  simuladoTitle: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  simuladoSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },

  // Grid Menu
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 16 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  menuItem: { width: '48%', backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
  menuIconBg: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  menuTextContainer: { flex: 1 },
  menuTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.textDark },
  menuSubtitle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
});