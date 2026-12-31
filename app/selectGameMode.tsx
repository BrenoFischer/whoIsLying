import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CommonActions } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { scale, verticalScale } from 'react-native-size-matters';

import { GameContext } from '@/context/GameContext';
import { useTranslation } from '@/translations';
import { colors } from '@/styles/colors';
import { spacing } from '@/styles/spacing';
import { fontSize } from '@/styles/fontSize';
import { GAME_MODES } from '@/data/gameModes';
import Button from '@/components/button';
import GameModeCard from '@/components/gameModeCard';
import ScreenLayout from '@/components/screenLayout';
import SidebarMenu from '@/components/sideBarMenu';

const LIST_GAP = verticalScale(spacing.sm);

export default function SelectGameMode() {
  const {
    game,
    setNumberOfImpostors,
    setRandomImpostors,
    setSetsOfQuestions,
    setTimedRound,
    setRoundDuration,
    setCurrentScreen,
    setGameMode,
  } = useContext(GameContext);
  const { t } = useTranslation();
  const navigation = useNavigation();

  // Start on the last mode played, or on the first one in the list.
  const [selectedId, setSelectedId] = useState(
    () =>
      (GAME_MODES.find(mode => mode.id === game.gameMode) ?? GAME_MODES[0]).id
  );

  const scrollRef = useRef<ScrollView>(null);
  const scrollOffset = useRef(0);
  const viewportHeight = useRef(0);

  useEffect(() => {
    setCurrentScreen('/selectGameMode');
  }, []);

  const goHome = useCallback(() => {
    // Home reopens the saved screen, so clear it or we would come straight back.
    setCurrentScreen('');
    navigation.dispatch(
      CommonActions.reset({ index: 0, routes: [{ name: 'index' }] })
    );
  }, [navigation, setCurrentScreen]);

  // This screen replaces Home, so without this Android's Back button closes the app.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          goHome();
          return true;
        }
      );
      return () => subscription.remove();
    }, [goHome])
  );

  const handleSelect = (id: string) => {
    if (id === selectedId) return;
    Haptics.selectionAsync().catch(() => {});
    setSelectedId(id);
  };

  // On small phones the opened card can end below the visible part of the list.
  const keepInView = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const top = layout.y - LIST_GAP;
    const bottom = layout.y + layout.height + LIST_GAP;
    if (!viewportHeight.current) return;
    if (top < scrollOffset.current || bottom - top > viewportHeight.current) {
      scrollRef.current?.scrollTo({ y: Math.max(top, 0) });
    } else if (bottom > scrollOffset.current + viewportHeight.current) {
      scrollRef.current?.scrollTo({ y: bottom - viewportHeight.current });
    }
  };

  const handleContinue = () => {
    const mode =
      GAME_MODES.find(({ id }) => id === selectedId) ?? GAME_MODES[0];
    setGameMode(mode.id);
    if (mode.config) {
      setNumberOfImpostors(mode.config.numberOfImpostors);
      setRandomImpostors(mode.config.randomImpostors);
      setSetsOfQuestions(mode.config.setsOfQuestions);
      if (mode.config.timedRound !== undefined)
        setTimedRound(mode.config.timedRound);
      if (mode.config.roundDuration !== undefined)
        setRoundDuration(mode.config.roundDuration);
    }
    router.push(
      mode.id === 'custom'
        ? '/selectCategory?openConfig=true'
        : '/selectCategory'
    );
  };

  return (
    <ScreenLayout
      header={
        <View style={styles.header}>
          <TouchableOpacity
            onPress={goHome}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t('Back')}
          >
            <Ionicons name="arrow-back" size={24} color={colors.orange[200]} />
          </TouchableOpacity>
          <SidebarMenu />
        </View>
      }
      footer={<Button text={t('Continue')} onPress={handleContinue} />}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={event => {
          scrollOffset.current = event.nativeEvent.contentOffset.y;
        }}
        onLayout={event => {
          viewportHeight.current = event.nativeEvent.layout.height;
        }}
      >
        <View style={styles.titleSection}>
          <Text style={styles.pageTitle}>{t('Game Mode')}</Text>
          <Text style={styles.subtitle}>
            {t('Choose how you want to play')}
          </Text>
        </View>

        {GAME_MODES.map(mode => (
          <GameModeCard
            key={mode.id}
            mode={mode}
            selected={mode.id === selectedId}
            onPress={() => handleSelect(mode.id)}
            onLayout={mode.id === selectedId ? keepInView : undefined}
          />
        ))}
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: verticalScale(spacing.xs),
    paddingHorizontal: scale(spacing.md),
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: scale(spacing.md),
    paddingBottom: verticalScale(spacing.md),
    gap: LIST_GAP,
  },
  titleSection: {
    paddingTop: verticalScale(spacing.xs),
    paddingBottom: verticalScale(spacing.xs),
  },
  pageTitle: {
    fontFamily: 'Raleway',
    fontSize: fontSize.xl,
    fontWeight: 'bold',
    color: colors.white[100],
  },
  subtitle: {
    fontFamily: 'Raleway-Medium',
    fontSize: fontSize.md,
    color: '#C4C4C4',
    marginTop: verticalScale(2),
  },
});
