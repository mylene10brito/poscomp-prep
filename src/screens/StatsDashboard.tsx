import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../controllers/AuthContext';
import { getDashboardAnalytics, getEvolutionStats, getErrorAnalysis } from '../services/database';
import { COLORS } from '../styles/colors';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';

// ✅ Largura exata descontando o padding da tela e do card
const screenWidth = Dimensions.get('window').width;
const chartWidth = screenWidth - 80; 

const hexToRgba = (hex: string, opacity: number = 1) => {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

export default function StatsDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [evolution, setEvolution] = useState<any>(null); 
  const [errorAnalysis, setErrorAnalysis] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const loadAnalytics = async () => {
        if (!user?.id) return;
        try {
          const analytics = await getDashboardAnalytics(user.id);
          const evo = await getEvolutionStats(user.id);
          const errors = await getErrorAnalysis(user.id);
          setData(analytics);
          setEvolution(evo);
          setErrorAnalysis(errors);
        } catch (error) {
          console.error("❌ Erro ao carregar estatísticas:", error);
        } finally {
          setLoading(false);
        }
      };
      loadAnalytics();
    }, [user?.id])
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Processando seus dados...</Text>
      </View>
    );
  }

  const hasNoActivity = !data || (data.totalCorrect === 0 && data.totalWrong === 0 && (!data.examEvolution || data.examEvolution.length === 0));
  
  if (hasNoActivity) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.emptyIconBg}>
          <Ionicons name="analytics" size={60} color={COLORS.textLight} />
        </View>
        <Text style={styles.emptyTitle}>Sem dados suficientes</Text>
        <Text style={styles.emptyText}>Responda algumas questões e faça simulados para ver seus gráficos de evolução.</Text>
      </View>
    );
  }

  const chartConfig = {
    backgroundGradientFrom: COLORS.white,
    backgroundGradientTo: COLORS.white,
    color: (opacity = 1) => hexToRgba(COLORS.primary, opacity),
    labelColor: (opacity = 1) => hexToRgba(COLORS.textLight, opacity),
    strokeWidth: 2,
    barPercentage: 0.6,
    decimalPlaces: 0,
    propsForBackgroundLines: { strokeDasharray: '', stroke: '#F3F4F6' },
    // ✅ Reduz a fonte dos rótulos para ficar mais limpo
    propsForLabels: { fontSize: 10 },
  };

  const renderEvolutionCard = (title: string, period: any, icon: string, color: string, bgColor: string) => {
    if (!period) return null;
    return (
      <View style={[styles.evolutionCard, { borderTopColor: color }]}>
        <View style={styles.evolutionHeader}>
          <View style={[styles.evolutionIconBg, { backgroundColor: bgColor }]}>
            <Ionicons name={icon as any} size={16} color={color} />
          </View>
          <Text style={styles.evolutionTitle}>{title}</Text>
        </View>
        <View style={styles.evolutionStatsRow}>
          <View style={styles.evolutionStatBox}>
            <Text style={[styles.evolutionValue, { color }]}>{period.accuracy}%</Text>
            <Text style={styles.evolutionLabel}>Acertos</Text>
          </View>
          <View style={styles.evolutionStatBox}>
            <Text style={styles.evolutionValue}>{period.total}</Text>
            <Text style={styles.evolutionLabel}>Questões</Text>
          </View>
        </View>
      </View>
    );
  };

  const totalAnalyzedErrors = errorAnalysis.reduce((acc, curr) => acc + curr.count, 0);

  // ✅ Função para abreviar nomes longos (ex: "Fundamentos de Computação" -> "Fund. Computação")
  const formatTopicLabel = (topic: string) => {
    const words = topic.split(' ');
    if (topic.length > 14) {
      if (words.length >= 2) {
        return `${words[0].substring(0, 4)}. ${words[1].substring(0, 4)}.`; 
      }
      return topic.substring(0, 10) + '...';
    }
    return topic;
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
          <Ionicons name="analytics" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Seu Progresso</Text>
          <Text style={styles.subtitle}>Análise detalhada do seu desempenho</Text>
        </View>
      </View>

      {/* ANÁLISE DE ERROS */}
      {errorAnalysis.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconBg, { backgroundColor: COLORS.dangerBg }]}>
              <Ionicons name="warning" size={18} color={COLORS.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Por que você erra?</Text>
              <Text style={styles.cardSubtitle}>Principais motivos relatados</Text>
            </View>
          </View>
          
          <View style={styles.errorList}>
            {errorAnalysis.map((item, index) => {
              const percent = totalAnalyzedErrors > 0 ? Math.round((item.count / totalAnalyzedErrors) * 100) : 0;
              const color = index === 0 ? COLORS.danger : index === 1 ? COLORS.warning : COLORS.textLight;
              return (
                <View key={index} style={styles.errorItem}>
                  <View style={styles.errorRow}>
                    <View style={styles.errorLabelContainer}>
                      <View style={[styles.errorDot, { backgroundColor: color }]} />
                      <Text style={styles.errorLabel}>{item.error_reason}</Text>
                    </View>
                    <Text style={[styles.errorPercent, { color }]}>{percent}%</Text>
                  </View>
                  <View style={styles.errorBarBg}>
                    <View style={[styles.errorBarFill, { width: `${percent}%`, backgroundColor: color }]} />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* EVOLUÇÃO INDIVIDUAL */}
      {evolution && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconBg, { backgroundColor: COLORS.iconBlueBg }]}>
              <Ionicons name="trending-up" size={18} color={COLORS.iconBlue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Evolução Individual</Text>
              <Text style={styles.cardSubtitle}>Comparativo do seu rendimento</Text>
            </View>
          </View>
          
          <View style={styles.evolutionContainer}>
            {renderEvolutionCard('7 dias', evolution.last7Days, 'calendar-outline', COLORS.primary, COLORS.iconBlueBg)}
            {renderEvolutionCard('30 dias', evolution.last30Days, 'calendar', COLORS.secondary, '#E0F2FE')}
            {renderEvolutionCard('Total', evolution.allTime, 'time-outline', COLORS.success, COLORS.successBg)}
          </View>
        </View>
      )}

      {/* GRÁFICO: PIZZA (Acertos vs Erros) */}
      {(data.totalCorrect > 0 || data.totalWrong > 0) && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconBg, { backgroundColor: COLORS.successBg }]}>
              <Ionicons name="pie-chart" size={18} color={COLORS.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Visão Geral</Text>
              <Text style={styles.cardSubtitle}>Acertos vs Erros</Text>
            </View>
          </View>
          <View style={styles.chartContainer}>
            <PieChart
              data={[
                { name: 'Acertos', population: data.totalCorrect, color: COLORS.success, legendFontColor: COLORS.textDark, legendFontSize: 13 },
                { name: 'Erros', population: data.totalWrong, color: COLORS.danger, legendFontColor: COLORS.textDark, legendFontSize: 13 },
              ]}
              width={chartWidth}
              height={200}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        </View>
      )}

      {/* GRÁFICO: BARRAS (Acertos por Disciplina) */}
      {data.topicPerformance && data.topicPerformance.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconBg, { backgroundColor: COLORS.iconPurpleBg }]}>
              <Ionicons name="bar-chart" size={18} color={COLORS.iconPurple} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Acertos por Disciplina</Text>
              <Text style={styles.cardSubtitle}>Seu desempenho em cada matéria</Text>
            </View>
          </View>
          <BarChart
            data={{
              labels: data.topicPerformance.map((t: any) => formatTopicLabel(t.topic)),
              datasets: [{ data: data.topicPerformance.map((t: any) => t.score) }]
            }}
            width={chartWidth}
            height={220}
            yAxisLabel=""
            yAxisSuffix="%"
            chartConfig={{
              ...chartConfig,
              fillShadowGradient: COLORS.primary,
              fillShadowGradientOpacity: 0.9,
              color: (opacity = 1) => hexToRgba(COLORS.primary, opacity),
            }}
            style={styles.chart}
            fromZero
            showValuesOnTopOfBars
          />
        </View>
      )}

      {/* GRÁFICO: LINHA (Evolução nos Simulados) */}
      {data.examEvolution && data.examEvolution.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconBg, { backgroundColor: COLORS.successBg }]}>
              <Ionicons name="trending-up" size={18} color={COLORS.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Evolução nos Simulados</Text>
              <Text style={styles.cardSubtitle}>Notas dos últimos simulados</Text>
            </View>
          </View>
          <LineChart
            data={{
              // ✅ Remove a hora, deixa apenas "28/11" para não lotar
              labels: data.examEvolution.map((e: any) => e.label.split(' ')[0]),
              datasets: [{ data: data.examEvolution.map((e: any) => e.score) }]
            }}
            width={chartWidth}
            height={220}
            yAxisLabel=""
            yAxisSuffix="%"
            chartConfig={{
              ...chartConfig,
              color: (opacity = 1) => hexToRgba(COLORS.success, opacity),
              propsForDots: { r: '5', strokeWidth: '2', stroke: COLORS.success },
            }}
            bezier
            style={styles.chart}
            fromZero
          />
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20 },
  
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background, padding: 20 },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },
  emptyIconBg: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, lineHeight: 22, paddingHorizontal: 20 },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 24, gap: 16 },
  headerIconBg: { 
    width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primary, 
    justifyContent: 'center', alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 
  },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark },
  subtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },

  // Card
  card: { 
    backgroundColor: COLORS.white, borderRadius: 20, padding: 20, marginBottom: 20, 
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  cardIconBg: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark },
  cardSubtitle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  
  chartContainer: { alignItems: 'center', marginLeft: -10 },
  // ✅ Correção do Chart para ele não vazar
  chart: { borderRadius: 16, marginVertical: 8, marginLeft: -15 },

  // Erros
  errorList: { gap: 16 },
  errorItem: { gap: 8 },
  errorRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  errorLabelContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  errorDot: { width: 8, height: 8, borderRadius: 4 },
  errorLabel: { fontSize: 13, fontWeight: 'bold', color: COLORS.textDark },
  errorPercent: { fontSize: 13, fontWeight: 'bold' },
  errorBarBg: { height: 8, backgroundColor: '#F3F4F6', borderRadius: 4, overflow: 'hidden' },
  errorBarFill: { height: '100%', borderRadius: 4 },

  // Evolução
  evolutionContainer: { flexDirection: 'row', gap: 10 },
  evolutionCard: { 
    flex: 1, backgroundColor: '#F9FAFB', borderRadius: 16, padding: 14, borderTopWidth: 4,
    elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2
  },
  evolutionHeader: { alignItems: 'center', marginBottom: 12 },
  evolutionIconBg: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  evolutionTitle: { fontSize: 11, fontWeight: 'bold', color: COLORS.textDark, textAlign: 'center' },
  evolutionStatsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  evolutionStatBox: { alignItems: 'center' },
  evolutionValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark },
  evolutionLabel: { fontSize: 10, color: COLORS.textLight, marginTop: 2 },
});