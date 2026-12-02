import { useState } from 'react';
import { 
  View, StyleSheet, Text, TouchableOpacity, Alert, ActivityIndicator, Image, 
  KeyboardAvoidingView, Platform, ScrollView, SafeAreaView 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../controllers/AuthContext';
import { Input } from '../components/Input';
import { COLORS } from '../styles/colors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register({ navigation }: any) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();

  const handleRegister = async () => {
    const nomeLimpo = name.trim();
    const emailLimpo = email.trim();
    const senhaLimpa = password.trim();
    const confirmLimpo = confirmPassword.trim();

    // Validações
    if (!nomeLimpo || !emailLimpo || !senhaLimpa || !confirmLimpo) {
      return Alert.alert('Atenção', 'Preencha todos os campos.');
    }
    if (!EMAIL_REGEX.test(emailLimpo)) {
      return Alert.alert('Atenção', 'Digite um e-mail válido (exemplo@email.com).');
    }
    if (senhaLimpa.length < 6) {
      return Alert.alert('Atenção', 'A senha deve ter pelo menos 6 caracteres.');
    }
    if (senhaLimpa !== confirmLimpo) {
      return Alert.alert('Atenção', 'As senhas não coincidem.');
    }

    try {
      setLoading(true);
      console.log('📝 Register: iniciando cadastro para', emailLimpo);

      await signUp(emailLimpo, senhaLimpa, nomeLimpo);

      console.log('✅ Register: cadastro concluído com sucesso');
    } catch (error: any) {
      console.error('❌ Register: erro no cadastro:', error?.message || error);

      const mensagemErro = error?.message || '';
      if (mensagemErro.includes('UNIQUE constraint failed') || mensagemErro.toLowerCase().includes('unique')) {
        Alert.alert(
          'E-mail já cadastrado',
          'Este e-mail já está em uso. Tente fazer login ou use outro e-mail.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Erro no Cadastro',
          mensagemErro || 'Não foi possível criar sua conta. Tente novamente.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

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
          
          {/* HEADER AZUL ARREDONDADO */}
          <View style={styles.header}>
            <View style={styles.circle1} />
            <View style={styles.circle2} />
            
            <Image 
              source={require('../../assets/icon.png')} 
              style={styles.logo} 
              resizeMode="contain" 
            />
            <Text style={styles.title}>Crie sua conta</Text>
            <Text style={styles.subtitle}>Comece sua jornada rumo à aprovação</Text>
          </View>

          {/* CARD DO FORMULÁRIO FLUTUANTE */}
          <View style={styles.formContainer}>
            
            <Text style={styles.formTitle}>Preencha seus dados</Text>
            
            <Input 
              label="Nome Completo" 
              value={name} 
              onChangeText={setName} 
              autoCapitalize="words"
              placeholder="Ex: João da Silva"
              editable={!loading}
            />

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
            
            <Input 
              label="Senha" 
              value={password} 
              onChangeText={setPassword} 
              secureTextEntry 
              placeholder="Mínimo 6 caracteres"
              editable={!loading}
            />

            <Input 
              label="Confirmar Senha" 
              value={confirmPassword} 
              onChangeText={setConfirmPassword} 
              secureTextEntry 
              placeholder="Digite a senha novamente"
              editable={!loading}
            />
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Criando sua conta...</Text>
              </View>
            ) : (
              <View style={styles.buttonContainer}>
                <TouchableOpacity 
                  style={styles.btnPrimary} 
                  onPress={handleRegister}
                  activeOpacity={0.8}
                >
                  <Text style={styles.btnText}>Cadastrar</Text>
                  <Ionicons name="arrow-forward" size={20} color={COLORS.white} style={{ marginLeft: 8 }} />
                </TouchableOpacity>

                {/* DIVISOR */}
                <View style={styles.dividerContainer}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>ou</Text>
                  <View style={styles.dividerLine} />
                </View>

                <TouchableOpacity 
                  style={styles.btnSecondary} 
                  onPress={() => navigation.goBack()}
                  activeOpacity={0.6}
                >
                  <Text style={styles.btnTextSecondary}>
                    Já tenho conta? <Text style={{ fontWeight: 'bold', color: COLORS.primary }}>Fazer Login</Text>
                  </Text>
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
  
  // HEADER AZUL COM DETALHES
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 30,
    paddingBottom: 50, // Espaço extra para o card sobrepor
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
  logo: { 
    width: 90, 
    height: 90, 
    marginBottom: 16,
    borderRadius: 20, 
  },
  title: { fontSize: 28, fontWeight: 'bold', color: COLORS.white, marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#E0E7FF', textAlign: 'center', paddingHorizontal: 20 },

  // CARD FLUTUANTE
  formContainer: { 
    backgroundColor: COLORS.white, 
    marginHorizontal: 24,
    marginTop: -30, // Faz o card subir por cima do azul
    padding: 24, 
    borderRadius: 24, 
    elevation: 8, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 8 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 12,
    marginBottom: 40,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textDark,
    marginBottom: 20,
    textAlign: 'center',
  },

  // BOTÕES
  buttonContainer: { marginTop: 8 },
  btnPrimary: { 
    flexDirection: 'row',
    backgroundColor: COLORS.primary, 
    padding: 18, 
    borderRadius: 16, 
    alignItems: 'center', 
    justifyContent: 'center',
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6
  },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  
  // DIVISOR
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    marginHorizontal: 12,
    color: COLORS.textLight,
    fontSize: 13,
    fontWeight: '600',
  },

  btnSecondary: { padding: 12, alignItems: 'center' },
  btnTextSecondary: { color: COLORS.textLight, fontSize: 14 },

  loadingContainer: { marginTop: 20, alignItems: 'center', paddingVertical: 10 },
  loadingText: { marginTop: 10, color: COLORS.primary, fontWeight: 'bold' },
});