import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isArtifact } from './claudeHost';

/**
 * Netlify'da yayınlanan web sürümünde sağ altta "Powered by Netlify" rozeti çıkıyor.
 * Alttaki düğmeler rozetin altında kalmasın diye web'de ekstra boşluk bırakıyoruz.
 */
const HOSTED_WEB_GAP = Platform.OS === 'web' && !isArtifact() ? 58 : 0;

/** Alt boşluk: telefonun güvenli alanı + (web'de) rozet payı */
export function useBottomInset() {
  return useSafeAreaInsets().bottom + HOSTED_WEB_GAP;
}
