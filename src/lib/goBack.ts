import { router } from 'expo-router';

/**
 * Geri dön; geri gidilecek sayfa yoksa (sayfa yenilendiyse ya da link doğrudan bu ekranda açıldıysa)
 * ana sayfaya git. Böylece kapat (X) düğmesi hiçbir zaman "hiçbir şey yapmaz" durumda kalmaz.
 */
export function goBack(fallback: '/home' | '/tasks' | '/settings' = '/home') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
