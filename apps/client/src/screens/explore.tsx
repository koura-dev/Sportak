import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Search, SlidersHorizontal } from 'lucide-react-native';
import { Avatar, Card, Chip, Field, Screen, Stars } from '../components/ui';
import { coaches, sports } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const ExploreScreen: React.FC<any> = ({ navigation }) => {
  const [sport, setSport] = useState('كمال أجسام');
  return (
    <Screen>
      <View style={s.head}>
        <View>
          <Text style={s.title}>استكشف الكباتن</Text>
          <Text style={s.sub}>{coaches.length} كابتن متاحين في {sport}</Text>
        </View>
        <Pressable style={s.iconBtn} onPress={() => notAvailable()}><SlidersHorizontal size={18} color={colors.ink2} /></Pressable>
      </View>

      <Field placeholder="ابحث باسم الكابتن" icon={<Search size={18} color={colors.faint} />} style={{}} />

      <View style={s.chips}>
        {sports.map((sp) => (
          <Chip key={sp} label={sp} active={sport === sp} onPress={() => setSport(sp)} />
        ))}
      </View>

      <View style={s.filters}>
        {['الأعلى تقييم', 'الأرخص', 'الأقرب', 'موثّق'].map((f, i) => (
          <View key={f} style={[s.filter, i === 0 && s.filterActive]}>
            <Text style={[s.filterText, i === 0 && { color: colors.primary }]}>{f}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: 12, marginTop: 16 }}>
        {coaches.map((c) => (
          <Card key={c.id} onPress={() => navigation?.navigate?.('CaptainProfile', { coachId: c.id })}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Avatar name={c.name} size={58} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Text style={s.name}>{c.name}</Text>
                  {c.verified ? <View style={s.verified}><Text style={s.tick}>✓</Text></View> : null}
                </View>
                <Text style={s.title2}>{c.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 }}>
                  <Stars value={c.rating} count={c.reviews} />
                  <Text style={s.dot}>·</Text>
                  <Text style={s.meta}>{c.trainees} متدرب</Text>
                  <Text style={s.dot}>·</Text>
                  <Text style={s.meta}>{c.distance}</Text>
                </View>
              </View>
            </View>
            <View style={s.foot}>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                {c.tags.slice(0, 3).map((tg) => (
                  <View key={tg} style={s.tag}><Text style={s.tagText}>{tg}</Text></View>
                ))}
              </View>
              <View style={{ alignItems: 'flex-start' }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}><Text style={s.price}>{c.price}</Text><Text style={s.priceCur}>ج.م</Text></View>
                <Text style={s.per}>للشهر</Text>
              </View>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', marginTop: 3 },
  iconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  chips: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  filters: { flexDirection: 'row', gap: 8, marginTop: 12 },
  filter: { paddingHorizontal: 12, height: 32, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  filterActive: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  filterText: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.muted },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink },
  title2: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  verified: { width: 15, height: 15, borderRadius: 8, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  tick: { fontFamily: fonts.bold, fontSize: 9, color: '#fff' },
  dot: { color: colors.faint, fontSize: 12 },
  meta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted },
  foot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lineSoft, gap: 8 },
  tag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.bgTint },
  tagText: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.ink2 },
  price: { fontFamily: fonts.display, fontSize: 17, color: colors.primary },
  priceCur: { fontFamily: fonts.body, fontSize: 10, color: colors.primary },
  per: { fontFamily: fonts.body, fontSize: 9, color: colors.faint, textAlign: 'left' },
});
