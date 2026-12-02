import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../controllers/AuthContext';
import { COLORS } from '../styles/colors';

import Login from '../screens/Login';
import Register from '../screens/Register';
import ForgotPassword from '../screens/ForgotPassword';
import Home from '../screens/Home';
import Notes from '../screens/Notes';
import Profile from '../screens/Profile';
import PracticeSelection from '../screens/PracticeSelection';
import PracticeList from '../screens/PracticeList';
import PracticeDetail from '../screens/PracticeDetail';
import History from '../screens/History';
import Favorites from '../screens/Favorites';
import { DatabaseViewer } from '../screens/DatabaseViewer';
// ❌ REMOVIDO: import AddQuestion from '../screens/AddQuestion';
import ReviewDashboard from '../screens/ReviewDashboard'; 
import KnowledgeMap from '../screens/KnowledgeMap'; 
import NotebooksList from '../screens/NotebooksList';
import NotebookDetail from '../screens/NotebookDetail'; 
import StudyPlanSetup from '../screens/StudyPlanSetup';
import StudyPlanDashboard from '../screens/StudyPlanDashboard';
import StatsDashboard from '../screens/StatsDashboard';

import ExamSimulationSetup from '../screens/ExamSimulationSetup';
import ExamSimulationSession from '../screens/ExamSimulationSession';

const AuthStack = createNativeStackNavigator();
const AppStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: COLORS.secondary,
        tabBarInactiveTintColor: COLORS.textLight,
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.white,
        tabBarStyle: { backgroundColor: COLORS.white, borderTopColor: COLORS.border, paddingBottom: 5, paddingTop: 5 },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: any;

          if (route.name === 'Início') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Histórico') {
            iconName = focused ? 'time' : 'time-outline';
          } else if (route.name === 'Perfil') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Início" component={Home} />
      <Tab.Screen name="Histórico" component={History} />
      <Tab.Screen name="Perfil" component={Profile} />
    </Tab.Navigator>
  );
}

export default function Routes() {
  const { user } = useAuth();

  return (
    <NavigationContainer>
      {user ? (
        <AppStack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.primary },
            headerTintColor: COLORS.white,
          }}
        >
          <AppStack.Screen name="MainTabs" component={AppTabs} options={{ headerShown: false }} />
          <AppStack.Screen name="PracticeSelection" component={PracticeSelection} options={{ title: 'Praticar Questões' }} />
          <AppStack.Screen name="PracticeList" component={PracticeList} options={{ title: 'Questões' }} />
          <AppStack.Screen name="PracticeDetail" component={PracticeDetail} options={{ title: 'Questão' }} />
          <AppStack.Screen name="Notes" component={Notes} options={{ title: 'Minhas Anotações' }} />
          <AppStack.Screen name="Favorites" component={Favorites} options={{ title: 'Questões Favoritas' }} />
          
          {/* ❌ REMOVIDO: <AppStack.Screen name="AddQuestion" component={AddQuestion} options={{ title: 'Adicionar Questão' }} /> */}
          
          <AppStack.Screen name="ReviewDashboard" component={ReviewDashboard} options={{ title: 'Revisão Inteligente' }} />
          <AppStack.Screen name="KnowledgeMap" component={KnowledgeMap} options={{ title: 'Mapa de Conhecimento' }} />
          <AppStack.Screen name="NotebooksList" component={NotebooksList} options={{ title: 'Meus Cadernos' }} />
          <AppStack.Screen name="NotebookDetail" component={NotebookDetail} options={{ title: 'Detalhes do Caderno' }} />
          <AppStack.Screen name="StudyPlanSetup" component={StudyPlanSetup} options={{ title: 'Configurar Plano' }} />
          <AppStack.Screen name="StudyPlanDashboard" component={StudyPlanDashboard} options={{ title: 'Meu Cronograma' }} />
          <AppStack.Screen name="StatsDashboard" component={StatsDashboard} options={{ title: 'Estatísticas' }} />

          {/* ROTAS DO SISTEMA DE SIMULAÇÃO */}
          <AppStack.Screen name="ExamSimulationSetup" component={ExamSimulationSetup} options={{ title: 'Simulação POSCOMP' }} />
          <AppStack.Screen name="ExamSimulationSession" component={ExamSimulationSession} options={{ headerShown: false }} />

          <AppStack.Screen name="DatabaseViewer" component={DatabaseViewer} options={{ title: 'Banco de Dados (Admin)' }} />
        </AppStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={Login} />
          <AuthStack.Screen name="Cadastro" component={Register} />
          <AuthStack.Screen name="ForgotPassword" component={ForgotPassword} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}