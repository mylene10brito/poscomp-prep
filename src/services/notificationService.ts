import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// 1. Configura o handler com as novas propriedades (shouldShowBanner e shouldShowList)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// 2. Pedir permissão
export async function registerForPushNotificationsAsync() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Lembretes de Estudo',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1E3A8A',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('❌ Permissão para notificações negada!');
    return false;
  }

  return true;
}

// 3. Agendar notificação diária com a tipagem correta
export async function scheduleDailyStudyReminder(hour = 19, minute = 0) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const hasPermission = await registerForPushNotificationsAsync();
    if (!hasPermission) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Hora de manter a ofensiva! 🔥',
        body: 'Você tem revisões pendentes e sua meta diária está esperando. Bora estudar?',
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY, // ✅ Tipo explícito para TS
        hour,
        minute,
      },
    });

    return true;
  } catch (error) {
    console.error('❌ Erro ao agendar notificação:', error);
    return false;
  }
}

// 4. Cancelar notificações
export async function cancelAllNotifications() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('❌ Erro ao cancelar notificações:', error);
  }
}