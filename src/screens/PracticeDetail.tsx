import { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, 
  ActivityIndicator, Alert, Modal, Animated, Platform 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS } from '../styles/colors';
import { useAuth } from '../controllers/AuthContext';
import { 
  saveHistory, toggleFavorite, isFavorited, getQuestionById, 
  updateSpacedRepetition, getUserNotebooks, addQuestionToNotebook 
} from '../services/database';
import { imageAssets } from '../data/imageAssets';

export default function PracticeDetail({ route, navigation }: any) {
  const { question: questionFromRoute } = route.params;
  const { user } = useAuth();

  const [question, setQuestion] = useState<any>(questionFromRoute);
  const [loadingQuestion, setLoadingQuestion] = useState(!questionFromRoute?.options?.length);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [favorited, setFavorited] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [notebooks, setNotebooks] = useState<any[]>([]);
  const [loadingNotebooks, setLoadingNotebooks] = useState(false);

  const [xpGained, setXpGained] = useState(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const ensureQuestionLoaded = async () => {
      try {
        if (questionFromRoute?.options && questionFromRoute.options.length > 0) {
          setLoadingQuestion(false);
          return;
        }
        const fullQuestion = await getQuestionById(questionFromRoute.id);
        if (fullQuestion) setQuestion(fullQuestion);
      } catch (error) {
        console.error("❌ Erro ao buscar questão:", error);
      } finally {
        setLoadingQuestion(false);
      }
    };
    ensureQuestionLoaded();
  }, [questionFromRoute?.id]);

  useEffect(() => {
    const checkFavoriteStatus = async () => {
      try {
        if (!user?.id) return;
        const status = await isFavorited(user.id, question.id);
        setFavorited(status);
      } catch (error) {
        console.error("❌ Erro ao verificar favorito:", error);
      }
    };
    checkFavoriteStatus();
  }, [user?.id, question.id]);

  const playXpAnimation = (isCorrect: boolean) => {
    const points = isCorrect ? 10 : 2;
    setXpGained(points);

    fadeAnim.setValue(0);
    translateY.setValue(0);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: -80,
        duration: 1500,
        useNativeDriver: true,
      }),
    ]).start(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        delay: 800,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleSelectOption = async (index: number) => {
    if (selectedOption !== null || saving) return;
    setSelectedOption(index);
    
    const isCorrect = index === question.correctOptionIndex;
    
    if (isCorrect) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    if (!isCorrect) {
      setShowErrorModal(true);
    } else {
      await saveAnswer(isCorrect, null);
    }
  };

  const saveAnswer = async (isCorrect: boolean, reason: string | null) => {
    setSaving(true);
    try {
      if (!user?.id) throw new Error('Usuário não autenticado');
      await saveHistory(user.id, question.id, isCorrect, reason);
      await updateSpacedRepetition(user.id, question.id, isCorrect);
      playXpAnimation(isCorrect);
    } catch (error) {
      console.error("❌ Erro ao salvar histórico/SRS:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleErrorReason = async (reason: string | null) => {
    setShowErrorModal(false);
    await saveAnswer(false, reason);
  };

  const handleFavorite = async () => {
    try {
      if (!user?.id) throw new Error('Usuário não autenticado');
      const newStatus = await toggleFavorite(user.id, question.id);
      setFavorited(newStatus);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o favorito.');
    }
  };

  const openNotebookModal = async () => {
    setModalVisible(true);
    if (!user?.id) return;
    setLoadingNotebooks(true);
    try {
      const data = await getUserNotebooks(user.id);
      setNotebooks(data);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível carregar seus cadernos.');
    } finally {
      setLoadingNotebooks(false);
    }
  };

  const handleAddToNotebook = async (notebookId: number, notebookTitle: string) => {
    try {
      await addQuestionToNotebook(notebookId, question.id);
      setModalVisible(false);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      Alert.alert('✅ Salvo!', `Questão adicionada ao caderno "${notebookTitle}".`);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível adicionar a questão ao caderno.');
    }
  };

  if (loadingQuestion) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando questão...</Text>
      </View>
    );
  }

  const isCorrect = selectedOption === question.correctOptionIndex;
  const hasAnswered = selectedOption !== null && !showErrorModal;
  
  const questionImages: string[] = question.image_url
    ? (Array.isArray(question.image_url) ? question.image_url : [question.image_url])
    : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      
      {/* ANIMAÇÃO DE XP FLUTUANTE */}
      <Animated.View 
        style={[styles.xpFloatingContainer, { opacity: fadeAnim, transform: [{ translateY }] }]}
        pointerEvents="none"
      >
        <Text style={styles.xpFloatingText}>+{xpGained} XP</Text>
        <Ionicons name="star" size={18} color="#F59E0B" />
      </Animated.View>

      <ScrollView 
        style={styles.container} 
        contentContainerStyle={styles.content} 
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER DA QUESTÃO */}
        <View style={styles.header}>
          <View style={styles.tag}>
            <Text style={styles.topic}>{question.topic}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={openNotebookModal} style={styles.actionBtn} activeOpacity={0.6}>
              <Ionicons name="folder-outline" size={24} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleFavorite} style={styles.actionBtn} activeOpacity={0.6}>
              <Ionicons name={favorited ? "star" : "star-outline"} size={24} color={favorited ? COLORS.warning : COLORS.textLight} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.metaInfo}>POSCOMP {question.year} • Questão #{question.id}</Text>

        {/* CARD DO ENUNCIADO */}
        <View style={styles.questionCard}>
          <Text style={styles.statement}>{question.statement}</Text>
          {questionImages.map((imageName: string) => {
            const imageSource = imageAssets[imageName];
            if (!imageSource) return null;
            return <Image key={imageName} source={imageSource} style={styles.questionImage} resizeMode="contain" />;
          })}
        </View>

        <Text style={styles.optionsTitle}>Escolha uma alternativa:</Text>
        
        {/* ALTERNATIVAS */}
        <View style={styles.optionsContainer}>
          {question.options.map((option: string, index: number) => {
            const isSelected = index === selectedOption;
            const isCorrectOption = index === question.correctOptionIndex;
            
            let btnStyle: any = styles.optionButton;
            let letterBgStyle: any = styles.optionLetterBg;
            let letterTextStyle: any = styles.optionLetterText;
            let optionTextStyle: any = styles.optionText;

            if (hasAnswered) {
              if (isCorrectOption) {
                btnStyle = [styles.optionButton, styles.correctBtn];
                letterBgStyle = [styles.optionLetterBg, styles.correctLetterBg];
                letterTextStyle = [styles.optionLetterText, { color: COLORS.white }];
                optionTextStyle = [styles.optionText, styles.correctText];
              } else if (isSelected) {
                btnStyle = [styles.optionButton, styles.wrongBtn];
                letterBgStyle = [styles.optionLetterBg, styles.wrongLetterBg];
                letterTextStyle = [styles.optionLetterText, { color: COLORS.white }];
                optionTextStyle = [styles.optionText, styles.wrongText];
              } else {
                btnStyle = [styles.optionButton, { opacity: 0.5 }];
              }
            } else if (isSelected) {
               btnStyle = [styles.optionButton, styles.selectedBtn];
               letterBgStyle = [styles.optionLetterBg, styles.selectedLetterBg];
               letterTextStyle = [styles.optionLetterText, { color: COLORS.white }];
            }

            return (
              <TouchableOpacity
                key={index}
                style={btnStyle}
                onPress={() => handleSelectOption(index)}
                activeOpacity={0.7}
                disabled={hasAnswered || saving}
              >
                <View style={letterBgStyle}>
                  <Text style={letterTextStyle}>{String.fromCharCode(65 + index)}</Text>
                </View>
                <Text style={optionTextStyle}>{option}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* FEEDBACK DE ACERTO/ERRO */}
        {hasAnswered && (
          <View style={[styles.feedbackBox, isCorrect ? styles.feedbackCorrect : styles.feedbackWrong]}>
            <View style={styles.feedbackHeader}>
              <Ionicons name={isCorrect ? "checkmark-circle" : "close-circle"} size={28} color={isCorrect ? COLORS.success : COLORS.danger} />
              <Text style={[styles.feedbackText, isCorrect ? styles.textCorrect : styles.textWrong]}>
                {isCorrect ? 'Parabéns, você acertou!' : 'Ops, resposta incorreta.'}
              </Text>
            </View>
            <Text style={[styles.feedbackSubtext, isCorrect ? styles.textCorrect : styles.textWrong]}>
              {isCorrect 
                ? `Você ganhou +10 XP e manteve o ritmo de estudos!`
                : `A resposta correta era a letra ${String.fromCharCode(65 + question.correctOptionIndex)}. Você ganhou +2 XP pela tentativa.`
              }
            </Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FOOTER FIXO COM BOTÃO DE AÇÃO */}
      {hasAnswered && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.nextButton} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Text style={styles.nextButtonText}>Voltar para a Lista</Text>
            <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      )}

      {/* MODAL DE MOTIVO DO ERRO */}
      <Modal visible={showErrorModal} transparent animationType="fade">
        <View style={styles.modalOverlayCenter}>
          <View style={styles.errorModalBox}>
            <View style={styles.errorIconBg}>
              <Ionicons name="sad" size={40} color={COLORS.danger} />
            </View>
            <Text style={styles.errorTitle}>Por que você errou?</Text>
            <Text style={styles.errorDesc}>Identificar o erro ajuda o app a criar estratégias de estudo melhores para você.</Text>
            
            <View style={styles.reasonsContainer}>
              <TouchableOpacity style={styles.reasonBtn} onPress={() => handleErrorReason('Falta de conhecimento')}>
                <Ionicons name="book-outline" size={20} color={COLORS.textDark} />
                <Text style={styles.reasonText}>Falta de conhecimento</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.reasonBtn} onPress={() => handleErrorReason('Erro de interpretação')}>
                <Ionicons name="eye-outline" size={20} color={COLORS.textDark} />
                <Text style={styles.reasonText}>Erro de interpretação</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.reasonBtn} onPress={() => handleErrorReason('Falta de tempo')}>
                <Ionicons name="time-outline" size={20} color={COLORS.textDark} />
                <Text style={styles.reasonText}>Falta de tempo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.reasonBtn} onPress={() => handleErrorReason('Questão difícil')}>
                <Ionicons name="flame-outline" size={20} color={COLORS.textDark} />
                <Text style={styles.reasonText}>Questão muito difícil</Text>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity style={styles.skipBtn} onPress={() => handleErrorReason(null)}>
              <Text style={styles.skipText}>Pular análise</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL DE CADERNOS */}
      <Modal visible={modalVisible} transparent={true} animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Salvar em qual caderno?</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close-circle" size={28} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>
            {loadingNotebooks ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 30 }} />
            ) : notebooks.length === 0 ? (
              <View style={styles.emptyModal}>
                <Text style={styles.emptyModalText}>Você ainda não tem cadernos criados.</Text>
                <TouchableOpacity style={styles.btnCreateNotebook} onPress={() => { setModalVisible(false); navigation.navigate('NotebooksList'); }}>
                  <Text style={styles.btnCreateNotebookText}>Criar meu primeiro caderno</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                {notebooks.map((item) => (
                  <TouchableOpacity key={String(item.id)} style={styles.notebookItem} onPress={() => handleAddToNotebook(item.id, item.title)} activeOpacity={0.7}>
                    <View style={styles.notebookIcon}><Ionicons name="folder" size={20} color="#EA580C" /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notebookTitle}>{item.title}</Text>
                      <Text style={styles.notebookCount}>{item.question_count} questões</Text>
                    </View>
                    <Ionicons name="add-circle" size={26} color={COLORS.primary} />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },
  
  // Header
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  tag: { backgroundColor: '#E0F2FE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, maxWidth: '70%' },
  topic: { fontSize: 12, fontWeight: 'bold', color: '#0284C7' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionBtn: { padding: 4 },
  metaInfo: { fontSize: 12, color: COLORS.textLight, marginBottom: 16, fontWeight: '500' },

  // Question Card
  questionCard: { backgroundColor: COLORS.white, padding: 24, borderRadius: 20, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, marginBottom: 24 },
  statement: { fontSize: 16, color: COLORS.textDark, lineHeight: 24, fontWeight: '500', marginBottom: 16 },
  questionImage: { width: '100%', height: 220, marginTop: 8, marginBottom: 8, borderRadius: 8, backgroundColor: '#F9FAFB' },
  
  // Options
  optionsTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 16 },
  optionsContainer: { gap: 12 },
  optionButton: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', padding: 16, 
    borderRadius: 16, borderWidth: 1.5, borderColor: COLORS.border 
  },
  selectedBtn: { borderColor: COLORS.primary, backgroundColor: '#F0F9FF' },
  optionLetterBg: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', marginRight: 16, borderWidth: 1, borderColor: COLORS.border },
  selectedLetterBg: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  optionLetterText: { fontSize: 15, fontWeight: 'bold', color: COLORS.textLight },
  optionText: { flex: 1, fontSize: 15, color: COLORS.textDark, lineHeight: 22 },

  // Correct / Wrong
  correctBtn: { backgroundColor: '#F0FDF4', borderColor: COLORS.success, borderWidth: 2 },
  correctLetterBg: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  correctText: { color: '#166534', fontWeight: 'bold' },
  wrongBtn: { backgroundColor: '#FEF2F2', borderColor: COLORS.danger, borderWidth: 2 },
  wrongLetterBg: { backgroundColor: COLORS.danger, borderColor: COLORS.danger },
  wrongText: { color: '#991B1B', fontWeight: 'bold' },
  
  // Feedback Box
  feedbackBox: { padding: 20, borderRadius: 20, marginTop: 24, borderWidth: 2 },
  feedbackCorrect: { backgroundColor: '#F0FDF4', borderColor: COLORS.success },
  feedbackWrong: { backgroundColor: '#FEF2F2', borderColor: COLORS.danger },
  feedbackHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  feedbackText: { fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
  feedbackSubtext: { fontSize: 14, lineHeight: 22, fontWeight: '500' },
  textCorrect: { color: '#166534' },
  textWrong: { color: '#991B1B' },

  // Footer Fixo
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.white, padding: 20, borderTopWidth: 1, borderTopColor: COLORS.border, elevation: 10 },
  nextButton: { flexDirection: 'row', backgroundColor: COLORS.primary, padding: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 8 },
  nextButtonText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },

  // Animação XP
  xpFloatingContainer: {
    position: 'absolute', top: '40%', alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FEF3C7', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 24,
    zIndex: 999, borderWidth: 2, borderColor: '#FDE68A',
    elevation: 10, shadowColor: '#F59E0B', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6,
  },
  xpFloatingText: { fontSize: 22, fontWeight: '900', color: '#D97706', marginRight: 6 },

  // Modal de Erro
  modalOverlayCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  errorModalBox: { backgroundColor: COLORS.white, borderRadius: 24, padding: 24, width: '100%', alignItems: 'center' },
  errorIconBg: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  errorTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  errorDesc: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  reasonsContainer: { width: '100%', gap: 10, marginBottom: 16 },
  reasonBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  reasonText: { fontSize: 15, fontWeight: '500', color: COLORS.textDark },
  skipBtn: { paddingVertical: 12 },
  skipText: { fontSize: 14, color: COLORS.textLight, textDecorationLine: 'underline' },

  // Modal de Cadernos
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark },
  notebookItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  notebookIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFEDD5', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  notebookTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark },
  notebookCount: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  emptyModal: { alignItems: 'center', paddingVertical: 30 },
  emptyModalText: { color: COLORS.textLight, fontSize: 15, marginBottom: 16 },
  btnCreateNotebook: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  btnCreateNotebookText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 }
});