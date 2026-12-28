import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Camera } from 'lucide-react-native';
import { Avatar, Btn, Chip, Field, Screen } from '../components/ui';
import { SectionLoading } from '../components/states';
import { captains } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const specialties = ['تضخيم', 'تنشيف', 'مبتدئين', 'إصابات وتأهيل', 'ناشئين', 'سيدات'];

type Me = {
  user: { id: string; name: string; phone: string | null; email: string | null; sport: string | null; city: string | null };
  captain?: { title: string; bio: string; category: string | null; tags: string[]; experienceYears: number | null; achievements: string };
};

export const EditProfileScreen: React.FC<any> = ({ navigation }) => {
  const me = useApiResource<Me | null>(() => captains.me() as any, null);
  const saveUser = useApiAction(captains.updateMe);
  const saveProfile = useApiAction(captains.updateProfile);

  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!me.data || hydrated) return;
    setName(me.data.user.name || '');
    setTitle(me.data.captain?.title || '');
    setBio(me.data.captain?.bio || '');
    setCity(me.data.user.city || '');
    setTags(me.data.captain?.tags || []);
    setHydrated(true);
  }, [me.data, hydrated]);

  const toggle = (tag: string) => setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const save = async () => {
    if (!name.trim()) {
      Alert.alert('الاسم ناقص', 'اكتب اسمك');
      return;
    }
    const userResult = await saveUser.run({ name: name.trim(), city: city.trim() });
    const profileResult = await saveProfile.run({ title: title.trim(), bio: bio.trim(), tags, category: tags[0] });
    if (userResult && profileResult) {
      me.refresh();
      Alert.alert('تم', 'بياناتك اتحدثت', [{ text: 'تمام', onPress: () => navigation?.goBack?.() }]);
    } else {
      Alert.alert('مش عارفين نحفظ', saveUser.error || saveProfile.error || 'حاول تاني');
    }
  };

  if (me.loading && !me.data) return <Screen><SectionLoading label="بنجيب بياناتك" /></Screen>;

  return (
    <Screen scroll bottomPad={120}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>تعديل البروفايل</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={s.avatarBlock}>
        <Avatar name={name || 'كابتن'} size={84} />
        <Pressable style={s.camera} onPress={() => notAvailable('تغيير الصورة')}>
          <Camera size={15} color="#fff" />
        </Pressable>
        <Text style={s.avatarHint}>رفع الصور لسه مش متاح من التطبيق</Text>
      </View>

      <View style={{ gap: 16, marginTop: 8 }}>
        <Field label="الاسم" value={name} onChangeText={setName} />
        <Field label="المسمى" placeholder="مدرب كمال أجسام وتغذية" value={title} onChangeText={setTitle} />
        <Field label="المدينة" placeholder="القاهرة" value={city} onChangeText={setCity} />
        <Field label="نبذة" multilineRows={3} value={bio} onChangeText={setBio} />
        <View style={{ gap: 10 }}>
          <Text style={s.label}>التخصصات</Text>
          <View style={s.chips}>
            {specialties.map((sp) => (
              <Chip key={sp} label={sp} active={tags.includes(sp)} onPress={() => toggle(sp)} />
            ))}
          </View>
        </View>

        <Btn label={saveUser.busy || saveProfile.busy ? 'بنحفظ…' : 'احفظ التعديلات'} full onPress={saveUser.busy || saveProfile.busy ? undefined : save} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  avatarBlock: { alignItems: 'center', marginTop: 18, gap: 8 },
  camera: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginTop: -18, marginRight: -46 },
  avatarHint: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
