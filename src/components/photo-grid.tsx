import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { addPhoto, photoLinks, pickPhotos, removePhotos, reorderPhotos, type Photo } from '@/lib/photos';
import { MAX_PHOTOS } from '@/shared/web/src/lib/meet.js';

import { ErrorText, Hint, Tag } from './ui';

/** Up to six photos. The first is the main one. Changes are saved as they are made. */
export function PhotoGrid({ userId, photos, onChange }: { userId: string; photos: Photo[]; onChange: (next: Photo[]) => void }) {
  const t = useT();
  const [links, setLinks] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const paths = photos.map((p) => p.path).join('|');
  useEffect(() => {
    let live = true;
    photoLinks(paths ? paths.split('|') : []).then((l) => { if (live) setLinks(l); }).catch(() => {});
    return () => { live = false; };
  }, [paths]);

  async function add() {
    setError(null);
    let list = photos;
    try {
      const picked = await pickPhotos(MAX_PHOTOS - photos.length);
      if (!picked.length) return;
      setBusy(true);
      for (const file of picked) {
        const used = new Set(list.map((p) => p.position));
        const position = [0, 1, 2, 3, 4, 5].find((n) => !used.has(n)) ?? list.length;
        list = [...list, await addPhoto(userId, file, position)];
        onChange(list);
      }
    } catch { setError(t('That photo could not be added. Use a JPG, PNG or WebP picture and try again.')); } finally { setBusy(false); }
  }
  async function remove(photo: Photo) {
    setError(null);
    try {
      await removePhotos([photo]);
      const rest = photos.filter((p) => p.id !== photo.id);
      if (rest.length) await reorderPhotos(rest);
      onChange(rest.map((p, i) => ({ ...p, position: i })));
    } catch { setError(t('That photo could not be removed. Try again.')); }
  }
  async function makeMain(photo: Photo) {
    setError(null);
    const next = [photo, ...photos.filter((p) => p.id !== photo.id)];
    try { await reorderPhotos(next); onChange(next.map((p, i) => ({ ...p, position: i }))); } catch { setError(t('The order could not be saved. Try again.')); }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.grid}>
        {photos.map((p, i) => (
          <View key={p.id} style={styles.cell}>
            {links[p.path] ? <Image source={{ uri: links[p.path] }} style={styles.photo} contentFit="cover" accessibilityLabel={t('Your photo {0}', [i + 1])} /> : <View style={[styles.photo, styles.waiting]} />}
            <View style={styles.top}>
              {i === 0 ? <Tag label={t('Main')} kind="you" /> : <View />}
              <Pressable accessibilityRole="button" accessibilityLabel={t('Remove photo {0}', [i + 1])} onPress={() => remove(p)} hitSlop={8} style={styles.remove}><Text style={styles.removeText}>×</Text></Pressable>
            </View>
            <View style={styles.bottom}>
              {p.status && p.status !== 'approved' ? <Tag label={p.status === 'rejected' ? t('Not approved') : t('In review')} /> : null}
              {i > 0 ? <Pressable accessibilityRole="button" onPress={() => makeMain(p)} style={styles.main}><Text style={styles.mainText}>{t('Make main')}</Text></Pressable> : null}
            </View>
          </View>
        ))}
        {Array.from({ length: MAX_PHOTOS - photos.length }, (_, i) => (
          <Pressable key={`empty-${i}`} accessibilityRole="button" accessibilityLabel={t('Add')} disabled={busy} onPress={add} style={[styles.cell, styles.add]}>
            <Text style={styles.plus}>+</Text><Text style={styles.addText}>{busy && i === 0 ? t('Adding…') : t('Add')}</Text>
          </Pressable>
        ))}
      </View>
      <Hint>{t('Up to 6 photos. A clear photo of your face first. No group photos.')}</Hint>
      <Hint>{t('Each photo is checked before other people can see it.')}</Hint>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  cell: { width: '31.5%', aspectRatio: 0.8, borderRadius: Radius.card, overflow: 'hidden', backgroundColor: Colors.raised },
  photo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  waiting: { backgroundColor: Colors.raised },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 6 },
  bottom: { position: 'absolute', left: 6, right: 6, bottom: 6, gap: 4, alignItems: 'flex-start' },
  remove: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(42,31,61,0.7)' },
  removeText: { color: '#fff', fontSize: 18, lineHeight: 20, fontFamily: Fonts.textBold },
  main: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  mainText: { fontFamily: Fonts.textBold, fontSize: 12, color: Colors.accentText },
  add: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.accent, backgroundColor: Colors.surface },
  plus: { fontFamily: Fonts.display, fontSize: 28, color: Colors.accentText },
  addText: { fontFamily: Fonts.textBold, fontSize: 14, color: Colors.accentText },
});
