import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react-native';
import { Avatar, Btn, Card, Pill, Screen } from '../components/ui';
import { isApiConfigured, request } from '../data/api';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

const METHOD_LABEL: Record<string, string> = {
  vodafone_cash: t('فودافون كاش'),
  orange_cash: t('أورنج كاش'),
  etisalat_cash: t('اتصالات كاش'),
  instapay: t('إنستاباي'),
};

type CaptainMethod = { method: string; accountNumber: string };

export const CheckoutScreen: React.FC<any> = ({ navigation, route }) => {
  const planId: string | undefined = route?.params?.planId;
  const captainId: string | undefined = route?.params?.captainId;
  const planTitle: string = route?.params?.planTitle ?? '';
  const planPrice: number = route?.params?.planPrice ?? 0;
  const planDuration: string = route?.params?.planDuration ?? '';

  const [methods, setMethods] = useState<CaptainMethod[]>([]);
  const [method, setMethod] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [coach, setCoach] = useState<{ name: string; title: string }>({ name: '', title: '' });
  const [live, setLive] = useState({ planId, captainId, planPrice, planTitle, planDuration });

  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const realCaptain = captainId && UUID.test(captainId) ? captainId : undefined;
        if (!realCaptain) throw new Error('no captain');

        const profile = await request<{
          captain?: { name?: string; headline?: string; title?: string };
          plans: { id: string; name: string; price: number; period: string }[];
        }>(`/api/captains/${realCaptain}`);
        if (alive && profile.captain) {
          setCoach({ name: profile.captain.name ?? '', title: profile.captain.headline ?? profile.captain.title ?? '' });
        }

        let resolved = { planId, captainId: realCaptain, planPrice, planTitle, planDuration };
        if (!(planId && UUID.test(planId))) {
          const first = profile.plans?.[0];
          if (!first) throw new Error('no plan');
          resolved = {
            planId: first.id,
            captainId: realCaptain,
            planPrice: Number(first.price),
            planTitle: first.name,
            planDuration: first.period === 'monthly' ? t('شهر') : first.period,
          };
        }
        if (alive) setLive(resolved);

        const result = await request<{ methods: CaptainMethod[] }>(
          `/api/captains/${realCaptain}/payment-methods?planId=${resolved.planId}`
        );
        if (!alive) return;
        const list = result.methods ?? [];
        setMethods(list);
        if (list[0]) setMethod(list[0].method);
      } catch {
        if (alive) setMethods([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [captainId, planId]);

  const chosen = methods.find((m) => m.method === method);

  return (
    <Screen bottomPad={120}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Text style={s.title}>{t('تأكيد الاشتراك')}</Text>
        <View style={{ width: 42 }} />
      </View>

      <Card style={{}}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={coach.name} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={s.coach}>{coach.name}</Text>
            <Text style={s.coachMeta}>{coach.title}</Text>
          </View>
          <Pill label={t('موثّق')} tone="mint" />
        </View>
        <View style={s.divider} />
        <View style={{ gap: 10 }}>
          <View style={s.line}><Text style={s.lineLabel}>{t('الباقة')}</Text><Text style={s.lineValue}>{live.planTitle}</Text></View>
          <View style={s.line}><Text style={s.lineLabel}>{t('المدة')}</Text><Text style={s.lineValue}>{live.planDuration}</Text></View>
          <View style={s.line}><Text style={s.lineLabel}>{t('سعر الباقة')}</Text><Text style={s.lineValue}>{live.planPrice} {t('ج.م')}</Text></View>
          <View style={s.line}><Text style={s.lineLabel}>{t('رسوم المنصة')}</Text><Text style={s.lineValue}>{t('0 ج.م')}</Text></View>
        </View>
        <View style={s.divider} />
        <View style={s.line}>
          <Text style={s.totalLabel}>{t('الإجمالي')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
            <Text style={s.total}>{live.planPrice}</Text><Text style={s.totalCur}>{t('ج.م')}</Text>
          </View>
        </View>
      </Card>

      <View style={s.freeNote}>
        <ShieldCheck size={16} color={colors.mint} />
        <Text style={s.freeText}>{t('استخدام سبورتاك مجاني دلوقتي. المبلغ ده بيتبعت للكابتن مباشرة على رقمه، ومفيش أي رسوم للمنصة.')}</Text>
      </View>

      <Text style={s.section}>{t('طريقة الدفع')}</Text>

      {loading ? <ActivityIndicator color={colors.primary} /> : null}

      {!loading && methods.length === 0 ? (
        <Card>
          <Text style={s.empty}>{t('الكابتن لسه مضافش طرق دفع. كلمه على الشات وهو هيضيفها من حسابه.')}</Text>
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        {methods.map((m) => (
          <Pressable key={m.method} onPress={() => setMethod(m.method)} style={[s.method, method === m.method && s.methodActive]}>
            <View style={[s.radio, method === m.method && s.radioActive]}>{method === m.method ? <Check size={12} color="#fff" /> : null}</View>
            <View style={{ flex: 1 }}>
              <Text style={s.methodLabel}>{METHOD_LABEL[m.method] ?? m.method}</Text>
              <Text style={s.methodHint}>{m.accountNumber}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      {chosen ? (
        <View style={{ marginTop: 20 }}>
          <Btn
            label={`${t("كمّل الدفع ·")} ${live.planPrice} ${t("ج.م")}`}
            onPress={() =>
              navigation?.navigate?.('Payment', {
                planId: live.planId,
                planPrice: live.planPrice,
                planTitle: live.planTitle,
                method,
                accountNumber: chosen.accountNumber,
              })
            }
          />
        </View>
      ) : null}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  coach: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink, textAlign: 'right' },
  coachMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.lineSoft, marginVertical: 14 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lineLabel: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted },
  lineValue: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink },
  totalLabel: { fontFamily: fonts.kufi, fontSize: size.body, color: colors.ink },
  total: { fontFamily: fonts.display, fontSize: 20, color: colors.primary },
  totalCur: { fontFamily: fonts.medium, fontSize: 11, color: colors.primary },
  freeNote: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, backgroundColor: colors.mintSoft, borderRadius: radius.md, padding: 13 },
  freeText: { flex: 1, fontFamily: fonts.body, fontSize: size.tiny, color: '#0B7A5C', textAlign: 'right', lineHeight: 18 },
  section: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink, textAlign: 'right', marginTop: 22, marginBottom: 12 },
  empty: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'right', lineHeight: 20 },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.md, padding: 15, borderWidth: 1.5, borderColor: 'transparent', ...softShadow },
  methodActive: { borderColor: colors.primary },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  methodLabel: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  methodHint: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
