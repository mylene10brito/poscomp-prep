import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { useAuth } from '../controllers/AuthContext';
import { getQuestionsForToday, getHardQuestions } from '../services/database';
import { COLORS } from '../styles/colors';

export default function ReviewDashboard({ navigation }: any) {
  const { user } = useAuth();
  const [todayQuestions, setTodayQuestions] = useState<any[]>([]);
  const [hardQuestions, setHardQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const loadSRS = async () => {
        if (!user?.id) return;
        try {
          setLoading(true);
          const daily = await getQuestionsForToday(user.id);
          const hard = await getHardQuestions(user.id);
          setTodayQuestions(daily);
          setHardQuestions(hard);
        } catch (error) {
          console.error("❌ Erro ao carregar SRS:", error);
        } finally {
          setLoading(false);
        }
      };
      loadSRS();
    }, [user?.id])
  );

  const startReview = (questions: any[], title: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('PracticeList', { 
      filterType: 'srs', 
      customQuestions: questions,
      title: title 
    });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.srs} />
        <Text style={styles.loadingText}>Analisando seu progresso...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerIconBg}>
          <Ionicons name="repeat" size={32} color={COLORS.white} />
        </View>
        <Text style={styles.title}>Revisão Inteligente</Text>
        <Text style={styles.subtitle}>
          O app calcula o momento ideal para você revisar cada questão, garantindo que o conteúdo fixe na memória.
        </Text>
      </View>

      {/* CARD: REVISÃO DIÁRIA (SRS) */}
      <View style={[styles.card, { borderLeftWidth: 5, borderLeftColor: COLORS.srs }]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <View style={[styles.iconCircle, { backgroundColor: COLORS.srsBg }]}>
              <Ionicons name="today" size={20} color={COLORS.srs} />
            </View>
            <Text style={styles.cardTitle}>Fila de Hoje</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: COLORS.srsBg }]}>
            <Text style={[styles.badgeText, { color: COLORS.srs }]}>{todayQuestions.length}</Text>
          </View>
        </View>
        
        {todayQuestions.length > 0 ? (
          <>
            <Text style={styles.cardDesc}>
              Você tem <Text style={{ fontWeight: 'bold', color: COLORS.srs }}>{todayQuestions.length} questões</Text> agendadas para revisão hoje.
            </Text>
            <TouchableOpacity 
              style={[styles.btnPrimary, { backgroundColor: COLORS.srs, shadowColor: COLORS.srs }]} 
              onPress={() => startReview(todayQuestions, 'Revisão de Hoje')}
              activeOpacity={0.8}
            >
              <View style={styles.btnContent}>
                <Ionicons name="play-circle" size={22} color={COLORS.white} />
                <Text style={styles.btnText}>Iniciar Revisão</Text>
              </View>
              <View style={styles.xpBadge}>
                <Ionicons name="star" size={12} color={COLORS.xpDark} />
                <Text style={styles.xpBadgeText}>+10 XP</Text>
              </View>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconBg, { backgroundColor: COLORS.successBg }]}>
              <Ionicons name="checkmark-done-circle" size={50} color={COLORS.success} />
            </View>
            <Text style={styles.emptyTitle}>Tudo em dia!</Text>
            <Text style={styles.emptyText}>Você não tem revisões pendentes para hoje. Volte amanhã ou continue praticando novas questões.</Text>
          </View>
        )}
      </View>

      {/* CARD: QUESTÕES DIFÍCEIS */}
      <View style={[styles.card, { borderLeftWidth: 5, borderLeftColor: COLORS.danger }]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <View style={[styles.iconCircle, { backgroundColor: COLORS.dangerBg }]}>
              <Ionicons name="flame" size={20} color={COLORS.danger} />
            </View>
            <Text style={styles.cardTitle}>Pedras no Sapato</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: COLORS.dangerBg }]}>
            <Text style={[styles.badgeText, { color: COLORS.danger }]}>{hardQuestions.length}</Text>
          </View>
        </View>
        
        {hardQuestions.length > 0 ? (
          <>
            <Text style={styles.cardDesc}>
              Estas são as questões que você <Text style={{ fontWeight: 'bold', color: COLORS.danger }}>errou 2 ou mais vezes</Text>. Elas precisam de atenção prioritária.
            </Text>
            <TouchableOpacity 
              style={[styles.btnPrimary, { backgroundColor: COLORS.danger, shadowColor: COLORS.danger }]} 
              onPress={() => startReview(hardQuestions, 'Treino Pesado')}
              activeOpacity={0.8}
            >
              <View style={styles.btnContent}>
                <Ionicons name="barbell" size={22} color={COLORS.white} />
                <Text style={styles.btnText}>Treinar Questões</Text>
              </View>
              <View style={styles.xpBadge}>
                <Ionicons name="star" size={12} color={COLORS.xpDark} />
                <Text style={styles.xpBadgeText}>+10 XP</Text>
              </View>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconBg, { backgroundColor: COLORS.successBg }]}>
              <Ionicons name="ribbon" size={50} color={COLORS.success} />
            </View>
            <Text style={styles.emptyTitle}>Nenhuma questão difícil</Text>
            <Text style={styles.emptyText}>Continue assim! Você ainda não errou nenhuma questão repetidamente.</Text>
          </View>
        )}
      </View>

      {/* DICA DO SISTEMA */}
      <View style={styles.tipBox}>
        <View style={styles.tipHeader}>
          <Ionicons name="bulb" size={20} color={COLORS.warning} />
          <Text style={styles.tipTitle}>Como funciona o SRS?</Text>
        </View>
        <Text style={styles.tipText}>
          Quando você acerta uma questão, o intervalo de revisão aumenta (1, 3, 7, 15 e 30 dias). Se errar, ela volta para a fila prioritária de amanhã.
        </Text>
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20 },
  
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: 'bold' },

  // Header
  header: { alignItems: 'center', marginTop: 20, marginBottom: 30 },
  headerIconBg: { 
    width: 70, height: 70, borderRadius: 24, backgroundColor: COLORS.srs, 
    justifyContent: 'center', alignItems: 'center', marginBottom: 16, 
    elevation: 6, shadowColor: COLORS.srs, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 
  },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  subtitle: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', lineHeight: 20, paddingHorizontal: 10 },

  // Cards
  card: { 
    backgroundColor: COLORS.white, borderRadius: 20, padding: 20, marginBottom: 20, 
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  badgeText: { fontWeight: 'bold', fontSize: 16 },
  cardDesc: { fontSize: 14, color: COLORS.textLight, lineHeight: 22, marginBottom: 20 },

  // Botões
  btnPrimary: { 
    flexDirection: 'row', padding: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'space-between', 
    elevation: 4, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6 
  },
  btnContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  xpBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.xpBg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, gap: 4 },
  xpBadgeText: { color: COLORS.xpDark, fontSize: 12, fontWeight: 'bold' },

  // Empty States
  emptyState: { alignItems: 'center', paddingVertical: 10 },
  emptyIconBg: { width: 90, height: 90, borderRadius: 45, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 6 },
  emptyText: { fontSize: 13, color: COLORS.textLight, textAlign: 'center', lineHeight: 20, paddingHorizontal: 10 },

  // Tip Box
  tipBox: { backgroundColor: COLORS.warningBg, padding: 20, borderRadius: 16, marginTop: 10, borderWidth: 1, borderColor: '#FDE68A' },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  tipTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.warningDark },
  tipText: { fontSize: 13, color: COLORS.warningDark, lineHeight: 20, fontWeight: '500' }
});