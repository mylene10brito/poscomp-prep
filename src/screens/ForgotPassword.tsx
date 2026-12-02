import { useState } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Alert, 
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, SafeAreaView, LayoutAnimation, UIManager 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Input } from '../components/Input';
import { COLORS } from '../styles/colors';
import { checkEmailExists, verifyUserIdentity, resetUserPassword } from '../services/database';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Habilita animações de layout no Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function ForgotPassword({ navigation }: any) {
  const [step, setStep] = useState(1); // 1 = Email, 2 = Nome, 3 = Nova Senha
  const [email, setEmail] = useState('');
  const [securityName, setSecurityName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // ETAPA 1: Verificar E-mail
  const handleVerifyEmail = async () => {
    const emailLimpo = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(emailLimpo)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return Alert.alert('Atenção', 'Digite um e-mail válido (exemplo@email.com).');
    }

    try {
      setLoading(true);
      const exists = await checkEmailExists(emailLimpo);
      if (exists) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setStep(2); 
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert('Não encontrado', 'Este e-mail não está cadastrado no aplicativo.');
      }
    } catch (error) {
      console.error('Erro ao verificar e-mail:', error);
      Alert.alert('Erro', 'Não foi possível verificar o e-mail. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // ETAPA 2: Verificar Identidade (Nome)
  const handleVerifyName = async () => {
    const nomeLimpo = securityName.trim();
    if (!nomeLimpo) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return Alert.alert('Atenção', 'Digite o nome para verificação.');
    }

    try {
      setLoading(true);
      const isValid = await verifyUserIdentity(email.trim().toLowerCase(), nomeLimpo);
      if (isValid) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setStep(3);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert('Falha na verificação', 'O nome não corresponde ao cadastrado nesta conta.');
      }
    } catch (error) {
      console.error('Erro ao verificar identidade:', error);
      Alert.alert('Erro', 'Não foi possível verificar suas informações.');
    } finally {
      setLoading(false);
    }
  };

  // ETAPA 3: Salvar Nova Senha
  const handleResetPassword = async () => {
    const senhaLimpa = newPassword.trim();
    const confirmLimpo = confirmPassword.trim();

    if (senhaLimpa.length < 6) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return Alert.alert('Atenção', 'A nova senha deve ter pelo menos 6 caracteres.');
    }
    if (senhaLimpa !== confirmLimpo) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return Alert.alert('Atenção', 'As senhas não coincidem.');
    }

    try {
      setLoading(true);
      await resetUserPassword(email.trim().toLowerCase(), senhaLimpa);
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Sucesso', 'Sua senha foi redefinida! Faça login com a nova senha.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error('Erro ao redefinir senha:', error);
      Alert.alert('Erro', 'Não foi possível redefinir a senha.');
    } finally {
      setLoading(false);
    }
  };

  // Função para voltar de etapa
  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    
    if (step === 3) {
      setStep(2);
      setNewPassword('');
      setConfirmPassword('');
    } else if (step === 2) {
      setStep(1);
      setSecurityName('');
    } else {
      navigation.goBack();
    }
  };

  // Textos dinâmicos baseados na etapa atual
  const getHeaderText = () => {
    switch(step) {
      case 1: return { title: 'Recuperar Senha', icon: 'mail-unread', subtitle: 'Digite seu e-mail cadastrado para começar.' };
      case 2: return { title: 'Verificação', icon: 'shield-checkmark', subtitle: 'Para sua segurança, confirme o nome da conta.' };
      case 3: return { title: 'Criar Nova Senha', icon: 'key', subtitle: `Redefinindo a senha para:\n${email}` };
      default: return { title: '', icon: 'mail', subtitle: '' };
    }
  };

  const header = getHeaderText();

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* HEADER AZUL */}
          <View style={styles.blueHeader}>
            <View style={styles.circle1} />
            <View style={styles.circle2} />
            
            <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={24} color={COLORS.white} />
            </TouchableOpacity>

            <View style={styles.iconBg}>
              <Ionicons name={header.icon as any} size={36} color={COLORS.primary} />
            </View>

            <Text style={styles.title}>{header.title}</Text>
            <Text style={styles.subtitle}>{header.subtitle}</Text>
          </View>

          {/* CARD FLUTUANTE */}
          <View style={styles.formContainer}>
            
            {/* INDICADOR DE PASSOS */}
            <View style={styles.stepsContainer}>
              {[1, 2, 3].map((s) => (
                <View 
                  key={s} 
                  style={[
                    styles.stepIndicator, 
                    step >= s ? styles.stepIndicatorActive : styles.stepIndicatorInactive
                  ]} 
                />
              ))}
            </View>

            {/* ETAPA 1: E-mail */}
            {step === 1 && (
              <View>
                <Input 
                  label="E-mail" 
                  value={email} 
                  onChangeText={setEmail} 
                  keyboardType="email-address" 
                  autoCapitalize="none" 
                  autoCorrect={false}
                  placeholder="exemplo@email.com"
                  editable={!loading}
                />
                
                <TouchableOpacity 
                  style={[styles.btnPrimary, loading && { opacity: 0.7 }]} 
                  onPress={handleVerifyEmail} 
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? <ActivityIndicator color={COLORS.white} /> : (
                    <>
                      <Text style={styles.btnText}>Continuar</Text>
                      <Ionicons name="arrow-forward" size={20} color={COLORS.white} style={{ marginLeft: 8 }} />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* ETAPA 2: Nome (Pergunta de Segurança) */}
            {step === 2 && (
              <View>
                <Input 
                  label="Nome Completo Cadastrado" 
                  value={securityName} 
                  onChangeText={setSecurityName} 
                  autoCapitalize="words"
                  placeholder="Seu nome como está no app"
                  editable={!loading}
                />
                <Text style={styles.hintText}>
                  Dica: Digite o nome que você usou quando criou a conta.
                </Text>
                
                <TouchableOpacity 
                  style={[styles.btnPrimary, loading && { opacity: 0.7 }]} 
                  onPress={handleVerifyName} 
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? <ActivityIndicator color={COLORS.white} /> : (
                    <>
                      <Text style={styles.btnText}>Verificar Identidade</Text>
                      <Ionicons name="shield-checkmark" size={20} color={COLORS.white} style={{ marginLeft: 8 }} />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* ETAPA 3: Nova Senha */}
            {step === 3 && (
              <View>
                <Input 
                  label="Nova Senha" 
                  value={newPassword} 
                  onChangeText={setNewPassword} 
                  secureTextEntry 
                  placeholder="Mínimo 6 caracteres"
                  editable={!loading}
                />
                <Input 
                  label="Confirmar Nova Senha" 
                  value={confirmPassword} 
                  onChangeText={setConfirmPassword} 
                  secureTextEntry 
                  placeholder="Digite a senha novamente"
                  editable={!loading}
                />
                
                <TouchableOpacity 
                  style={[styles.btnPrimary, loading && { opacity: 0.7 }]} 
                  onPress={handleResetPassword} 
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? <ActivityIndicator color={COLORS.white} /> : (
                    <>
                      <Text style={styles.btnText}>Salvar Nova Senha</Text>
                      <Ionicons name="checkmark" size={20} color={COLORS.white} style={{ marginLeft: 8 }} />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.primary },
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { flexGrow: 1, backgroundColor: COLORS.background },
  
  // HEADER AZUL
  blueHeader: {
    backgroundColor: COLORS.primary,
    paddingTop: 20,
    paddingBottom: 50,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute',
    top: -50,
    right: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  circle2: {
    position: 'absolute',
    bottom: -20,
    left: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  backBtn: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    zIndex: 10
  },
  iconBg: { 
    width: 70, height: 70, borderRadius: 20, 
    backgroundColor: COLORS.white, 
    alignSelf: 'center', justifyContent: 'center', alignItems: 'center', 
    marginBottom: 16, marginTop: 10,
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6
  },
  title: { fontSize: 26, fontWeight: 'bold', color: COLORS.white, textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#E0E7FF', textAlign: 'center', lineHeight: 22, paddingHorizontal: 20 },

  // CARD FLUTUANTE
  formContainer: { 
    backgroundColor: COLORS.white, 
    marginHorizontal: 24,
    marginTop: -30, 
    padding: 24, 
    borderRadius: 24, 
    elevation: 8, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 8 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 12,
    marginBottom: 40,
  },

  // INDICADOR DE PASSOS
  stepsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  stepIndicator: {
    height: 6,
    borderRadius: 3,
    width: 40,
  },
  stepIndicatorActive: {
    backgroundColor: COLORS.primary,
  },
  stepIndicatorInactive: {
    backgroundColor: '#E5E7EB',
  },

  hintText: { fontSize: 12, color: COLORS.textLight, fontStyle: 'italic', marginTop: -8, marginBottom: 16, paddingHorizontal: 4 },

  // BOTÃO
  btnPrimary: { 
    flexDirection: 'row',
    backgroundColor: COLORS.primary, 
    padding: 18, 
    borderRadius: 16, 
    alignItems: 'center', 
    justifyContent: 'center',
    marginTop: 10,
    elevation: 4, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6
  },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
});