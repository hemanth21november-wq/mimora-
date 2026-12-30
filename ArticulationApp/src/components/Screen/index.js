import { HeaderHeightContext } from '@react-navigation/elements';
import React, { useContext, useEffect, useRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '../../hooks/useLayout';
import { colors, gradients, radius, spacing } from '../../theme';
import { FadeIn } from '../FadeIn';
import { LearningCard } from '../LearningCard';
import { T } from '../Text';
import { WordCard } from '../WordCard';

export const TAB_BAR_HEIGHT = 54;
/** Room for the tab bar when it stands on the left, on a phone held sideways. */
const RAIL = TAB_BAR_HEIGHT + spacing.md * 2;
export const useTabGap = () => useSafeAreaInsets().bottom + spacing.sm;

/** Room tab screens leave at the end so their last item scrolls clear of the floating bar. */
export const useTabBarSpace = () => TAB_BAR_HEIGHT + useTabGap() + spacing.xl;

const STEP_MS = 45;
/** About as many blocks as fit on a screen; later ones are out of sight, so they do not move. */
const SEEN = 8;
/** Cards that stand two in a row where there is room. */
const HALVES = [LearningCard, WordCard];

/** Lists the blocks of a page, looking inside fragments, each with a lasting key. */
const blocksOf = (children, prefix = '') =>
  React.Children.toArray(children).flatMap(child =>
    child.type === React.Fragment ? blocksOf(child.props.children, `${prefix}${child.key}/`) : [{ key: `${prefix}${child.key ?? child}`, child }],
  );

/** Brings the blocks of a page in one after another. Blocks added later, such as feedback, come in at once. */
function Blocks({ children, columns }) {
  const opened = useRef(false);
  useEffect(() => {
    opened.current = true;
  }, []);
  return blocksOf(children).map(({ key, child }, i) => (
    <FadeIn
      key={key}
      style={[styles.block, columns && (HALVES.includes(child.type) ? styles.half : styles.whole)]}
      delay={opened.current ? 0 : i * STEP_MS}
      still={i >= SEEN}>
      {child}
    </FadeIn>
  ));
}

/**
 * `tab` screens sit above the tab bar and `full` screens fill the display; both draw their own blue
 * header from `title` and `hero`. Other screens get theirs from the navigator.
 * The content comes in block by block; `still` turns that off for content that fills the page.
 * `followEnd` scrolls to new content as it is added. `footer` stays pinned at the bottom.
 *
 * On a phone held sideways the header stands on the left and the content on the right, or, without a
 * header, the footer stands on the right. The content keeps its place in the tree, so turning the
 * phone never clears what the learner typed or said.
 */
export function Screen({ children, tab, full, followEnd, still, title, hero, footer, contentStyle }) {
  const insets = useSafeAreaInsets();
  const { sideways, tablet } = useLayout();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const tabSpace = useTabBarSpace();
  const scroll = useRef(null);
  const top = title || hero;
  const twoParts = sideways && !!top;
  const footerBeside = sideways && !top && !!footer;
  const columns = tablet && !!tab;
  const bottom = tab && !sideways ? tabSpace : spacing.xl + (footer && !footerBeside ? 0 : insets.bottom);
  // The camera cut-out and the system buttons can be on either side.
  const left = insets.left + (tab && sideways ? RAIL : 0);
  const heading = (
    <>
      {title ? <T variant="display" color={colors.onHeader}>{title}</T> : null}
      {hero}
    </>
  );
  return (
    // Android draws the app behind the keyboard too, so on both systems the page makes room for it.
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={styles.screen}>
      {/* Stays put while content scrolls, so the light status bar icons are always on blue. */}
      {tab || full ? <View style={[styles.status, { height: insets.top }]} /> : null}
      <View style={[styles.fill, sideways && styles.row]}>
        {twoParts ? (
          <View style={styles.side}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.sideInner, { paddingLeft: left + spacing.lg, paddingBottom: spacing.lg + insets.bottom }]}>
              {heading}
            </ScrollView>
          </View>
        ) : null}
        <View style={[styles.fill, footerBeside && styles.row, sideways && { paddingLeft: twoParts ? 0 : insets.left, paddingRight: insets.right }]}>
          <ScrollView
            ref={scroll}
            style={styles.fill}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onContentSizeChange={followEnd ? () => scroll.current?.scrollToEnd({ animated: true }) : undefined}
            contentContainerStyle={[styles.grow, { paddingBottom: bottom }]}>
            {top && !twoParts ? (
              <View style={styles.header}>
                <View style={[styles.headerInner, columns && styles.broad]}>{heading}</View>
              </View>
            ) : null}
            <View style={[styles.content, columns && styles.columns, contentStyle]}>{still ? children : <Blocks columns={columns}>{children}</Blocks>}</View>
          </ScrollView>
          {footer ? (
            <View style={footerBeside ? styles.footerBeside : [styles.footer, { paddingBottom: spacing.md + insets.bottom }]}>{footer}</View>
          ) : null}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// Keeps lines a comfortable length on tablets.
const column = { width: '100%', maxWidth: 640, alignSelf: 'center' };
const BROAD = 920;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  row: { flexDirection: 'row' },
  grow: { flexGrow: 1 },
  status: { backgroundColor: colors.navy }, // Where the header's gradient starts.
  header: {
    borderBottomLeftRadius: radius.header,
    borderBottomRightRadius: radius.header,
    backgroundColor: colors.primary,
    ...gradients.header,
  },
  headerInner: { ...column, gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg },
  side: { width: '44%', backgroundColor: colors.primary, ...gradients.header },
  sideInner: { flexGrow: 1, justifyContent: 'center', gap: spacing.md, paddingRight: spacing.lg, paddingTop: spacing.md },
  content: { ...column, flexGrow: 1, padding: spacing.lg, gap: spacing.lg },
  broad: { maxWidth: BROAD },
  columns: { maxWidth: BROAD, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start' },
  block: { gap: spacing.lg }, // Some blocks, like a list of choices, are several views.
  half: { flexGrow: 1, flexBasis: '46%' }, // An odd one at the end takes the whole row.
  whole: { width: '100%' },
  footer: { ...column, gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  footerBeside: { width: 230, justifyContent: 'center', gap: spacing.sm, paddingRight: spacing.lg },
});
