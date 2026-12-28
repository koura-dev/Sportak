import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

/** Shown when a screen has nothing to list yet. Never filled with demo data. */
export const EmptyState: React.FC<{ title: string; hint?: string; action?: { label: string; onPress: () => void } }> = ({
  title,
  hint,
  action,
}) => (
  <View style={s.wrap}>
    <Text style={s.title}>{title}</Text>
    {hint ? <Text style={s.hint}>{hint}</Text> : null}
    {action ? (
      <Pressable style={s.btn} onPress={action.onPress}>
        <Text style={s.btnText}>{action.label}</Text>
      </Pressable>
    ) : null}
  </View>
);

/** Shown when the API call failed, with a way to try again. */
export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <View style={s.wrap}>
    <Text style={s.title}>{t('مش قادرين نجيب البيانات')}</Text>
    <Text style={s.hint}>{message}</Text>
    {onRetry ? (
      <Pressable style={s.btn} onPress={onRetry}>
        <Text style={s.btnText}>{t('حاول تاني')}</Text>
      </Pressable>
    ) : null}
  </View>
);

/** A small inline spinner for a section that is still loading. */
export const SectionLoading: React.FC<{ label?: string }> = ({ label }) => (
  <View style={s.loading}>
    <ActivityIndicator color={colors.primary} />
    {label ? <Text style={s.hint}>{label}</Text> : null}
  </View>
);

const s = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: space.x5,
    paddingHorizontal: space.x4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  title: { fontFamily: fonts.medium, fontSize: size.body, color: colors.ink, textAlign: 'center' },
  hint: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  btn: {
    marginTop: 4,
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  btnText: { fontFamily: fonts.medium, fontSize: size.small, color: colors.primary },
  loading: { alignItems: 'center', gap: 8, paddingVertical: space.x4 },
});
