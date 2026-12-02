import { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, 
  ActivityIndicator, LayoutAnimation 
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../controllers/AuthContext';
import { getKnowledgeMapStats } from '../services/database';
import { COLORS } from '../styles/colors';

const MIN_ATTEMPTS = 5; 

export default function KnowledgeMap() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const loadStats = async () => {
        if (!user?.id) return;
        try {
          const data = await getKnowledgeMapStats(user.id);
          setStats(data);
        } catch (error) {
          console.error("❌ Erro ao carregar Mapa de Conhecimento:", error);
        } finally {
          setLoading(false);
        }
      };
      loadStats();
    }, [user?.id])
  );

  const toggleExpand = (topic: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedTopic(expandedTopic === topic ? null : topic);
  };

  const getMasteryData = (attempts: number, correct: number) => {
    if (attempts < MIN_ATTEMPTS) {
      return { 
        percent: 0, 
        label: 'Poucos dados', 
        color: COLORS.textLight, 
        bg: '#F3F4F6', 
        borderColor: COLORS.textLight,
        needsMore: true 
      };
    }

    const percent = Math.round((correct / attempts) * 100);

    if (percent < 40) return { 
      percent, 
      label: 'Em desenvolvimento', 
      color: COLORS.danger, 
      bg: COLORS.dangerBg,
      borderColor: COLORS.danger,
      needsMore: false 
    };
    if (percent < 70) return { 
      percent, 
      label: 'Bom domínio', 
      color: COLORS.warning, 
      bg: COLORS.warningBg,
      borderColor: COLORS.warning,
      needsMore: false 
    };
    return { 
      percent, 
      label: 'Domínio avançado', 
      color: COLORS.success, 
      bg: COLORS.successBg,
      borderColor: COLORS.success,
      needsMore: false 
    };
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Analisando seu conhecimento...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      
      {/* HEADER PADRONIZADO */}
      <View style={styles.screenHeader}>
        <View style={styles.headerIconBg}>
          <Ionicons name="map" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.screenTitle}>Mapa de Conhecimento</Text>
          <Text style={styles.screenSubtitle}>Domine cada matéria do edital</Text>
        </View>
      </View>

      <Text style={styles.infoText}>
        O nível de cada matéria é calculado após {MIN_ATTEMPTS} tentativas para evitar falsas impressões.
      </Text>

      {stats.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBg}>
            <Ionicons name="analytics-outline" size={50} color={COLORS.primary} />
          </View>
          <Text style={styles.emptyTitle}>Nenhum dado ainda</Text>
          <Text style={styles.emptyText}>Comece a responder questões para mapear seu conhecimento por matéria.</Text>
        </View>
      ) : (
        stats.map((item) => {
          const mastery = getMasteryData(item.total_attempts, item.correct_attempts);
          const isExpanded = expandedTopic === item.topic;

          return (
            <View 
              key={item.topic} 
              style={[styles.card, { borderLeftColor: mastery.borderColor, borderLeftWidth: 4 }]}
            >
              <TouchableOpacity 
                style={styles.cardHeader} 
                onPress={() => toggleExpand(item.topic)} 
                activeOpacity={0.7}
              >
                <View style={styles.topicInfo}>
                  <Text style={styles.topicName} numberOfLines={1}>{item.topic}</Text>
                  <Text style={styles.topicAttempts}>{item.total_attempts} questões respondidas</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: mastery.bg }]}>
                  <Text style={[styles.badgeText, { color: mastery.color }]}>
                    {mastery.needsMore ? '—' : `${mastery.percent}%`}
                  </Text>
                </View>
                <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={20} color={COLORS.textLight} />
              </TouchableOpacity>

              <View style={styles.progressContainer}>
                <View style={styles.progressTrack}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { 
                        width: `${mastery.needsMore ? 5 : mastery.percent}%`, 
                        backgroundColor: mastery.needsMore ? '#E5E7EB' : mastery.color 
                      }
                    ]} 
                  />
                </View>
                <Text style={[styles.statusText, { color: mastery.color }]}>
                  {mastery.needsMore ? 'Aguardando mais dados' : mastery.label}
                </Text>
              </View>

              {isExpanded && (
                <View style={styles.expandedContent}>
                  <View style={styles.divider} />
                  
                  <View style={styles.statRow}>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{item.total_attempts}</Text>
                      <Text style={styles.statLabel}>Tentativas</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: COLORS.success }]}>{item.correct_attempts}</Text>
                      <Text style={styles.statLabel}>Acertos</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: COLORS.danger }]}>{item.total_attempts - item.correct_attempts}</Text>
                      <Text style={styles.statLabel}>Erros</Text>
                    </View>
                  </View>
                  
                  {mastery.needsMore && (
                    <View style={styles.warningBox}>
                      <Ionicons name="information-circle" size={18} color={COLORS.textLight} />
                      <Text style={styles.warningText}>
                        Responda mais {MIN_ATTEMPTS - item.total_attempts} questões deste tópico para liberar a porcentagem exata.
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: 'bold' },
  
  // ✅ Header
  screenHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 16, gap: 16 },
  headerIconBg: { 
    width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primary, 
    justifyContent: 'center', alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 
  },
  screenTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.textDark },
  screenSubtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  
  infoText: { 
    fontSize: 12, color: COLORS.textLight, fontStyle: 'italic', 
    marginBottom: 20, lineHeight: 18, paddingHorizontal: 4 
  },

  // Cards
  card: { 
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 12, 
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6 
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topicInfo: { flex: 1 },
  topicName: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark },
  topicAttempts: { fontSize: 12, color: COLORS.textLight, marginTop: 2, fontWeight: '500' },
  
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, marginRight: 12 },
  badgeText: { fontSize: 13, fontWeight: 'bold' },

  // Barra de Progresso
  progressContainer: { marginTop: 16 },
  progressTrack: { height: 10, backgroundColor: '#F3F4F6', borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5 },
  statusText: { fontSize: 11, fontWeight: 'bold', marginTop: 8, textAlign: 'right' },

  // Conteúdo Expandido
  expandedContent: { marginTop: 16 },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginBottom: 16 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#F9FAFB', padding: 16, borderRadius: 12 },
  statBox: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 20, fontWeight: 'bold', color: COLORS.textDark },
  statLabel: { fontSize: 11, color: COLORS.textLight, marginTop: 4, fontWeight: '500' },

  // Aviso
  warningBox: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7', 
    padding: 12, borderRadius: 10, marginTop: 12, gap: 8, borderWidth: 1, borderColor: '#FDE68A' 
  },
  warningText: { flex: 1, fontSize: 11, color: '#B45309', lineHeight: 16, fontWeight: '500' },

  // Empty State
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyIconBg: { 
    width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.iconBlueBg, 
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    elevation: 2, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8
  },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, lineHeight: 22 }
});