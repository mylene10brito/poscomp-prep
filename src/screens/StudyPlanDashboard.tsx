import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SectionList, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { useAuth } from '../controllers/AuthContext';
import { getStudyPlan, toggleStudyPlanTask, deleteStudyPlanTask } from '../services/database';
import { COLORS } from '../styles/colors';

export default function StudyPlanDashboard({ navigation }: any) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPlan = async () => {
    try {
      if (!user?.id) return;
      const data = await getStudyPlan(user.id);
      setTasks(data);
    } catch (error) {
      console.error("❌ Erro ao carregar plano:", error);
      Alert.alert('Erro', 'Não foi possível carregar o cronograma.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPlan();
    }, [user?.id])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadPlan();
  };

  const handleToggle = async (taskId: number, currentStatus: number) => {
    const newStatus = currentStatus === 1 ? 0 : 1;
    
    if (newStatus === 1) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    setTasks(tasks.map(t => t.id === taskId ? { ...t, is_completed: newStatus } : t));
    
    try {
      await toggleStudyPlanTask(taskId, newStatus === 1);
    } catch (error) {
      console.error(error);
      loadPlan(); 
    }
  };

  const handleDelete = (taskId: number) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    Alert.alert(
      'Excluir Tarefa',
      'Deseja remover esta tarefa do seu cronograma?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteStudyPlanTask(taskId);
              setTasks(tasks.filter(t => t.id !== taskId));
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível excluir a tarefa.');
            }
          }
        }
      ]
    );
  };

  const handleGoToSetup = () => {
    Haptics.selectionAsync();
    navigation.navigate('StudyPlanSetup');
  };

  const sections = tasks.reduce((acc: any[], task: any) => {
    const existingSection = acc.find(s => s.title === task.task_date);
    if (existingSection) {
      existingSection.data.push(task);
    } else {
      acc.push({ title: task.task_date, data: [task] });
    }
    return acc;
  }, []);

  const formatDateHeader = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-');
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    const weekDays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return {
      weekDay: weekDays[date.getDay()],
      dayMonth: `${day}/${month}`,
      monthAbbrev: months[Number(month) - 1],
    };
  };

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.is_completed === 1).length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Montando seu cronograma...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerIconBg}>
          <Ionicons name="calendar" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Meu Cronograma</Text>
          <Text style={styles.subtitle}>Seu plano de estudos personalizado</Text>
        </View>
        <TouchableOpacity onPress={handleGoToSetup} style={styles.settingsBtn}>
          <Ionicons name="settings-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* RESUMO GERAL */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View style={styles.summaryTitleRow}>
            <View style={styles.summaryIconBg}>
              <Ionicons name="trophy" size={20} color={COLORS.warning} />
            </View>
            <View>
              <Text style={styles.summaryTitle}>Seu Progresso</Text>
              <Text style={styles.summarySubtitle}>
                {completedTasks} de {totalTasks} tarefas
              </Text>
            </View>
          </View>
          <View style={[styles.progressBadge, { backgroundColor: progressPercent >= 50 ? COLORS.successBg : COLORS.warningBg }]}>
            <Text style={[styles.progressPercentText, { color: progressPercent >= 50 ? COLORS.success : COLORS.warningDark }]}>
              {progressPercent}%
            </Text>
          </View>
        </View>
        
        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%`, backgroundColor: progressPercent >= 50 ? COLORS.success : COLORS.warning }]} />
        </View>
      </View>

      {tasks.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBg}>
            <Ionicons name="calendar-outline" size={60} color={COLORS.primary} />
          </View>
          <Text style={styles.emptyTitle}>Nenhum plano gerado</Text>
          <Text style={styles.emptyText}>Defina suas preferências de estudo para criar um cronograma inteligente focado nas suas fraquezas.</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={handleGoToSetup} activeOpacity={0.8}>
            <Ionicons name="sparkles" size={18} color={COLORS.white} style={{ marginRight: 8 }} />
            <Text style={styles.emptyBtnText}>Criar Plano de Estudos</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />
          }
          renderSectionHeader={({ section: { title } }) => {
            const dateInfo = formatDateHeader(title);
            return (
              <View style={styles.sectionHeader}>
                <View style={styles.sectionDateCircle}>
                  <Text style={styles.sectionDateDay}>{dateInfo.dayMonth.split('/')[0]}</Text>
                  <Text style={styles.sectionDateMonth}>{dateInfo.monthAbbrev}</Text>
                </View>
                <Text style={styles.sectionTitle}>{dateInfo.weekDay}</Text>
              </View>
            );
          }}
          renderItem={({ item }) => {
            const isDone = item.is_completed === 1;
            return (
              <View style={[styles.taskCard, isDone && styles.taskCardDone]}>
                <TouchableOpacity 
                  style={styles.checkboxArea} 
                  onPress={() => handleToggle(item.id, item.is_completed)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, isDone && styles.checkboxDone]}>
                    {isDone && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
                  </View>
                </TouchableOpacity>
                
                <View style={styles.taskContent}>
                  <Text style={[styles.taskTopic, isDone && styles.textStrikethrough]}>
                    {item.topic}
                  </Text>
                  <View style={styles.taskGoalRow}>
                    {/* ✅ CORREÇÃO: Ícone trocado de "target" para "locate" */}
                    <Ionicons name="locate" size={12} color={COLORS.textLight} />
                    <Text style={styles.taskGoal}>{item.target_questions} questões</Text>
                  </View>
                </View>

                <TouchableOpacity 
                  style={styles.deleteBtn} 
                  onPress={() => handleDelete(item.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.textLight} />
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 24, gap: 16 },
  headerIconBg: { 
    width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primary, 
    justifyContent: 'center', alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 
  },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark },
  subtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  settingsBtn: { padding: 8, backgroundColor: COLORS.white, borderRadius: 12, elevation: 2 },

  // Resumo
  summaryCard: { backgroundColor: COLORS.white, padding: 20, borderRadius: 20, marginBottom: 24, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  summaryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  summaryIconBg: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.warningBg, justifyContent: 'center', alignItems: 'center' },
  summaryTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark },
  summarySubtitle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  progressBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  progressPercentText: { fontSize: 14, fontWeight: 'bold' },
  progressBarBackground: { height: 10, backgroundColor: '#F3F4F6', borderRadius: 5, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 5 },

  // SectionList Headers
  sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, marginTop: 8, gap: 12 },
  sectionDateCircle: { 
    width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.white, 
    justifyContent: 'center', alignItems: 'center', elevation: 1,
    borderWidth: 1, borderColor: COLORS.border
  },
  sectionDateDay: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
  sectionDateMonth: { fontSize: 9, fontWeight: 'bold', color: COLORS.textLight, textTransform: 'uppercase' },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark },

  // Cards de Tarefa
  taskCard: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 16, 
    borderRadius: 16, marginBottom: 10, marginLeft: 8, elevation: 2, 
    borderLeftWidth: 4, borderLeftColor: COLORS.secondary,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 4
  },
  taskCardDone: { opacity: 0.7, borderLeftColor: COLORS.success },
  
  checkboxArea: { paddingRight: 14 },
  checkbox: { 
    width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: COLORS.textLight, 
    justifyContent: 'center', alignItems: 'center' 
  },
  checkboxDone: { backgroundColor: COLORS.success, borderColor: COLORS.success },

  taskContent: { flex: 1 },
  taskTopic: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 4 },
  textStrikethrough: { textDecorationLine: 'line-through', color: COLORS.textLight },
  taskGoalRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  taskGoal: { fontSize: 12, color: COLORS.textLight, fontWeight: '500' },

  deleteBtn: { padding: 8 },

  // Empty State
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyIconBg: { 
    width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.iconBlueBg, 
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    elevation: 2, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8
  },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, marginBottom: 24, lineHeight: 22 },
  emptyBtn: { 
    flexDirection: 'row', backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, 
    borderRadius: 16, alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6
  },
  emptyBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
});