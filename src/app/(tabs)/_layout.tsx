import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  FlatList,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  ViewToken,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { IconChecklist, IconWheel, IconChart, IconUser } from '@/components/Sign';

import HomeScreen from './index';
import PraticaScreen from './pratica';
import ProgressiScreen from './progressi';
import ProfiloScreen from './profilo';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export type TabScreenProps = { refreshKey?: number };

const TAB_DEFINITIONS: { key: string; label: string; icon: typeof IconChecklist; component: React.ComponentType<TabScreenProps> }[] = [
  { key: 'teoria', label: 'Teoria', icon: IconChecklist, component: HomeScreen },
  { key: 'pratica', label: 'Pratica', icon: IconWheel, component: PraticaScreen },
  { key: 'progressi', label: 'Progressi', icon: IconChart, component: ProgressiScreen },
  { key: 'profilo', label: 'Profilo', icon: IconUser, component: ProfiloScreen },
];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  // Fires when user navigates back from lezione/ripasso/etc.
  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  // Quando si cambia scheda, le schede ricaricano i dati (es. il nome scritto nel Profilo compare subito in Teoria).
  const firstTab = useRef(true);
  useEffect(() => {
    if (firstTab.current) { firstTab.current = false; return; }
    setRefreshKey((k) => k + 1);
  }, [activeTab]);

  const goToTab = useCallback((index: number) => {
    setActiveTab(index);
    flatListRef.current?.scrollToIndex({ index, animated: true });
  }, []);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setActiveTab(viewableItems[0].index);
      }
    }
  );

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 });

  const tabBarStyle = useMemo(
    () => ({
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      paddingBottom: insets.bottom,
      height: 68 + insets.bottom,
    }),
    [colors, insets.bottom]
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        ref={flatListRef}
        data={TAB_DEFINITIONS}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        keyExtractor={(item) => item.key}
        onViewableItemsChanged={onViewableItemsChanged.current}
        viewabilityConfig={viewabilityConfig.current}
        getItemLayout={(_, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
        renderItem={({ item }) => {
          const Screen = item.component;
          return (
            <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
              <Screen refreshKey={refreshKey} />
            </View>
          );
        }}
        style={{ flex: 1 }}
      />
      <View style={[styles.tabBar, tabBarStyle]}>
        {TAB_DEFINITIONS.map((tab, index) => {
          const active = activeTab === index;
          const Icon = tab.icon;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => goToTab(index)}
              activeOpacity={0.7}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
            >
              <View style={[styles.pill, active && { backgroundColor: colors.purple }]}>
                <Icon size={22} color={active ? '#FFFFFF' : colors.textMuted} />
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  { color: active ? colors.purple : colors.textMuted, fontWeight: active ? '700' : '500' },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 4,
  },
  pill: {
    paddingHorizontal: 18,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tabLabel: {
    fontSize: 12,
  },
});
