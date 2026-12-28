import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Bell, CalendarCheck, MessageCircle, Star } from 'lucide-react-native';
import { Card, Screen } from '../components/ui';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

const items = [
  { id: 'n1', title: 'تمرين النهاردة جاهز', body: 'يوم الصدر والكتف · 5 تمارين · 45 دقيقة', time: 'قبل 20 دقيقة', tone: 'primary', unread: true, icon: <CalendarCheck size={16} color={colors.primary} /> },
  { id: 'n2', title: 'رسالة من أحمد سامي', body: 'قلل الوزن 10% في الضغط العالي وابعتلي فيديو', time: 'قبل ساعتين', tone: 'mint', unread: true, icon: <MessageCircle size={16} color={colors.mint} /> },
  { id: 'n3', title: 'الكابتن عدّل خطة الأكل', body: 'زود البروتين 20 جرام في وجبة العشا', time: 'امبارح', tone: 'amber', unread: false, icon: <Star size={16} color={colors.amber} /> },
  { id: 'n4', title: 'افتكر تسجل قياسك', body: 'آخر قياس كان من أسبوع', time: 'امبارح', tone: 'neutral', unread: false, icon: <Bell size={16} color={colors.muted} /> },
];

export const NotificationsScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
      <Text style={s.title}>الإشعارات</Text>
      <Text style={s.mark}>تحديد كمقروء</Text>
    </View>

    <View style={{ gap: 10, marginTop: 16 }}>
      {items.map((n) => (
        <Card key={n.id} style={n.unread ? { borderWidth: 1, borderColor: colors.primarySoft } : undefined}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={[s.icon, { backgroundColor: n.tone === 'primary' ? colors.primarySoft : n.tone === 'mint' ? colors.mintSoft : n.tone === 'amber' ? colors.amberSoft : colors.lineSoft }]}>{n.icon}</View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={s.nTitle}>{n.title}</Text>
                {n.unread ? <View style={s.dot} /> : null}
              </View>
              <Text style={s.nBody}>{n.body}</Text>
              <Text style={s.nTime}>{n.time}</Text>
            </View>
          </View>
        </Card>
      ))}
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  mark: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.primary },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right', flex: 1 },
  nBody: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 4, lineHeight: 17 },
  nTime: { fontFamily: fonts.body, fontSize: 9.5, color: colors.faint, textAlign: 'right', marginTop: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
});
