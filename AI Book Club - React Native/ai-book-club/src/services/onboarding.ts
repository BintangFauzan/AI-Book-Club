import AsyncStorage from '@react-native-async-storage/async-storage';

export const ONBOARDING_KEY = '@folio_onboarding_v1';
export const READER_TOUR_KEY = '@folio_reader_tour_v1';

/* Nilai apa pun selain null dianggap sudah pernah melihat tutorial. */
export async function hasSeenOnboarding(): Promise<boolean> {
  return (await AsyncStorage.getItem(ONBOARDING_KEY)) !== null;
}

export async function markOnboardingSeen(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_KEY, 'done');
}

export async function hasSeenReaderTour(): Promise<boolean> {
  return (await AsyncStorage.getItem(READER_TOUR_KEY)) !== null;
}

export async function markReaderTourSeen(): Promise<void> {
  await AsyncStorage.setItem(READER_TOUR_KEY, 'done');
}
