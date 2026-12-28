import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { t } from '../i18n';

/** The Google "G" mark, drawn as the four official colour paths. */
export const GoogleMark: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 48 48">
    <Path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <Path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <Path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <Path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </Svg>
);

type Props = {
  onPress: () => void;
  label?: string;
  busy?: boolean;
  disabled?: boolean;
};

/** "المتابعة بجوجل" — white pill, thin border, real Google mark. */
export const GoogleButton: React.FC<Props> = ({ onPress, label = t('المتابعة بجوجل'), busy, disabled }) => (
  <Pressable
    onPress={onPress}
    disabled={busy || disabled}
    accessibilityRole="button"
    accessibilityLabel={label}
    style={({ pressed }) => [styles.button, (busy || disabled) && styles.disabled, pressed && styles.pressed]}
  >
    {busy ? (
      <ActivityIndicator size="small" color="#3C4043" />
    ) : (
      <View style={styles.content}>
        <GoogleMark size={20} />
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DADCE0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontSize: 15, color: '#3C4043', fontWeight: '600' },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.85 },
});
