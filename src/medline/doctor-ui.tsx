import { StyleSheet, Text, View } from 'react-native';
import { getListingDetails } from './discovery-model';
import { useLocale } from './locale';
import { colors, Icon } from './ui';

const counts = new Intl.NumberFormat('ru-KZ');
const years = new Intl.PluralRules('ru');

export function DoctorRating({ id }: { id: string }) {
  const { t } = useLocale();
  const { rating, reviews } = getListingDetails(id);
  return (
    <View style={styles.rating}>
      <Icon name="star" color="#9A600A" size={16} />
      <Text style={styles.value}>{t(String(rating).replace('.', ','), String(rating).replace('.', ','), String(rating))}</Text>
      <Text style={styles.label}>{t(`${counts.format(reviews)} отзывов`, `${counts.format(reviews)} пікір`, `${reviews.toLocaleString('en')} reviews`)}</Text>
    </View>
  );
}

export function useExperienceLabel(experience: number) {
  const { t } = useLocale();
  const category = years.select(experience);
  return t(`${experience} ${category === 'one' ? 'год' : category === 'few' ? 'года' : 'лет'} стажа`,
    `${experience} жыл тәжірибе`, `${experience} ${experience === 1 ? 'year' : 'years'} of experience`);
}

const styles = StyleSheet.create({
  rating: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 5 },
  value: { color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  label: { color: colors.secondary, fontSize: 13, lineHeight: 18 },
});
