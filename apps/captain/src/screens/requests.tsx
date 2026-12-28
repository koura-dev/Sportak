import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CheckCircle2, Receipt, XCircle } from 'lucide-react-native';
import { Avatar, Btn, Card, Chip, Pill, Screen } from '../components/ui';
import { requests as demoRequests } from '../data/mock';
import { subscriptions, type Subscription } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';

const METHOD_LABEL: Record<string, string> = {
  vodafone_cash: 'فودافون كاش',
  orange_cash: 'أورنج كاش',
  etisalat_cash: 'اتصالات كاش',
  instapay: 'إنستاباي',
};

const TABS = [
  { key: 'pending', label: 'جديدة' },
  { key: 'active', label: 'مقبولة' },
  { key: 'rejected', label: 'مرفوضة' },
];

const demo: Subscription[] = (demoRequests as any[]).map((r, i) => ({
  id: r.id ?? `demo-${i}`,
  traineeId: r.traineeId ?? `t${i}`,
  captainId: '',
  planId: '',
  status: 'pending',
  price: r.price ?? 0,
  period: 'monthly',
  startDate: null,
  endDate: null,
  paymentMethod: 'vodafone_cash',
  receiptUrl: null,
  note: r.note ?? '',
  createdAt: new Date().toISOString(),
  traineeName: r.name ?? r.traineeName ?? 'متدرب',
  planName: r.plan ?? '',
}));

export const RequestsScreen: React.FC<any> = ({ navigation }) => {
  const [tab, setTab] = useState('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const { data, live, loading, error, refresh } = useApiResource(() => subscriptions.list(tab), { subscriptions: [] }, [tab]);

  const list = data.subscriptions ?? [];

  const act = async (id: string, action: 'approve' | 'reject') => {
    if (busyId) return;
    setBusyId(id);
    try {
      if (action === 'approve') await subscriptions.approve(id);
      else await subscriptions.reject(id);
      await refresh();
    } catch {
      /* the list keeps the previous state; the captain can retry */
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>طلبات الاشتراك</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={s.chips}>
        {TABS.map((t) => (
          <Chip key={t.key} label={t.label} active={tab === t.key} onPress={() => setTab(t.key)} />
        ))}
      </View>

      {!live && !loading ? <Text style={s.demoNote}>مش قادرين نجيب الطلبات من السيرفر دلوقتي</Text> : null}

      <View style={{ gap: 12, marginTop: 16 }}>
        {list.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
            <Text style={s.empty}>مفيش طلبات في القسم ده</Text>
          </Card>
        ) : null}

        {list.map((item) => (
          <Card key={item.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={item.traineeName ?? 'متدرب'} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{item.traineeName ?? 'متدرب'}</Text>
                <Text style={s.meta}>{item.planName ?? 'باقة'} · {item.price} ج.م</Text>
              </View>
              <Pill label={METHOD_LABEL[item.paymentMethod] ?? item.paymentMethod} tone="primary" />
            </View>

            {item.note ? (
              <View style={s.proofRow}>
                <Receipt size={15} color={colors.textDim} />
                <Text style={s.proofText} numberOfLines={2}>{item.note}</Text>
              </View>
            ) : null}

            {item.receiptUrl ? (
              <Image source={{ uri: item.receiptUrl }} style={s.receipt} resizeMode="cover" />
            ) : null}

            {tab === 'pending' ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Btn
                  label={busyId === item.id ? '…' : 'تأكيد الدفع'}
                  icon={<CheckCircle2 size={16} color="#fff" />}
                  onPress={() => act(item.id, 'approve')}
                  full
                />
                <Btn
                  label="رفض"
                  variant="ghost"
                  icon={<XCircle size={16} color={colors.textDim} />}
                  onPress={() => act(item.id, 'reject')}
                  full
                />
              </View>
            ) : (
              <Text style={s.status}>{item.status === 'active' ? 'مقبول ومفعّل' : 'مرفوض'}</Text>
            )}
          </Card>
        ))}
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.text, textAlign: 'right' },
  chips: { flexDirection: 'row', gap: 8, marginTop: 14 },
  demoNote: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right', marginTop: 10 },
  empty: { fontFamily: fonts.body, fontSize: size.small, color: colors.textFaint },
  name: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  meta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  proofRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surfaceDown, borderRadius: radius.md, padding: 10 },
  proofText: { flex: 1, fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  receipt: { width: '100%', height: 150, borderRadius: radius.md, backgroundColor: colors.surfaceDown },
  status: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
});
