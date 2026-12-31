import { useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { moderateScale } from 'react-native-size-matters';

import { GameMode, ModeArt, getMinPlayers } from '@/data/gameModes';
import { useTranslation } from '@/translations';
import { colors } from '@/styles/colors';
import { fontSize } from '@/styles/fontSize';

const ART_MARGIN = moderateScale(8);

type Fact = { icon: keyof typeof Ionicons.glyphMap; text: string };

interface GameModeCardProps {
  mode: GameMode;
  selected: boolean;
  onPress: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}

function Art({ art, open }: { art: ModeArt; open: boolean }) {
  const [width, setWidth] = useState(0);
  const ratio = Math.max(width - ART_MARGIN, 0) / (art.right - art.left);
  const height = art.height * ratio;

  return (
    <View
      style={[styles.art, open ? styles.artOpen : styles.artClosed]}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <Image
          source={art.source}
          style={[
            {
              position: 'absolute',
              width: art.width * ratio,
              height,
              left: -art.left * ratio,
            },
            open
              ? { bottom: 0 }
              : { top: '50%', marginTop: -art.focusY * height },
          ]}
        />
      )}
    </View>
  );
}

export default function GameModeCard({
  mode,
  selected,
  onPress,
  onLayout,
}: GameModeCardProps) {
  const { t } = useTranslation();
  const { config, color, textColor } = mode;
  const players = t('{{count}}+ players', { count: getMinPlayers(config) });

  const facts: Fact[] = [{ icon: 'people', text: players }];
  if (config) {
    const {
      numberOfImpostors,
      randomImpostors,
      setsOfQuestions,
      timedRound,
      roundDuration,
    } = config;
    facts.push(
      {
        icon: 'eye-off',
        text: randomImpostors
          ? t('Secret number of impostors')
          : `${numberOfImpostors} ${t(numberOfImpostors === 1 ? 'impostor_chip' : 'impostors_chip')}`,
      },
      {
        icon: 'chatbubbles',
        text:
          setsOfQuestions === 1
            ? t('1 question each')
            : t('{{count}} questions each', { count: setsOfQuestions }),
      },
      {
        icon: 'timer',
        text: timedRound
          ? `${roundDuration}s ${t('to answer')}`
          : t('No time limit'),
      }
    );
  } else {
    facts.push({ icon: 'options', text: t('You choose every setting') });
  }

  return (
    <Animated.View layout={LinearTransition.duration(200)} onLayout={onLayout}>
      <Pressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        style={[styles.card, { backgroundColor: color }]}
      >
        <View style={[styles.content, selected && styles.contentOpen]}>
          {selected && mode.goodFirstGame && (
            <View style={[styles.badge, { backgroundColor: textColor }]}>
              <Text style={[styles.badgeText, { color }]}>
                {t('Good first game')}
              </Text>
            </View>
          )}
          <Text
            style={[
              styles.name,
              selected && styles.nameOpen,
              { color: textColor },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {t(mode.titleKey)}
          </Text>
          {selected ? (
            <>
              <Text style={[styles.description, { color: textColor }]}>
                {t(mode.descriptionKey)}
              </Text>
              <View style={styles.facts}>
                {facts.map(fact => (
                  <View key={fact.icon} style={styles.fact}>
                    <Ionicons
                      name={fact.icon}
                      size={moderateScale(17)}
                      color={textColor}
                    />
                    <Text style={[styles.factText, { color: textColor }]}>
                      {fact.text}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <Text style={[styles.players, { color: textColor }]}>
              {players}
            </Text>
          )}
        </View>

        <Art art={mode.art} open={selected} />

        {selected && <View style={styles.outline} pointerEvents="none" />}
        {selected && (
          <View style={styles.check}>
            <Ionicons
              name="checkmark"
              size={moderateScale(18)}
              color={colors.black[100]}
            />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // No fixed heights here: the card grows with its text, so longer languages and
  // larger system text still fit.
  card: {
    flexDirection: 'row',
    minHeight: moderateScale(64),
    borderRadius: moderateScale(16),
    overflow: 'hidden',
  },
  // Drawn over the card, so the art still reaches the edge.
  outline: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: moderateScale(16),
    borderWidth: 3,
    borderColor: colors.white[100],
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: moderateScale(6),
    paddingLeft: moderateScale(16),
    paddingRight: moderateScale(8),
  },
  contentOpen: {
    justifyContent: 'flex-start',
    paddingVertical: moderateScale(14),
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: moderateScale(6),
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(3),
    marginBottom: moderateScale(4),
  },
  badgeText: {
    fontFamily: 'Raleway-Medium',
    fontSize: fontSize.sm,
  },
  // Sigmar has a single weight. Adding fontWeight makes Android drop the font.
  name: {
    fontFamily: 'Sigmar',
    fontSize: moderateScale(18),
    lineHeight: moderateScale(26),
  },
  nameOpen: {
    fontSize: moderateScale(24),
    lineHeight: moderateScale(34),
  },
  players: {
    fontFamily: 'Raleway-Medium',
    fontVariant: ['lining-nums'],
    fontSize: moderateScale(13),
    lineHeight: moderateScale(18),
  },
  description: {
    fontFamily: 'Raleway-Medium',
    fontSize: moderateScale(15),
    lineHeight: moderateScale(21),
  },
  facts: {
    marginTop: moderateScale(10),
    gap: moderateScale(6),
  },
  fact: {
    flexDirection: 'row',
    gap: moderateScale(8),
  },
  factText: {
    flex: 1,
    fontFamily: 'Raleway-Medium',
    fontVariant: ['lining-nums'],
    fontSize: moderateScale(13),
    lineHeight: moderateScale(18),
  },
  art: {
    overflow: 'hidden',
  },
  artClosed: {
    width: '28%',
    maxWidth: moderateScale(110),
  },
  artOpen: {
    width: '37%',
    maxWidth: moderateScale(170),
  },
  check: {
    position: 'absolute',
    top: moderateScale(8),
    right: moderateScale(8),
    width: moderateScale(26),
    height: moderateScale(26),
    borderRadius: moderateScale(13),
    backgroundColor: colors.white[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
