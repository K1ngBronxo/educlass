import 'dart:ui';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import 'ai_studio_screen.dart';
import 'classes_screen.dart';
import 'community_screen.dart';
import 'home_screen.dart';
import 'library_screen.dart';

class ShellScreen extends StatelessWidget {
  final AppState state;

  const ShellScreen({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: state,
      builder: (context, _) {
        final tab = state.activeTabIndex;
        return Scaffold(
          backgroundColor: PrepColors.paper,
          extendBody: true,
          body: IndexedStack(
            index: tab,
            children: [
              HomeScreen(state: state),
              ClassesScreen(state: state),
              AiStudioScreen(state: state),
              LibraryScreen(state: state),
              CommunityScreen(state: state),
            ],
          ),
          bottomNavigationBar: _LiquidGlassTabBar(
            activeIndex: tab,
            onSelect: state.setTab,
          ),
        );
      },
    );
  }
}

/// Floating Liquid Glass Tab Bar (bilalgursen/liquid-glass "Navigate" +
/// 21ar/open-ui continuous drag scrub & edge rubber-band stretch).
class _LiquidGlassTabBar extends StatefulWidget {
  final int activeIndex;
  final ValueChanged<int> onSelect;

  const _LiquidGlassTabBar({required this.activeIndex, required this.onSelect});

  @override
  State<_LiquidGlassTabBar> createState() => _LiquidGlassTabBarState();
}

class _LiquidGlassTabBarState extends State<_LiquidGlassTabBar> {
  double? _dragIndex;
  double _edgeStretchDx = 0;
  bool _scrubbing = false;

  static const _items = [
    (Icons.home_outlined, Icons.home_rounded, 'Home'),
    (Icons.cast_for_education_outlined, Icons.cast_for_education_rounded, 'Classes'),
    (Icons.auto_stories_outlined, Icons.auto_stories_rounded, 'AI Studio'),
    (Icons.library_books_outlined, Icons.library_books_rounded, 'Library'),
    (Icons.forum_outlined, Icons.forum_rounded, 'Community'),
  ];

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    final count = _items.length;

    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0x00F6F2E9), Color(0xDBF6F2E9), PrepColors.paper],
          stops: [0.0, 0.45, 0.85],
        ),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
          child: AnimatedContainer(
            duration: (_scrubbing || reduceMotion) ? Duration.zero : PrepMotion.lens,
            curve: PrepMotion.glassSpring,
            transform: Matrix4.translationValues(_edgeStretchDx, 0, 0),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
                child: Container(
                  height: 68,
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: PrepColors.glassFill,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: PrepColors.hairlineStrong, width: 0.9),
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        Colors.white.withValues(alpha: 0.72),
                        PrepColors.linen.withValues(alpha: 0.80),
                      ],
                    ),
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x181C1B19),
                        blurRadius: 22,
                        offset: Offset(0, 8),
                      ),
                    ],
                  ),
                  child: LayoutBuilder(
                    builder: (context, constraints) {
                      final tabWidth = constraints.maxWidth / count;
                      final visualIdx = _dragIndex ?? widget.activeIndex.toDouble();
                      final highlighted = visualIdx.round().clamp(0, count - 1);
                      final isCenterAi = highlighted == 2;

                      return GestureDetector(
                        onHorizontalDragStart: (d) {
                          final raw = (d.localPosition.dx - tabWidth / 2) / tabWidth;
                          setState(() {
                            _scrubbing = true;
                            _dragIndex = raw.clamp(0.0, (count - 1).toDouble());
                          });
                        },
                        onHorizontalDragUpdate: (d) {
                          final raw = (d.localPosition.dx - tabWidth / 2) / tabWidth;
                          double stretch = 0;
                          if (raw < 0) {
                            stretch = (raw * 10).clamp(-8.0, 0.0);
                          } else if (raw > count - 1) {
                            stretch = ((raw - (count - 1)) * 10).clamp(0.0, 8.0);
                          }
                          setState(() {
                            _dragIndex = raw.clamp(0.0, (count - 1).toDouble());
                            _edgeStretchDx = reduceMotion ? 0 : stretch;
                          });
                        },
                        onHorizontalDragEnd: (_) {
                          final target = (_dragIndex ?? widget.activeIndex.toDouble())
                              .round()
                              .clamp(0, count - 1);
                          setState(() {
                            _scrubbing = false;
                            _dragIndex = null;
                            _edgeStretchDx = 0;
                          });
                          if (target != widget.activeIndex) {
                            HapticFeedback.selectionClick();
                            widget.onSelect(target);
                          }
                        },
                        onHorizontalDragCancel: () {
                          setState(() {
                            _scrubbing = false;
                            _dragIndex = null;
                            _edgeStretchDx = 0;
                          });
                        },
                        child: Stack(
                          children: [
                            // Traveling Liquid Glass optical lens
                            AnimatedPositioned(
                              duration: (_scrubbing || reduceMotion)
                                  ? Duration.zero
                                  : PrepMotion.lens,
                              curve: PrepMotion.glassSpring,
                              left: visualIdx * tabWidth,
                              top: 0,
                              bottom: 0,
                              width: tabWidth,
                              child: AnimatedScale(
                                scale: (_scrubbing && !reduceMotion) ? 1.06 : 1.0,
                                duration: PrepMotion.fast,
                                curve: PrepMotion.standard,
                                child: Container(
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(18),
                                    gradient: isCenterAi
                                        ? LinearGradient(
                                            begin: Alignment.topCenter,
                                            end: Alignment.bottomCenter,
                                            colors: [
                                              Color.lerp(PrepColors.terracotta, Colors.white, 0.12)!,
                                              PrepColors.terracotta,
                                            ],
                                          )
                                        : const LinearGradient(
                                            begin: Alignment.topCenter,
                                            end: Alignment.bottomCenter,
                                            colors: [
                                              Color(0xF5FFFFFF),
                                              Color(0xD8F1ECE3),
                                            ],
                                          ),
                                    border: Border.all(
                                      color: isCenterAi
                                          ? Colors.white.withValues(alpha: 0.25)
                                          : Colors.white.withValues(alpha: 0.85),
                                      width: 1,
                                    ),
                                    boxShadow: const [
                                      BoxShadow(
                                        color: Color(0x141C1B19),
                                        blurRadius: 10,
                                        offset: Offset(0, 3),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                            // Tab labels & crisp hairline icons
                            Row(
                              children: List.generate(count, (i) {
                                final (outlinedIcon, filledIcon, label) = _items[i];
                                final active = i == highlighted;
                                final aiTab = i == 2;
                                final iconColor = active
                                    ? (aiTab ? PrepColors.linen : PrepColors.ink)
                                    : (aiTab ? PrepColors.terracotta : PrepColors.inkMuted);
                                final textColor = active
                                    ? (aiTab ? PrepColors.linen : PrepColors.ink)
                                    : (aiTab ? PrepColors.terracotta : PrepColors.inkMuted);

                                return Expanded(
                                  child: GestureDetector(
                                    behavior: HitTestBehavior.opaque,
                                    onTap: () {
                                      HapticFeedback.selectionClick();
                                      widget.onSelect(i);
                                    },
                                    child: Column(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        Icon(
                                          active ? filledIcon : outlinedIcon,
                                          size: 20,
                                          color: iconColor,
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          label,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: PrepTheme.body(
                                            10.5,
                                            weight: active ? FontWeight.w600 : FontWeight.w500,
                                            color: textColor,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                );
                              }),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
