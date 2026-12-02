import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { useAuth } from '../controllers/AuthContext';
import { getStudyPlanPreferences, saveStudyPlanPreferences, generateStudyPlan, getUserById } from '../services/database';
import { COLORS } from '../styles/colors';

export default function StudyPlanSetup({ navigation }: any) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  
  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [daysPerWeek, setDaysPerWeek] = useState(5);
  const [examDate, setExamDate] = useState<string | null>(null);

  const hoursOptions = [1, 2, 3, 4];
  const daysOptions = [3, 4, 5, 6, 7];

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        if (!user?.id) return;
        try {
          const dbUser = await getUserById(user.id);
          setExamDate(dbUser?.target_exam_date || null);

          const prefs = await getStudyPlanPreferences(user.id);
          if (prefs) {
            setHoursPerDay(prefs.hours_per_day);
            setDaysPerWeek(prefs.days_per_week);
          }
        } catch (error) {
          console.error("Erro ao carregar dados:", error);
        } finally {
          setLoading(false);
        }
      };
      loadData();
    }, [user?.id])
  );

  const handleSelectHours = (h: number) => {
    Haptics.selectionAsync();
    setHoursPerDay(h);
  };

  const handleSelectDays = (d: number) => {
    Haptics.selectionAsync();
    setDaysPerWeek(d);
  };

  const handleGenerate = async () => {
    if (!examDate) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return Alert.alert(
        'Atenção', 
        'Você precisa definir a data da sua prova antes de gerar o plano.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Ir para o Perfil', onPress: () => navigation.navigate('Perfil') }
        ]
      );
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setGenerating(true);
      
      await saveStudyPlanPreferences(user.id, hoursPerDay, daysPerWeek);
      await generateStudyPlan(user.id);
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      navigation.navigate('StudyPlanDashboard');
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Não foi possível gerar o plano.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando suas preferências...</Text>
      </View>
    );
  }

  const formatExamDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerIconBg}>
          <Ionicons name="color-wand" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Configurar Plano</Text>
          <Text style={styles.subtitle}>Personalize sua rotina de estudos</Text>
        </View>
      </View>

      {/* DATA DA PROVA */}
      <View style={[styles.infoCard, !examDate && { borderLeftColor: COLORS.warning }]}>
        <View style={styles.infoRow}>
          <View style={[styles.infoIconBg, !examDate && { backgroundColor: COLORS.warningBg }]}>
            <Ionicons name="calendar" size={22} color={examDate ? COLORS.primary : COLORS.warning} />
          </View>
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.infoLabel}>Data da Prova</Text>
            <Text style={styles.infoValue}>
              {examDate ? formatExamDate(examDate) : 'Não definida'}
            </Text>
          </View>
          {!examDate && (
            <TouchableOpacity onPress={() => navigation.navigate('Perfil')} style={styles.btnEditDate}>
              <Text style={styles.btnEditDateText}>Definir</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.iconBlue} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* QUANTAS HORAS POR DIA? */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quantas horas por dia?</Text>
        <Text style={styles.sectionDesc}>Usaremos isso para estimar quantas questões você fará por dia.</Text>
        
        <View style={styles.optionsGrid}>
          {hoursOptions.map((h) => {
            const isActive = hoursPerDay === h;
            return (
              <TouchableOpacity 
                key={h} 
                style={[styles.optionCard, isActive && styles.optionCardActive]}
                onPress={() => handleSelectHours(h)}
                activeOpacity={0.7}
              >
                {isActive && (
                  <View style={styles.activeCheck}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.white} />
                  </View>
                )}
                <Text style={[styles.optionValue, isActive && styles.optionTextActive]}>{h}h</Text>
                <Text style={[styles.optionLabel, isActive && styles.optionTextActive]}>
                  {h === 1 ? 'Leve' : h === 2 ? 'Moderado' : h === 3 ? 'Focado' : 'Intenso'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* QUANTOS DIAS POR SEMANA? */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quantos dias por semana?</Text>
        <Text style={styles.sectionDesc}>Escolha a frequência semanal, pulando os dias de descanso.</Text>
        
        <View style={styles.optionsGrid}>
          {daysOptions.map((d) => {
            const isActive = daysPerWeek === d;
            return (
              <TouchableOpacity 
                key={d} 
                style={[styles.optionCard, isActive && styles.optionCardActive, { width: '30%' }]}
                onPress={() => handleSelectDays(d)}
                activeOpacity={0.7}
              >
                {isActive && (
                  <View style={styles.activeCheck}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.white} />
                  </View>
                )}
                <Text style={[styles.optionValue, isActive && styles.optionTextActive]}>{d}</Text>
                <Text style={[styles.optionLabel, isActive && styles.optionTextActive]}>dias</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* BOTÃO GERAR */}
      <TouchableOpacity 
        style={[styles.btnGenerate, (!examDate || generating) && { opacity: 0.6 }]} 
        onPress={handleGenerate}
        disabled={!examDate || generating}
        activeOpacity={0.8}
      >
        {generating ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="sparkles" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
            <Text style={styles.btnGenerateText}>Gerar Plano Inteligente</Text>
          </>
        )}
      </TouchableOpacity>

    </ScrollView>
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

  // Info da Prova
  infoCard: { 
    backgroundColor: COLORS.white, padding: 16, borderRadius: 16, marginBottom: 24, 
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4,
    borderLeftWidth: 4, borderLeftColor: COLORS.primary 
  },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoIconBg: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.iconBlueBg, justifyContent: 'center', alignItems: 'center' },
  infoLabel: { fontSize: 11, color: COLORS.textLight, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 0.5 },
  infoValue: { fontSize: 16, color: COLORS.textDark, fontWeight: 'bold', marginTop: 2 },
  btnEditDate: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.iconBlueBg, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, gap: 4 },
  btnEditDateText: { color: COLORS.iconBlue, fontWeight: 'bold', fontSize: 12 },

  // Seções
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 4 },
  sectionDesc: { fontSize: 13, color: COLORS.textLight, marginBottom: 16, lineHeight: 18 },
  
  // Opções (Cards)
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  optionCard: { 
    width: '48%', backgroundColor: COLORS.white, paddingVertical: 20, borderRadius: 16, 
    alignItems: 'center', borderWidth: 2, borderColor: COLORS.border, position: 'relative',
    elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2
  },
  optionCardActive: { 
    backgroundColor: COLORS.primary, borderColor: COLORS.primary, elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6
  },
  activeCheck: { position: 'absolute', top: 8, right: 8 },
  optionValue: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 4 },
  optionLabel: { fontSize: 12, color: COLORS.textLight, fontWeight: '500' },
  optionTextActive: { color: COLORS.white },

  // Botão Gerar
  btnGenerate: { 
    flexDirection: 'row', backgroundColor: COLORS.primary, padding: 18, borderRadius: 16, 
    alignItems: 'center', justifyContent: 'center', marginTop: 10, elevation: 6, 
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 8 
  },
  btnGenerateText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
});