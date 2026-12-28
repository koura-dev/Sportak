import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, BadgeCheck, FileText } from 'lucide-react-native';
import { Card, Pill, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

type Profile = { captain: { id: string; name: string; verified: boolean }; certificates: { id: string; title: string; fileUrl: string }[] };

export const CertificatesScreen: React.FC<any> = ({ navigation }) => {
  const me = useApiResource<{ user: { id: string; name: string } } | null>(() => captains.me() as any, null);
  const captainId = me.data?.user?.id;
  const profile = useApiResource<Profile | null>(
    () => (captainId ? (captains.profile(captainId) as unknown as Promise<Profile>) : Promise.resolve(null)),
    null,
    [captainId]
  );

  const data = profile.data;
  const certs = data?.certificates || [];

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>الشهادات</Text>
        <View style={{ width: 40 }} />
      </View>

      <Card tone="accent" style={{}}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <BadgeCheck size={20} color={data?.captain.verified ? colors.success : colors.textFaint} />
          <View style={{ flex: 1 }}>
            <Text style={s.okTitle}>{data?.captain.verified ? 'حسابك موثّق' : 'حسابك لسه مش موثّق'}</Text>
            <Text style={s.okSub}>
              {data?.captain.verified
                ? 'العلامة ظاهرة للمتدربين على بروفايلك'
                : 'التوثيق بيتعمل من فريق سبورتك بعد مراجعة بياناتك'}
            </Text>
          </View>
        </View>
      </Card>

      <SectionTitle title="شهاداتك" />
      {profile.loading && !data ? (
        <SectionLoading label="بنجيب شهاداتك" />
      ) : profile.error && !data ? (
        <ErrorState message={profile.error} onRetry={profile.refresh} />
      ) : certs.length === 0 ? (
        <EmptyState title="مفيش شهادات مسجلة" hint="رفع الشهادات لسه مش متاح من التطبيق. كلّم فريق سبورتك وهم هيرفعوها لك." />
      ) : (
        <View style={{ gap: 10 }}>
          {certs.map((c) => (
            <Card key={c.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                <View style={s.icon}><FileText size={17} color={colors.info} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.certTitle}>{c.title}</Text>
                  <Text style={s.certMeta}>مرفوعة على حسابك</Text>
                </View>
                <Pill label="مضافة" tone="success" />
              </View>
            </Card>
          ))}
        </View>
      )}

      <View style={{ marginTop: 16 }}>
        <Pressable onPress={() => notAvailable('رفع شهادة')} style={s.upload}>
          <Text style={s.uploadText}>ارفع شهادة — قريب</Text>
        </Pressable>
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  okTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  okSub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3, lineHeight: 19 },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  certTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  certMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  upload: { alignItems: 'center', paddingVertical: 14, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line },
  uploadText: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim },
});
