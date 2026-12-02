import { GestureHandlerRootView } from 'react-native-gesture-handler'; 
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import Routes from './src/routes';
import { AuthProvider } from './src/controllers/AuthContext';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        
        <StatusBar barStyle="light-content" />
        
        <AuthProvider>
          <Routes />
        </AuthProvider>
        
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}