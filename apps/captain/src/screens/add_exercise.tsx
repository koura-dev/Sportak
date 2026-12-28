import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Minus, Plus } from 'lucide-react-native';
import { Btn, Chip, Field, Pill, Screen, Toggle } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';

const muscles = ['صدر', 'ظهر', 'كتف', 'رجل', 'ذراع', 'بطن', 'كارديو'];

export const AddExerciseScreen: React.FC<any> = ({ navigation }) => {
  const [muscle, setMuscle] = useState('صدر');
  const [sets, setSets] = useState(4);
  const [reps, setReps] = useState(10);
  const [rest, setRest] = useState(90);
  const [save, setSave] = useState(true);

  const Stepper = ({ value, set, label, suffix }: any) => (
    <View style={s.stepperCard}>
      <Text style={s.label}>{label}</Text>
      <View style={s.stepperRow}>
        <Pressable style={s.stepBtn} onPress={() => set(Math.max(1, value - 1))}>
          <Minus size={14} color={colors.text} />
        </Pressable>
        <Text style={s.stepValue}>{value}<Text style={s.suffix}> {suffix}</Text></Text>
        <Pressable style={s.stepBtn} onPress={() => set(value + 1)}>
          <Plus size={14} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <Screen scroll bottomPad={120}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>تمرين جديد</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={{ marginTop: 18, gap: 16 }}>
        <Field label="اسم التمرين" defaultValue="بنش برس بالبار" placeholder="مثال: سكوات بالبار" />
        <View style={{ gap: 10 }}>
          <Text style={s.label}>العضلة المستهدفة</Text>
          <View style={s.chips}>
            {muscles.map((m) => (
              <Chip key={m} label={m} active={muscle === m} onPress={() => setMuscle(m)} />
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Stepper value={sets} set={setSets} label="المجموعات" suffix="مجموعة" />
          <Stepper value={reps} set={setReps} label="التكرارات" suffix="تكرار" />
        </View>
        <Stepper value={rest} set={setRest} label="الراحة بين المجموعات" suffix="ثانية" />

        <Field label="ملاحظات للمتدرب" multilineRows={2} placeholder="مثال: ظهر مستقيم، نزول بطيء" />

        <View style={s.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.toggleTitle}>أضف للمكتبة</Text>
            <Text style={s.toggleSub}>هيظهر في كل البرامج الجاية</Text>
          </View>
          <Toggle on={save} onChange={() => setSave(!save)} />
        </View>

        <Pill label={`${sets} × ${reps} · راحة ${rest} ث`} tone="accent" />
      </View>

      <View style={{ marginTop: 20 }}>
        <Btn label="أضف التمرين" onPress={() => navigation?.goBack?.()} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepperCard: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, gap: 10 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepBtn: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontFamily: fonts.display, fontSize: 18, color: colors.text },
  suffix: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14 },
  toggleTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  toggleSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
});
