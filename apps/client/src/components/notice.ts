import { Alert } from 'react-native';
import { t } from '../i18n';

/**
 * A control that is visible but has no behaviour yet must say so when tapped.
 * A silent tap reads as a broken app, so every not-yet-wired control calls this.
 */
export function notAvailable(what = t('الحاجة دي')) {
  Alert.alert((t('مش متاح دلوقتي')), `${what} ${t("لسه مش جاهز في النسخة الحالية.")}`);
}
