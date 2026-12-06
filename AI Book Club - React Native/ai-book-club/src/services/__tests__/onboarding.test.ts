import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  ONBOARDING_KEY,
  READER_TOUR_KEY,
  hasSeenOnboarding,
  hasSeenReaderTour,
  markOnboardingSeen,
  markReaderTourSeen,
} from '../onboarding';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

const getItem = jest.mocked(AsyncStorage.getItem);
const setItem = jest.mocked(AsyncStorage.setItem);

describe('onboarding', function onboardingSuite() {
  beforeEach(function resetMocks() {
    jest.clearAllMocks();
  });

  it('menganggap tutorial belum dilihat saat storage kosong', async function emptyStorage() {
    getItem.mockResolvedValue(null);

    await expect(hasSeenOnboarding()).resolves.toBe(false);
  });

  it('menganggap tutorial sudah dilihat setelah ditandai', async function markedStorage() {
    getItem.mockResolvedValue('done');

    await expect(hasSeenOnboarding()).resolves.toBe(true);
  });

  it('menulis penanda ke key onboarding', async function markWritesKey() {
    await markOnboardingSeen();

    expect(setItem).toHaveBeenCalledWith(ONBOARDING_KEY, 'done');
  });

  it('membedakan flag tur reader dari tur impor', async function readerTourFlag() {
    getItem.mockResolvedValue('done');

    await expect(hasSeenReaderTour()).resolves.toBe(true);

    await markReaderTourSeen();

    expect(setItem).toHaveBeenCalledWith(READER_TOUR_KEY, 'done');
  });
});
