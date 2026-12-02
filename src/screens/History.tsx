import { useState, useCallback } from 'react';
import { 
  View, Text, FlatList, StyleSheet, ActivityIndicator, 
  RefreshControl, TouchableOpacity, Platform 
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../controllers/AuthContext';
import { getUserHistoryWithQuestions, getUserExams } from '../services/database';
import { COLORS } from '../styles/colors';

export default function History({ navigation }: any) {
  const { user } = useAuth();
  const [history, setHistory] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'questions' | 'exams'>('questions');

  const loadData = async () => {
    try {
      if (!user?.id) return;
      
      const historyData = await getUserHistoryWithQuestions(user.id);
      const examsData = await getUserExams(user.id);
      
      setHistory(historyData);
      setExams(examsData);
    } catch (error) {
      console.error("❌ Erro ao carregar histórico:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [user?.id])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString.replace(' ', 'T'));
      if (isNaN(date.getTime())) return 'Data inválida';
      
      return date.toLocaleDateString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  const formatTime = (seconds: number) => {
    if (!seconds || seconds < 0) return '0m 0s';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // Estatísticas gerais
  const correctCount = history.filter((h: any) => h.is_correct === 1).length;
  const totalCount = history.length;
  const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const getPerformanceColor = () => {
    if (percentage >= 70) return COLORS.success;
    if (percentage >= 40) return COLORS.warning;
    return COLORS.danger;
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando sua evolução...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      
      {/* RESUMO GERAL */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Text style={styles.summaryTitle}>Visão Geral</Text>
          <View style={[styles.performanceBadge, { backgroundColor: getPerformanceColor() + '20' }]}>
            <Text style={[styles.performanceBadgeText, { color: getPerformanceColor() }]}>
              {percentage >= 70 ? 'Excelente' : percentage >= 40 ? 'Bom' : 'Em evolução'}
            </Text>
          </View>
        </View>
        
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{totalCount}</Text>
            <Text style={styles.summaryLabel}>Questões</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryNumber, { color: COLORS.success }]}>{correctCount}</Text>
            <Text style={styles.summaryLabel}>Acertos</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryNumber, { color: getPerformanceColor() }]}>{percentage}%</Text>
            <Text style={styles.summaryLabel}>Aproveitamento</Text>
          </View>
        </View>
      </View>

      {/* ABAS (TABS) */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'questions' && styles.tabActive]}
          onPress={() => setActiveTab('questions')}
          activeOpacity={0.8}
        >
          <Ionicons 
            name={activeTab === 'questions' ? "document-text" : "document-text-outline"} 
            size={18} 
            color={activeTab === 'questions' ? COLORS.primary : COLORS.textLight} 
          />
          <Text style={[styles.tabText, activeTab === 'questions' && styles.tabTextActive]}>
            Questões
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'exams' && styles.tabActive]}
          onPress={() => setActiveTab('exams')}
          activeOpacity={0.8}
        >
          <Ionicons 
            name={activeTab === 'exams' ? "trophy" : "trophy-outline"} 
            size={18} 
            color={activeTab === 'exams' ? COLORS.primary : COLORS.textLight} 
          />
          <Text style={[styles.tabText, activeTab === 'exams' && styles.tabTextActive]}>
            Simulados ({exams.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* LISTA: QUESTÕES SOLTAS */}
      {activeTab === 'questions' && (
        <FlatList
          data={history}
          keyExtractor={(item) => String(item.history_id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBg}>
                <Ionicons name="document-text-outline" size={40} color={COLORS.textLight} />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma questão respondida</Text>
              <Text style={styles.emptyText}>Comece a treinar para construir seu histórico de evolução.</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('PracticeSelection')}>
                <Text style={styles.emptyBtnText}>Praticar Agora</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const isCorrect = item.is_correct === 1;
            return (
              <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: isCorrect ? COLORS.success : COLORS.danger }]}>
                <View style={styles.cardHeader}>
                  <View style={styles.tag}>
                    <Text style={styles.topic} numberOfLines={1}>{item.topic}</Text>
                  </View>
                  <View style={[
                    styles.statusBadge, 
                    { backgroundColor: isCorrect ? COLORS.successBg : COLORS.dangerBg }
                  ]}>
                    <Ionicons 
                      name={isCorrect ? "checkmark-circle" : "close-circle"} 
                      size={14} 
                      color={isCorrect ? COLORS.success : COLORS.danger} 
                    />
                    <Text style={[styles.status, { color: isCorrect ? COLORS.successDark : COLORS.dangerDark }]}>
                      {isCorrect ? 'Acertou' : 'Errou'}
                    </Text>
                  </View>
                </View>
                
                <Text style={styles.yearText}>POSCOMP {item.year} • Questão #{item.question_id}</Text>
                <Text style={styles.statement} numberOfLines={2}>{item.statement}</Text>
                
                <View style={styles.cardFooter}>
                  <Ionicons name="time-outline" size={14} color={COLORS.textLight} />
                  <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* LISTA: SIMULADOS */}
      {activeTab === 'exams' && (
        <FlatList
          data={exams}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBg}>
                <Ionicons name="trophy-outline" size={40} color={COLORS.textLight} />
              </View>
              <Text style={styles.emptyTitle}>Nenhum simulado feito</Text>
              <Text style={styles.emptyText}>Teste seus conhecimentos em condições reais de prova.</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('ExamSimulationSetup')}>
                <Text style={styles.emptyBtnText}>Iniciar Simulado</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const scorePercent = item.total_questions > 0 
              ? Math.round((item.score / item.total_questions) * 100) 
              : 0;
            const isGood = scorePercent >= 60;

            return (
              <View style={styles.examCard}>
                <View style={styles.examHeader}>
                  <View style={[styles.examIconBg, { backgroundColor: isGood ? COLORS.successBg : COLORS.warningBg }]}>
                    <Ionicons name="trophy" size={24} color={isGood ? COLORS.success : COLORS.warning} />
                  </View>
                  <View style={styles.examTitleContainer}>
                    <Text style={styles.examTitle} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.examDate}>{formatDate(item.created_at)}</Text>
                  </View>
                  <View style={[styles.scoreCircle, { borderColor: isGood ? COLORS.success : COLORS.danger }]}>
                    <Text style={[styles.scoreText, { color: isGood ? COLORS.success : COLORS.danger }]}>
                      {scorePercent}%
                    </Text>
                  </View>
                </View>

                <View style={styles.examDetailsRow}>
                  <View style={styles.examDetailItem}>
                    <Ionicons name="checkmark-done" size={18} color={COLORS.primary} />
                    <Text style={styles.examDetailLabel}>Acertos</Text>
                    <Text style={styles.examDetailValue}>{item.score} / {item.total_questions}</Text>
                  </View>
                  <View style={styles.examDetailDivider} />
                  <View style={styles.examDetailItem}>
                    <Ionicons name="stopwatch-outline" size={18} color={COLORS.secondary} />
                    <Text style={styles.examDetailLabel}>Tempo Gasto</Text>
                    <Text style={styles.examDetailValue}>{formatTime(item.time_spent)}</Text>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20 },
  
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },
  
  // Card de Resumo
  summaryCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 20, marginBottom: 20, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  summaryTitle: { color: COLORS.textDark, fontSize: 16, fontWeight: 'bold' },
  performanceBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  performanceBadgeText: { fontSize: 11, fontWeight: 'bold' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryNumber: { color: COLORS.primary, fontSize: 24, fontWeight: 'bold' },
  summaryLabel: { color: COLORS.textLight, fontSize: 11, marginTop: 4, fontWeight: '500' },
  summaryDivider: { width: 1, height: 40, backgroundColor: '#F3F4F6' },

  // Abas
  tabContainer: { flexDirection: 'row', backgroundColor: '#E5E7EB', borderRadius: 14, padding: 4, marginBottom: 20 },
  tabButton: { flex: 1, flexDirection: 'row', paddingVertical: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 10, gap: 8 },
  tabActive: { backgroundColor: COLORS.white, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.textLight },
  tabTextActive: { color: COLORS.primary },

  // Lista Vazia
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, lineHeight: 20, marginBottom: 24 },
  emptyBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, elevation: 2 },
  emptyBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },

  // Cards de Questões
  card: { backgroundColor: COLORS.white, padding: 16, borderRadius: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  tag: { backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, maxWidth: '65%' },
  topic: { fontSize: 11, fontWeight: 'bold', color: COLORS.textDark },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, gap: 4 },
  status: { fontSize: 11, fontWeight: 'bold' },
  yearText: { fontSize: 12, color: COLORS.textLight, marginBottom: 8, fontWeight: '500' },
  statement: { fontSize: 14, color: COLORS.textDark, lineHeight: 20, marginBottom: 12 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 10, gap: 4 },
  dateText: { fontSize: 11, color: COLORS.textLight, fontStyle: 'italic' },

  // Cards de Simulados
  examCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 12, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6 },
  examHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  examIconBg: { width: 46, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  examTitleContainer: { flex: 1 },
  examTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark },
  examDate: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  scoreCircle: { width: 52, height: 52, borderRadius: 26, borderWidth: 3, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
  scoreText: { fontSize: 14, fontWeight: 'bold' },
  
  examDetailsRow: { flexDirection: 'row', backgroundColor: '#F9FAFB', borderRadius: 12, padding: 12, alignItems: 'center' },
  examDetailItem: { flex: 1, alignItems: 'center', gap: 4 },
  examDetailLabel: { fontSize: 11, color: COLORS.textLight, fontWeight: '500' },
  examDetailValue: { fontSize: 14, fontWeight: 'bold', color: COLORS.textDark },
  examDetailDivider: { width: 1, height: 36, backgroundColor: '#E5E7EB' }
});