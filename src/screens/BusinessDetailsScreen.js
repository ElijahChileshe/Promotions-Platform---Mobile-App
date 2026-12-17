import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import BusinessLogo from '../components/BusinessLogo';
import LoadingIndicator from '../components/LoadingIndicator';
import ProductCard from '../components/ProductCard';
import PromotionCard from '../components/PromotionCard';
import { getBusiness } from '../api/businessApi';
import { getApiErrorMessage } from '../api/apiClient';
import { getOrCreateConversation } from '../api/messagingApi';
import { useAuth } from '../context/AuthContext';
import { followBusiness, getFollowStatus, unfollowBusiness } from '../api/followApi';

const DAY_LABELS = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
};
const DAY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function formatHours(openingHours) {
  if (!openingHours || typeof openingHours !== 'object') return [];
  return DAY_ORDER
    .filter((day) => openingHours[day])
    .map((day) => {
      const entry = openingHours[day];
      if (entry.closed) return { day: DAY_LABELS[day], value: 'Closed' };
      if (entry.open && entry.close) return { day: DAY_LABELS[day], value: `${entry.open} - ${entry.close}` };
      return null;
    })
    .filter(Boolean);
}

function LinkRow({ icon, label, value, onPress }) {
  const { colors } = useTheme();
  if (!value) return null;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, opacity: pressed && onPress ? 0.7 : 1 })} accessibilityRole={onPress ? 'link' : undefined}>
      <Ionicons name={icon} size={18} color={colors.primaryDark} />
      <Text style={{ color: colors.text, fontSize: 14, flex: 1 }} numberOfLines={1}>{label || value}</Text>
      {onPress ? <Ionicons name="open-outline" size={15} color={colors.faint} /> : null}
    </Pressable>
  );
}

export default function BusinessDetailsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user } = useAuth();
  const { id } = route.params;
  const [business, setBusiness] = useState(null);
  const [branches, setBranches] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [products, setProducts] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followBusy, setFollowBusy] = useState(false);
  const [chatBusyId, setChatBusyId] = useState(null);

  async function handleMessage(product) {
    if (!user) { navigation.navigate('Login'); return; }
    const businessId = product.business?.id || business?.id;
    if (!businessId || chatBusyId) return;
    setChatBusyId(product.id);
    try {
      const conversation = await getOrCreateConversation({ businessId, productId: product.id });
      navigation.navigate('Conversation', { conversationId: conversation.id, title: business?.name ?? 'Conversation' });
    } catch (e) {
      console.warn('Chat open failed', e?.message || e);
    } finally {
      setChatBusyId(null);
    }
  }

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const result = await getBusiness(id);
      setBusiness(result.business);
      setBranches(result.branches ?? []);
      setPromotions(result.promotions ?? []);
      setProducts(result.products ?? []);
      setAnnouncements(result.announcements ?? []);
      setFollowerCount(result.business?.followerCount ?? 0);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load this business right now. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load, reloadKey]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setIsFollowing(false);
      return () => { active = false; };
    }
    (async () => {
      try {
        const status = await getFollowStatus(id);
        if (active) {
          setIsFollowing(Boolean(status.following));
          setFollowerCount(status.followerCount ?? 0);
        }
      } catch {
        // ignore
      }
    })();
    return () => { active = false; };
  }, [id, user]);

  if (isLoading) return <LoadingIndicator label="Loading business…" />;

  if (error || !business) {
    return (
      <View style={styles.center}>
        <ErrorMessage message={error || 'This business is no longer available.'} onRetry={() => setReloadKey((current) => current + 1)} />
      </View>
    );
  }

  const hours = formatHours(business.openingHours);
  const hasContact = business.contactPhone || business.contactEmail || business.websiteUrl || business.whatsapp || business.facebookUrl || business.instagramUrl || business.xUrl;

  async function openUrl(url) {
    if (!url) return;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) await Linking.openURL(url);
    } catch {
      // ignore invalid links
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <BusinessLogo business={business} size={76} style={styles.headerLogo} />
        <View style={styles.headerBody}>
          <Text style={styles.name}>{business.name}</Text>
          <Text style={styles.meta}>{(business.cities ?? []).join(' · ') || 'Zambia'}</Text>
          <Text style={styles.meta}>
            {business.productCount} products · {business.promotionCount} active promotion{business.promotionCount === 1 ? '' : 's'} · {business.branchCount} branches
          </Text>
          <Text style={styles.meta}>{followerCount} follower{followerCount === 1 ? '' : 's'}</Text>
          <Pressable
            onPress={async () => {
              if (!user) { navigation.navigate('Login'); return; }
              if (followBusy) return;
              setFollowBusy(true);
              try {
                const result = isFollowing ? await unfollowBusiness(id) : await followBusiness(id);
                setIsFollowing(Boolean(result.following));
                if (typeof result.followerCount === 'number') setFollowerCount(result.followerCount);
              } catch {
                // ignore
              } finally {
                setFollowBusy(false);
              }
            }}
            style={({ pressed }) => [styles.followButton, isFollowing && styles.followButtonActive, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Ionicons name={isFollowing ? 'checkmark' : 'add'} size={16} color={isFollowing ? colors.primaryDark : '#FFFFFF'} />
            <Text style={[styles.followButtonText, isFollowing && styles.followButtonTextActive]}>
              {isFollowing ? 'Following' : 'Follow'}
            </Text>
          </Pressable>
        </View>
      </View>

      {business.description ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.card}>
            <Text style={styles.description}>{business.description}</Text>
          </View>
        </View>
      ) : null}

      {hasContact ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact & links</Text>
          <View style={styles.card}>
            <LinkRow icon="call-outline" label={business.contactPhone} value={business.contactPhone} onPress={() => openUrl(`tel:${business.contactPhone}`)} />
            <LinkRow icon="logo-whatsapp" label={business.whatsapp ? `WhatsApp: ${business.whatsapp}` : null} value={business.whatsapp} onPress={() => openUrl(`https://wa.me/${String(business.whatsapp).replace(/[^0-9]/g, '')}`)} />
            <LinkRow icon="mail-outline" label={business.contactEmail} value={business.contactEmail} onPress={() => openUrl(`mailto:${business.contactEmail}`)} />
            <LinkRow icon="globe-outline" label={business.websiteUrl} value={business.websiteUrl} onPress={() => openUrl(business.websiteUrl)} />
            <LinkRow icon="logo-facebook" label="Facebook" value={business.facebookUrl} onPress={() => openUrl(business.facebookUrl)} />
            <LinkRow icon="logo-instagram" label="Instagram" value={business.instagramUrl} onPress={() => openUrl(business.instagramUrl)} />
            <LinkRow icon="logo-twitter" label="X" value={business.xUrl} onPress={() => openUrl(business.xUrl)} />
          </View>
        </View>
      ) : null}

      {hours.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Opening hours</Text>
          <View style={styles.card}>
            {hours.map((row) => (
              <View key={row.day} style={styles.hoursRow}>
                <Text style={styles.hoursDay}>{row.day}</Text>
                <Text style={styles.hoursValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Branches</Text>
        {branches.length === 0 ? (
          <EmptyState title="No branches listed" />
        ) : (
          <View style={styles.stack}>
            {branches.map((branch) => (
              <View key={branch.id} style={styles.branchRow}>
                <Ionicons name="storefront-outline" size={18} color={colors.primaryDark} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.branchName}>{branch.name}</Text>
                  <Text style={styles.branchCity}>{branch.city}{branch.address ? ` · ${branch.address}` : ''}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Announcements</Text>
        {announcements.length === 0 ? (
          <EmptyState title="No announcements yet" message="This business has not posted any announcements." />
        ) : (
          <View style={styles.stack}>
            {announcements.map((item) => (
              <View key={item.id} style={styles.card}>
                <Text style={styles.announcementTitle}>{item.title}</Text>
                <Text style={styles.description}>{item.description}</Text>
                <Text style={styles.announcementMeta}>
                  {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : 'Published'}
                  {item.branch?.name ? ` · ${item.branch.name}` : ''}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Products</Text>
        {products.length === 0 ? (
          <EmptyState title="No products listed yet" message="This business has not added products to its storefront yet." />
        ) : (
          <View style={styles.stack}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onPress={() => navigation.navigate('ProductDetails', { id: product.id })} onMessage={handleMessage} />
            ))}
          </View>
        )}
      </View>


      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Active promotions</Text>
        {promotions.length === 0 ? (
          <EmptyState title="No active promotions" message="This business has no promotions running right now. You can still browse its products above." />
        ) : (
          <View style={styles.stack}>
            {promotions.map((promotion) => (
              <PromotionCard key={promotion.id} promotion={promotion} onPress={() => navigation.navigate('PromotionDetails', { id: promotion.id })} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.xl, paddingBottom: SPACING.xl * 2 },
    center: { flex: 1, backgroundColor: colors.background },
    headerCard: { flexDirection: 'row', gap: SPACING.lg, alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
    headerLogo: { borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF' },
    headerBody: { flex: 1, gap: 3 },
    name: { fontSize: 20, fontWeight: '800', color: colors.text },
    meta: { fontSize: 13, color: colors.muted },
    section: { gap: SPACING.md },
    sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
    stack: { gap: SPACING.md },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.md, gap: 4 },
    description: { fontSize: 14, lineHeight: 21, color: colors.text },
    branchRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.md },
    branchName: { fontSize: 14, fontWeight: '700', color: colors.text },
    branchCity: { fontSize: 12, color: colors.muted },
    hoursRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
    hoursDay: { fontSize: 13, fontWeight: '600', color: colors.text, width: 44 },
    hoursValue: { fontSize: 13, color: colors.muted },
    announcementTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
    announcementMeta: { fontSize: 12, color: colors.muted, marginTop: 6 },
    followButton: {
      marginTop: 8,
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.primary,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
    },
    followButtonActive: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    followButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
    followButtonTextActive: {
      color: colors.primaryDark,
    },
  });
}
