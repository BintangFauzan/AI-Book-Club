import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Preferensi "kurangi gerak" tingkat sistem; animasi dekoratif dimatikan kalau aktif.
export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(function watchReduceMotion() {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(function apply(flag) {
      if (active) {
        setReduceMotion(flag);
      }
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return function cleanup() {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}
