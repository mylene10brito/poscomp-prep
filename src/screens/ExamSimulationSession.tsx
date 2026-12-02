import { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, 
  Modal, Alert, ActivityIndicator, Image, FlatList, Platform 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../controllers/AuthContext';
import { saveHistory, saveExamResult, updateSpacedRepetition } from '../services/database';
import { imageAssets } from '../data/imageAssets';
import { COLORS } from '../styles/colors';

export default function ExamSimulationSession({ route, navigation }: any) {
  const { questions, timeLimit, title } = route.params;
  const { user } = useAuth();

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(timeLimit);
  
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  
  const [showGrid, setShowGrid] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  // ✅ Cronômetro otimizado (não recria o interval a cada segundo)
  useEffect(() => {
    if (finished) return;

    const timer = setInterval(() => {
      setTimeLeft((prev: number) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [finished]);

  // ✅ Finaliza se o tempo esgotar
  useEffect(() => {
    if (timeLeft === 0 && !finished) {
      handleFinish(true);
    }
  }, [timeLeft, finished]);

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (optionIndex: number) => {
    Haptics.selectionAsync();
    setAnswers(prev => ({ ...prev, [currentIndex]: optionIndex }));
  };

  const toggleFlag = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFlagged(prev => ({ ...prev, [currentIndex]: !prev[currentIndex] }));
  };

  const handleFinish = async (timeOut = false) => {
    if (finished || saving) return;
    setShowConfirm(false);
    setFinished(true);
    setSaving(true);
    
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    let correctCount = 0;
    questions.forEach((q: any, index: number) => {
      if (answers[index] === q.correctOptionIndex) {
        correctCount++;
      }
    });
    setScore(correctCount);

    try {
      if (!user?.id) return;

      for (let i = 0; i < questions.length; i++) {
        if (answers[i] !== undefined) {
          const isCorrect = answers[i] === questions[i].correctOptionIndex;
          await saveHistory(user.id, questions[i].id, isCorrect);
          await updateSpacedRepetition(user.id, questions[i].id, isCorrect);
        }
      }

      await saveExamResult(
        user.id,
        title,
        questions.length,
        correctCount,
        timeLimit - timeLeft
      );
    } catch (error) {
      console.error("❌ Erro ao salvar simulação:", error);
      Alert.alert('Erro', 'Não foi possível salvar o resultado no banco.');
    } finally {
      setSaving(false);
    }
  };

  const openConfirmModal = () => {
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < questions.length) {
      Alert.alert(
        'Atenção',
        `Você ainda tem ${questions.length - answeredCount} questões não respondidas.`,
        [
          { text: 'Continuar Prova', style: 'cancel' },
          { text: 'Entregar Mesmo Assim', style: 'destructive', onPress: () => setShowConfirm(true) }
        ]
      );
    } else {
      setShowConfirm(true);
    }
  };

  // ==========================================
  // TELA DE RESULTADO GAMIFICADA
  // ==========================================
  if (finished) {
    const percent = Math.round((score / questions.length) * 100);
    const unansweredCount = questions.length - Object.keys(answers).length;
    const wrongCount = questions.length - score - unansweredCount;
    
    const sessionXpGained = (score * 10) + (wrongCount * 2);

    let motivationalMessage = "Continue treinando!";
    let motivationalColor = COLORS.warning;
    if (percent >= 70) {
      motivationalMessage = "Excelente desempenho! 🚀";
      motivationalColor = COLORS.success;
    } else if (percent >= 50) {
      motivationalMessage = "Bom trabalho! Quase lá.";
      motivationalColor = COLORS.primary;
    } else {
      motivationalMessage = "Não desista, a ofensiva continua!";
      motivationalColor = COLORS.danger;
    }

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.resultScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.resultContainer}>
            <View style={styles.resultHeader}>
              <View style={styles.trophyBg}>
                <Ionicons name="trophy" size={60} color={COLORS.warning} />
              </View>
              <Text style={styles.resultTitle}>Prova Finalizada!</Text>
              <Text style={styles.resultSubtitle}>{title}</Text>
            </View>

            <View style={styles.scoreCard}>
              <Text style={styles.scorePercent}>{percent}%</Text>
              <Text style={styles.scoreLabel}>Aproveitamento</Text>
              <Text style={styles.scoreDetail}>{score} de {questions.length} acertos</Text>
              <View style={[styles.motivationalBadge, { backgroundColor: motivationalColor + '20' }]}>
                <Text style={[styles.motivationalText, { color: motivationalColor }]}>
                  {motivationalMessage}
                </Text>
              </View>
            </View>

            {/* CARD DE XP */}
            <View style={styles.xpCard}>
              <View style={styles.xpIconBg}>
                <Ionicons name="star" size={24} color={COLORS.xp} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.xpTitle}>Recompensa da Sessão</Text>
                <Text style={styles.xpSubtitle}>Você evoluiu seu nível com esta prova.</Text>
              </View>
              <Text style={styles.xpValue}>+{sessionXpGained} XP</Text>
            </View>

            <View style={styles.resultStats}>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: COLORS.success }]}>{score}</Text>
                <Text style={styles.statLabel}>Acertos</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: COLORS.danger }]}>{wrongCount}</Text>
                <Text style={styles.statLabel}>Erros</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: COLORS.textLight }]}>{unansweredCount}</Text>
                <Text style={styles.statLabel}>Em branco</Text>
              </View>
            </View>

            <TouchableOpacity 
              style={styles.btnFinish} 
              onPress={() => navigation.navigate('MainTabs', { screen: 'Histórico' })}
              activeOpacity={0.8}
            >
              <Text style={styles.btnFinishText}>Ver no Histórico</Text>
              <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==========================================
  // TELA DA PROVA
  // ==========================================
  const q = questions[currentIndex];
  const isFlagged = flagged[currentIndex];
  const selectedOption = answers[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;
  
  const questionImages: string[] = q.image_url
    ? (Array.isArray(q.image_url) ? q.image_url : [q.image_url])
    : [];

  return (
    <SafeAreaView style={styles.container}>
      
      {/* HEADER DA PROVA */}
      <View style={styles.header}>
        <View style={styles.timerBox}>
          <Ionicons name="time" size={20} color={timeLeft < 300 ? COLORS.danger : COLORS.primary} />
          <Text style={[styles.timerText, timeLeft < 300 && { color: COLORS.danger }]}>
            {formatTime(timeLeft)}
          </Text>
        </View>

        <Text style={styles.progressText}>{currentIndex + 1} / {questions.length}</Text>

        <TouchableOpacity onPress={() => setShowGrid(true)} style={styles.gridBtn} activeOpacity={0.7}>
          <Ionicons name="grid" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.progressBarBackground}>
        <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
      </View>

      {/* CONTEÚDO DA QUESTÃO */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.questionHeader}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{q.topic} • {q.year}</Text>
          </View>
          <TouchableOpacity onPress={toggleFlag} style={styles.flagBtn} activeOpacity={0.7}>
            <Ionicons 
              name={isFlagged ? "flag" : "flag-outline"} 
              size={24} 
              color={isFlagged ? COLORS.warning : COLORS.textLight} 
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.statement}>{q.statement}</Text>

        {questionImages.map((imageName: string) => {
          const imageSource = imageAssets[imageName];
          if (!imageSource) return null;
          return (
            <Image key={imageName} source={imageSource} style={styles.questionImage} resizeMode="contain" />
          );
        })}

        <View style={styles.optionsContainer}>
          {q.options.map((option: string, index: number) => {
            const isSelected = selectedOption === index;
            return (
              <TouchableOpacity
                key={index}
                style={[styles.optionBtn, isSelected && styles.optionBtnSelected]}
                onPress={() => handleSelectOption(index)}
                activeOpacity={0.7}
              >
                <View style={[styles.optionLetter, isSelected && { backgroundColor: COLORS.primary }]}>
                  <Text style={[styles.optionLetterText, isSelected && { color: COLORS.white }]}>
                    {String.fromCharCode(65 + index)}
                  </Text>
                </View>
                <Text style={[styles.optionText, isSelected && { color: COLORS.primary, fontWeight: 'bold' }]}>
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FOOTER DE NAVEGAÇÃO */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.navBtn, currentIndex === 0 && { opacity: 0.3 }]} 
          onPress={() => setCurrentIndex(prev => prev - 1)}
          disabled={currentIndex === 0}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={COLORS.textDark} />
          <Text style={styles.navText}>Anterior</Text>
        </TouchableOpacity>

        {currentIndex === questions.length - 1 ? (
          <TouchableOpacity style={styles.btnSubmit} onPress={openConfirmModal} activeOpacity={0.8}>
            <Text style={styles.btnSubmitText}>Entregar Prova</Text>
            <Ionicons name="checkmark-done" size={20} color={COLORS.white} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.navBtnPrimary} 
            onPress={() => setCurrentIndex(prev => prev + 1)}
            activeOpacity={0.8}
          >
            <Text style={[styles.navText, { color: COLORS.white }]}>Próxima</Text>
            <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
          </TouchableOpacity>
        )}
      </View>

      {/* MODAL: GRID DE QUESTÕES */}
      <Modal visible={showGrid} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Navegação Rápida</Text>
              <TouchableOpacity onPress={() => setShowGrid(false)}>
                <Ionicons name="close-circle" size={28} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={questions}
              numColumns={5}
              keyExtractor={(_, index) => String(index)}
              contentContainerStyle={{ paddingBottom: 20 }}
              renderItem={({ item, index }) => {
                const isCurrent = index === currentIndex;
                const isAnswered = answers[index] !== undefined;
                const isFlaggedItem = flagged[index];

                let bgColor = '#F3F4F6';
                let textColor = COLORS.textDark;
                
                if (isAnswered) { bgColor = COLORS.successBg; textColor = COLORS.success; }
                if (isFlaggedItem) { bgColor = COLORS.warningBg; textColor = COLORS.warning; }
                if (isCurrent) { bgColor = COLORS.primary; textColor = COLORS.white; }

                return (
                  <TouchableOpacity
                    style={[styles.gridItem, { backgroundColor: bgColor }]}
                    onPress={() => {
                      setCurrentIndex(index);
                      setShowGrid(false);
                    }}
                  >
                    <Text style={[styles.gridItemText, { color: textColor }]}>{index + 1}</Text>
                  </TouchableOpacity>
                );
              }}
            />
            
            <View style={styles.legendContainer}>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: COLORS.successBg }]} /><Text style={styles.legendText}>Respondida</Text></View>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: COLORS.warningBg }]} /><Text style={styles.legendText}>Marcada</Text></View>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#F3F4F6' }]} /><Text style={styles.legendText}>Em branco</Text></View>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL: CONFIRMAÇÃO */}
      <Modal visible={showConfirm} transparent animationType="fade">
        <View style={styles.modalOverlayCenter}>
          <View style={styles.confirmBox}>
            <View style={styles.confirmIconBg}>
              <Ionicons name="help-circle" size={40} color={COLORS.primary} />
            </View>
            <Text style={styles.confirmTitle}>Entregar Prova?</Text>
            <Text style={styles.confirmDesc}>
              Após entregar, você não poderá alterar suas respostas.
            </Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setShowConfirm(false)} activeOpacity={0.7}>
                <Text style={styles.btnCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnConfirm} onPress={() => handleFinish(false)} activeOpacity={0.8}>
                {saving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnConfirmText}>Entregar</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  
  // Header
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  timerBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, elevation: 2, gap: 6 },
  timerText: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
  progressText: { fontSize: 14, color: COLORS.textLight, fontWeight: 'bold' },
  gridBtn: { padding: 8, backgroundColor: COLORS.white, borderRadius: 12, elevation: 2 },
  
  progressBarBackground: { height: 6, backgroundColor: '#E5E7EB', width: '100%' },
  progressBarFill: { height: '100%', backgroundColor: COLORS.secondary },

  // Conteúdo
  content: { flex: 1, padding: 20 },
  questionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  tag: { backgroundColor: COLORS.iconBlueBg, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  tagText: { color: COLORS.iconBlue, fontSize: 12, fontWeight: 'bold' },
  flagBtn: { padding: 4 },
  
  statement: { fontSize: 16, color: COLORS.textDark, lineHeight: 24, fontWeight: '500', marginBottom: 16 },
  questionImage: { width: '100%', height: 200, marginBottom: 16, borderRadius: 12, backgroundColor: '#F9FAFB' },

  optionsContainer: { gap: 12 },
  optionBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 16, borderRadius: 16, borderWidth: 2, borderColor: COLORS.border },
  optionBtnSelected: { borderColor: COLORS.primary, backgroundColor: '#F0F9FF' },
  optionLetter: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  optionLetterText: { fontSize: 15, fontWeight: 'bold', color: COLORS.textLight },
  optionText: { flex: 1, fontSize: 15, color: COLORS.textDark, lineHeight: 22 },

  // Footer
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  navBtn: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8 },
  navBtnPrimary: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, gap: 8, elevation: 2 },
  navText: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark },
  btnSubmit: { flexDirection: 'row', backgroundColor: COLORS.danger, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, alignItems: 'center', gap: 6, elevation: 2 },
  btnSubmitText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },

  // Modais
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark },
  
  gridItem: { flex: 1, aspectRatio: 1, margin: 4, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  gridItemText: { fontSize: 15, fontWeight: 'bold' },
  
  legendContainer: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { fontSize: 11, color: COLORS.textLight },

  modalOverlayCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  confirmBox: { backgroundColor: COLORS.white, borderRadius: 24, padding: 24, width: '100%', alignItems: 'center' },
  confirmIconBg: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#E0F2FE', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  confirmTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  confirmDesc: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  confirmActions: { flexDirection: 'row', gap: 12, width: '100%' },
  btnCancel: { flex: 1, backgroundColor: '#F3F4F6', padding: 16, borderRadius: 14, alignItems: 'center' },
  btnCancelText: { fontWeight: 'bold', color: COLORS.textDark, fontSize: 15 },
  btnConfirm: { flex: 1, backgroundColor: COLORS.danger, padding: 16, borderRadius: 14, alignItems: 'center' },
  btnConfirmText: { fontWeight: 'bold', color: COLORS.white, fontSize: 15 },

  // Result Screen
  resultScroll: { flexGrow: 1, justifyContent: 'center' },
  resultContainer: { padding: 24 },
  resultHeader: { alignItems: 'center', marginBottom: 24 },
  trophyBg: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.xpBg, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  resultTitle: { fontSize: 28, fontWeight: 'bold', color: COLORS.textDark },
  resultSubtitle: { fontSize: 14, color: COLORS.textLight, marginTop: 4 },
  
  scoreCard: { backgroundColor: COLORS.white, borderRadius: 24, padding: 24, alignItems: 'center', marginBottom: 16, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 },
  scorePercent: { fontSize: 52, fontWeight: '900', color: COLORS.primary },
  scoreLabel: { fontSize: 13, color: COLORS.textLight, fontWeight: 'bold', textTransform: 'uppercase', marginTop: 8 },
  scoreDetail: { fontSize: 16, color: COLORS.textDark, marginTop: 8, fontWeight: '500' },
  motivationalBadge: { marginTop: 16, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  motivationalText: { fontSize: 14, fontWeight: 'bold' },
  
  xpCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.xpBg, borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#FDE68A' },
  xpIconBg: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  xpTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.xpDark },
  xpSubtitle: { fontSize: 12, color: COLORS.xpDark, marginTop: 2, opacity: 0.8 },
  xpValue: { fontSize: 22, fontWeight: 'bold', color: COLORS.xpDark },

  resultStats: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.white, padding: 20, borderRadius: 20, marginBottom: 24, elevation: 2 },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold', marginBottom: 4 },
  statLabel: { fontSize: 12, color: COLORS.textLight },
  statDivider: { width: 1, height: 40, backgroundColor: '#E5E7EB' },
  
  btnFinish: { flexDirection: 'row', backgroundColor: COLORS.primary, padding: 18, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 8, elevation: 4, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 },
  btnFinishText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
});