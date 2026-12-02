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

export default function Login({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();

  const handleLogin = async () => {
    const emailLimpo = email.trim();
    const senhaLimpa = password.trim();

    if (!emailLimpo || !senhaLimpa) {
      return Alert.alert('Atenção', 'Preencha e-mail e senha.');
    }

    if (!EMAIL_REGEX.test(emailLimpo)) {
      return Alert.alert('Atenção', 'Digite um e-mail válido.');
    }

    try {
      setLoading(true);
      console.log('🔐 Login: tentando entrar com', emailLimpo);
      await signIn(emailLimpo, senhaLimpa); 
      console.log('✅ Login: autenticado com sucesso');
    } catch (error: any) {
      console.error('❌ Login: falhou —', error.message);
      Alert.alert('Erro no Login', error.message);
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
            <Text style={styles.title}>Bem-vindo de volta!</Text>
            <Text style={styles.subtitle}>Continue sua jornada rumo à aprovação</Text>
          </View>

          {/* CARD DO FORMULÁRIO FLUTUANTE */}
          <View style={styles.formContainer}>
            
            <Text style={styles.formTitle}>Acesse sua conta</Text>
            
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
              placeholder="Sua senha"
              editable={!loading}
            />

            {/* LINK DE ESQUECI A SENHA */}
            <TouchableOpacity 
              style={styles.forgotPasswordBtn}
              onPress={() => navigation.navigate('ForgotPassword')}
              disabled={loading}
              activeOpacity={0.7}
            >
              <Text style={styles.forgotPasswordText}>Esqueceu a senha?</Text>
            </TouchableOpacity>
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Entrando...</Text>
              </View>
            ) : (
              <View style={styles.buttonContainer}>
                <TouchableOpacity 
                  style={styles.btnPrimary} 
                  onPress={handleLogin}
                  activeOpacity={0.8}
                >
                  <Text style={styles.btnText}>Entrar</Text>
                  <Ionicons name="log-in-outline" size={22} color={COLORS.white} style={{ marginLeft: 8 }} />
                </TouchableOpacity>

                {/* DIVISOR */}
                <View style={styles.dividerContainer}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>ou</Text>
                  <View style={styles.dividerLine} />
                </View>

                <TouchableOpacity 
                  style={styles.btnSecondary} 
                  onPress={() => navigation.navigate('Cadastro')}
                  activeOpacity={0.6}
                >
                  <Text style={styles.btnTextSecondary}>
                    Não tem conta? <Text style={{ fontWeight: 'bold', color: COLORS.primary }}>Cadastre-se</Text>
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
    paddingTop: 40,
    paddingBottom: 60, // Espaço extra para o card sobrepor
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
    width: 100, 
    height: 100, 
    marginBottom: 16,
    // Se a sua logo tiver fundo branco, isso cria um círculo perfeito para ela
    borderRadius: 20, 
  },
  title: { fontSize: 28, fontWeight: 'bold', color: COLORS.white, marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#E0E7FF', textAlign: 'center', paddingHorizontal: 20 },

  // CARD FLUTUANTE
  formContainer: { 
    backgroundColor: COLORS.white, 
    marginHorizontal: 24,
    marginTop: -40, // Isso faz o card subir por cima do azul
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
  
  // BOTÃO ESQUECI A SENHA
  forgotPasswordBtn: { 
    alignSelf: 'flex-end', 
    marginTop: -4, 
    marginBottom: 24,
    paddingVertical: 4
  },
  forgotPasswordText: { 
    color: COLORS.secondary, 
    fontSize: 13, 
    fontWeight: '600' 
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