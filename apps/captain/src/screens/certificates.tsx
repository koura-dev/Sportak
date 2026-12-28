import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ArrowRight, BadgeCheck, FileText, Plus, Trash2 } from 'lucide-react-native';
import { Btn, Card, Field, Pill, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, certificates as certificatesApi } from '../data/store';
import type { CaptainCertificate } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

const statusPill = (status: CaptainCertificate['status']) => {
  if (status === 'approved') return { label: t('مقبولة'), tone: 'success' as const };
  if (status === 'rejected') return { label: t('مرفوضة'), tone: 'danger' as const };
  return { label: t('في انتظار المراجعة'), tone: 'warn' as const };
};

export const CertificatesScreen: React.FC<any> = ({ navigation }) => {
  const me = useApiResource<{ user: { name: string; verified: boolean; emailVerified: boolean } } | null>(() => captains.me() as any, null);
  const list = useApiResource<{ certificates: CaptainCertificate[] }>(() => certificatesApi.mine() as Promise<{ certificates: CaptainCertificate[] }>, {
    certificates: [],
  });
  const upload = useApiAction(certificatesApi.upload);
  const remove = useApiAction(certificatesApi.remove);

  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<{ uri: string; base64: string; mimeType: string; fileName: string } | null>(null);

  const rows = list.data.certificates || [];
  const approved = rows.filter((c) => c.status === 'approved').length;

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('محتاجين إذن الصور'), t('عشان ترفع شهادة، لازم تسمح للتطبيق يفتح صورك'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      base64: true,
      allowsMultipleSelection: false,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert(t('مش قادرين نقرا الصورة'), t('جرّب صورة تانية'));
      return;
    }
    const mimeType = asset.mimeType || 'image/jpeg';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      Alert.alert(t('نوع الملف مش مدعوم'), t('ارفع صورة JPG أو PNG'));
      return;
    }
    // The API caps uploads at 3 MB, and base64 adds about a third.
    if (asset.base64.length * 0.75 > 3 * 1024 * 1024) {
      Alert.alert(t('الصورة كبيرة'), t('اختار صورة أصغر من 3 ميجا'));
      return;
    }
    setFile({ uri: asset.uri, base64: asset.base64, mimeType, fileName: asset.fileName || 'certificate.jpg' });
  };

  const submit = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      Alert.alert(t('اسم الشهادة ناقص'), t('اكتب اسم الشهادة'));
      return;
    }
    if (!file) {
      Alert.alert(t('مفيش صورة'), t('اختار صورة الشهادة الأول'));
      return;
    }
    const res = await upload.run({ title: cleanTitle, mimeType: file.mimeType, fileName: file.fileName, dataBase64: file.base64 });
    if (res) {
      setTitle('');
      setFile(null);
      setFormOpen(false);
      list.refresh();
      Alert.alert(t('تم الإرسال'), t('شهادتك في انتظار مراجعة فريق سبورتك'));
    } else {
      Alert.alert(t('مش عارفين نرفع الشهادة'), upload.error || t('حاول تاني'));
    }
  };

  const confirmDelete = (certificate: CaptainCertificate) => {
    Alert.alert(t('تحذف الشهادة؟'), t('هتتشال من حسابك ومن بروفايلك'), [
      { text: t('رجوع'), style: 'cancel' },
      {
        text: t('احذف'),
        style: 'destructive',
        onPress: async () => {
          const ok = await remove.run(certificate.id);
          if (ok) list.refresh();
          else Alert.alert(t('مش عارفين نحذف'), remove.error || t('حاول تاني'));
        },
      },
    ]);
  };

  const user = me.data?.user;

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('الشهادات')}</Text>
        <Pressable style={s.back} onPress={() => setFormOpen((v) => !v)}>
          <Plus size={18} color={colors.accent} />
        </Pressable>
      </View>

      <Card tone="accent">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <BadgeCheck size={20} color={user?.verified ? colors.success : colors.textFaint} />
          <View style={{ flex: 1 }}>
            <Text style={s.okTitle}>{user?.verified ? t('حسابك موثّق') : t('حسابك لسه مش موثّق')}</Text>
            <Text style={s.okSub}>
              {user?.verified
                ? t('العلامة ظاهرة للمتدربين على بروفايلك')
                : approved > 0
                ? t('عندك شهادة مقبولة — التوثيق بيتفعل من فريق سبورتك بعد المراجعة')
                : t('ارفع شهادة معتمدة، وفريق سبورتك بيراجعها ويفعّل التوثيق')}
            </Text>
          </View>
        </View>
      </Card>

      {formOpen ? (
        <Card>
          <Text style={s.formTitle}>{t('شهادة جديدة')}</Text>
          <View style={{ gap: 10, marginTop: 10 }}>
            <Field label={t('اسم الشهادة')} placeholder={t('مثال: ISSA Personal Trainer')} value={title} onChangeText={setTitle} />
            <Pressable style={s.picker} onPress={pick}>
              {file ? (
                <Image source={{ uri: file.uri }} style={s.preview} />
              ) : (
                <>
                  <FileText size={20} color={colors.accent} />
                  <Text style={s.pickerText}>{t((t('اختار صورة الشهادة (JPG أو PNG، أقل من 3 ميجا)')))}</Text>
                </>
              )}
            </Pressable>
            {file ? (
              <Pressable onPress={() => setFile(null)}>
                <Text style={s.removeFile}>{t('شيل الصورة واختار غيرها')}</Text>
              </Pressable>
            ) : null}
            <Btn label={upload.busy ? t('بنرفع…') : t('ارفع للمراجعة')} full onPress={upload.busy ? undefined : submit} />
          </View>
        </Card>
      ) : null}

      <SectionTitle title={t('شهاداتك')} />
      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب شهاداتك')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={t('مفيش شهادات')}
          hint={t((t('ارفع شهادة معتمدة (ISSA أو أي شهادة تدريب) وفريق سبورتك هيراجعها')))}
          action={{ label: t('ارفع شهادة'), onPress: () => setFormOpen(true) }}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {rows.map((c) => {
            const pill = statusPill(c.status);
            return (
              <Card key={c.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                  <View style={s.icon}><FileText size={17} color={colors.info} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.certTitle}>{c.title}</Text>
                    <Text style={s.certMeta}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString('ar-EG') : ''}</Text>
                  </View>
                  <Pill label={pill.label} tone={pill.tone} />
                  <Pressable hitSlop={8} onPress={() => confirmDelete(c)}>
                    <Trash2 size={15} color={colors.textFaint} />
                  </Pressable>
                </View>
                {c.status === 'rejected' && c.reviewNote ? (
                  <Text style={s.reason}>{t('سبب الرفض:')}{c.reviewNote}</Text>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  okTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  okSub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3, lineHeight: 19 },
  formTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  picker: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 18, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: colors.surface, minHeight: 90 },
  pickerText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'center', paddingHorizontal: 12 },
  preview: { width: '100%', height: 160, borderRadius: radius.sm },
  removeFile: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.danger, textAlign: 'center' },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  certTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  certMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  reason: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.danger, textAlign: 'right', marginTop: 10, lineHeight: 19 },
});
