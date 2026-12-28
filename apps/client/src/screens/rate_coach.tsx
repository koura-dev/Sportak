import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Star } from 'lucide-react-native';
import { Avatar, Btn, Card, Field, Screen } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { reviews, subscriptions } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Sub = { id: string; captainId: string; captainName?: string; status: string; createdAt: string };

export const RateCoachScreen: React.FC<any> = ({ navigation, route }) => {
  const captainId: string | undefined = route?.params?.captainId;
  const list = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list() as Promise<{ subscriptions: Sub[] }>, {
    subscriptions: [],
  });
  const create = useApiAction(reviews.create);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const subs = list.data.subscriptions || [];
  const rateable = subs.filter((s) => s.status === 'active' || s.status === 'expired');
  const target = (captainId ? rateable.find((s) => s.captainId === captainId) : rateable[0]) || null;

  const send = async () => {
    if (!target) return;
    const res = await create.run({ captainId: target.captainId, rating, comment: comment.trim() || undefined });
    if (res) {
      Alert.alert(t('شكراً'), t('تقييمك وصل للكابتن'), [{ text: t('تمام'), onPress: () => navigation?.goBack?.() }]);
    } else {
      Alert.alert(t('مش عارفين نبعت التقييم'), create.error || t('حاول تاني'));
    }
  };

  return (
    <Screen scroll bottomPad={60}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('قيّم كابتنك')}</Text>
        <View style={{ width: 42 }} />
      </View>

      {list.loading && !subs.length ? (
        <SectionLoading label={t('بنجيب اشتراكاتك')} />
      ) : list.error && !subs.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !target ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState title={t('مفيش كابتن تقيّمه')} hint={t('تقدر تقيّم الكابتن بعد ما تشترك معاه')} />
        </View>
      ) : (
        <>
          <View style={{ alignItems: 'center', marginTop: 22 }}>
            <Avatar name={target.captainName || t('الكابتن')} size={72} />
            <Text style={s.name}>{target.captainName || t('الكابتن')}</Text>
            <Text style={s.sub}>{t('رأيك بيساعد متدربين غيرك')}</Text>
          </View>

          <View style={s.stars}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Pressable key={i} onPress={() => setRating(i)} hitSlop={6}>
                <Star size={34} color={i <= rating ? colors.gold : colors.line} fill={i <= rating ? colors.gold : 'transparent'} />
              </Pressable>
            ))}
          </View>
          <Text style={s.ratingLabel}>
            {rating === 5 ? t('ممتاز') : rating === 4 ? t('جيد جداً') : rating === 3 ? t('جيد') : rating === 2 ? t('ضعيف') : t('سيء')}
          </Text>

          <View style={{ marginTop: 22 }}>
            <Field label={t((t('اكتب رأيك (اختياري)')))} placeholder={t('البرنامج كان متظبط على وقتي، والمتابعة كانت يومية…')} value={comment} onChangeText={setComment} multilineRows={3} />
          </View>

          <View style={{ marginTop: 18 }}>
            <Btn label={create.busy ? t('بنبعت…') : t('ابعت التقييم')} onPress={create.busy ? undefined : send} />
          </View>
          <Pressable style={{ alignItems: 'center', marginTop: 14 }} onPress={() => navigation?.goBack?.()}>
            <Text style={s.skip}>{t('مش دلوقتي')}</Text>
          </Pressable>
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink, marginTop: 10 },
  sub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, marginTop: 3, textAlign: 'center' },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 20 },
  ratingLabel: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink2, textAlign: 'center', marginTop: 10 },
  skip: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted },
});
