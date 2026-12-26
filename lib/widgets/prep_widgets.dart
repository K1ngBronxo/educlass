import 'dart:ui';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../data/ghana_shs_data.dart';
import '../models/study_models.dart';
import '../theme/prep_theme.dart';

Future<void> launchYoutubeSession(BuildContext context, String url, String title) async {
  final uri = Uri.parse(url);
  try {
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Opening YouTube: $title')),
      );
    }
  } catch (_) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('YouTube link: $url')),
      );
    }
  }
}

/// Custom hand-painted gouache icon sliced from our asset sprite sheet.
class GouacheIcon extends StatelessWidget {
  final String name;
  final double size;

  const GouacheIcon(this.name, {super.key, this.size = 28});

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      'assets/icons/$name.png',
      width: size,
      height: size,
      fit: BoxFit.contain,
      filterQuality: FilterQuality.medium,
    );
  }
}

/// Liquid Glass optical surface (bilalgursen/liquid-glass "Hold"):
/// Real BackdropFilter frosted blur + crisp specular top highlight rim + delicate ink hairline.
class GlassSurface extends StatelessWidget {
  final Widget child;
  final double radius;
  final double blurSigma;
  final Color tint;
  final EdgeInsetsGeometry padding;
  final bool elevated;

  const GlassSurface({
    super.key,
    required this.child,
    this.radius = PrepSpace.rCard,
    this.blurSigma = 18,
    this.tint = PrepColors.glassFill,
    this.padding = const EdgeInsets.all(PrepSpace.s16),
    this.elevated = false,
  });

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: blurSigma, sigmaY: blurSigma),
        child: Container(
          padding: padding,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(radius),
            color: tint,
            border: Border.all(color: PrepColors.hairlineStrong, width: 0.9),
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                Colors.white.withValues(alpha: 0.56),
                tint.withValues(alpha: 0.25),
              ],
            ),
            boxShadow: elevated
                ? const [
                    BoxShadow(
                      color: Color(0x141C1B19),
                      blurRadius: 20,
                      offset: Offset(0, 6),
                    ),
                  ]
                : null,
          ),
          child: child,
        ),
      ),
    );
  }
}

/// Liquid Glass button (bilalgursen/liquid-glass "Press"):
/// Subtle tactile press compression + specular optical rim sheen + haptic selection click.
class GlassButton extends StatefulWidget {
  final String label;
  final IconData? icon;
  final VoidCallback onPressed;
  final bool tinted;
  final bool compact;

  const GlassButton({
    super.key,
    required this.label,
    this.icon,
    required this.onPressed,
    this.tinted = false,
    this.compact = false,
  });

  @override
  State<GlassButton> createState() => _GlassButtonState();
}

class _GlassButtonState extends State<GlassButton> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    final bg = widget.tinted ? PrepColors.terracotta : PrepColors.glassFill;
    final fg = widget.tinted ? PrepColors.linen : PrepColors.ink;

    return GestureDetector(
      onTapDown: (_) => setState(() => _pressed = true),
      onTapUp: (_) {
        setState(() => _pressed = false);
        HapticFeedback.selectionClick();
        widget.onPressed();
      },
      onTapCancel: () => setState(() => _pressed = false),
      child: AnimatedScale(
        scale: (_pressed && !reduceMotion) ? 0.97 : 1.0,
        duration: PrepMotion.fast,
        curve: PrepMotion.standard,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(PrepSpace.rControl),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: widget.tinted ? 0 : 14, sigmaY: widget.tinted ? 0 : 14),
            child: Container(
              padding: EdgeInsets.symmetric(
                horizontal: widget.compact ? 14 : 18,
                vertical: widget.compact ? 10 : 12,
              ),
              decoration: BoxDecoration(
                color: bg,
                borderRadius: BorderRadius.circular(PrepSpace.rControl),
                border: Border.all(
                  color: widget.tinted
                      ? Colors.white.withValues(alpha: 0.22)
                      : PrepColors.hairlineStrong,
                  width: 0.9,
                ),
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: widget.tinted
                      ? [
                          Color.lerp(PrepColors.terracotta, Colors.white, 0.10)!,
                          PrepColors.terracotta,
                        ]
                      : [
                          Colors.white.withValues(alpha: 0.72),
                          PrepColors.linen.withValues(alpha: 0.88),
                        ],
                ),
                boxShadow: const [
                  BoxShadow(
                    color: Color(0x0E1C1B19),
                    blurRadius: 10,
                    offset: Offset(0, 3),
                  ),
                ],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  if (widget.icon != null) ...[
                    Icon(widget.icon, size: 17, color: fg),
                    const SizedBox(width: 7),
                  ],
                  Text(
                    widget.label,
                    style: PrepTheme.body(
                      widget.compact ? 13 : 14,
                      weight: FontWeight.w600,
                      color: fg,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Restrained tactile card (heydamir/unslop hairline & quiet press + Astryx Stone elevation).
class TactileCard extends StatefulWidget {
  final Widget child;
  final VoidCallback? onTap;
  final Color color;
  final EdgeInsetsGeometry padding;
  final double radius;
  final Color borderColor;

  const TactileCard({
    super.key,
    required this.child,
    this.onTap,
    this.color = PrepColors.linen,
    this.padding = const EdgeInsets.all(PrepSpace.s16),
    this.radius = PrepSpace.rCard,
    this.borderColor = PrepColors.hairline,
  });

  @override
  State<TactileCard> createState() => _TactileCardState();
}

class _TactileCardState extends State<TactileCard> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    return GestureDetector(
      onTapDown: widget.onTap != null ? (_) => setState(() => _pressed = true) : null,
      onTapUp: widget.onTap != null ? (_) => setState(() => _pressed = false) : null,
      onTapCancel: widget.onTap != null ? () => setState(() => _pressed = false) : null,
      onTap: widget.onTap == null
          ? null
          : () {
              HapticFeedback.selectionClick();
              widget.onTap!();
            },
      child: AnimatedScale(
        scale: (_pressed && !reduceMotion) ? 0.986 : 1.0,
        duration: PrepMotion.fast,
        curve: PrepMotion.standard,
        child: AnimatedContainer(
          duration: PrepMotion.fast,
          curve: PrepMotion.standard,
          padding: widget.padding,
          decoration: BoxDecoration(
            color: _pressed
                ? Color.lerp(widget.color, PrepColors.sand, 0.35)
                : widget.color,
            borderRadius: BorderRadius.circular(widget.radius),
            border: Border.all(color: widget.borderColor, width: 1),
            boxShadow: const [
              BoxShadow(
                color: Color(0x071C1B19),
                blurRadius: 10,
                offset: Offset(0, 2),
              ),
            ],
          ),
          child: widget.child,
        ),
      ),
    );
  }
}

/// Liquid Glass traveling segmented tabs (bilalgursen/liquid-glass "Travel" +
/// 21ar/open-ui separated drag preview & release commit).
class SpringSegmentedControl extends StatefulWidget {
  final List<String> labels;
  final int selectedIndex;
  final ValueChanged<int> onChanged;

  const SpringSegmentedControl({
    super.key,
    required this.labels,
    required this.selectedIndex,
    required this.onChanged,
  });

  @override
  State<SpringSegmentedControl> createState() => _SpringSegmentedControlState();
}

class _SpringSegmentedControlState extends State<SpringSegmentedControl> {
  double? _dragFraction;
  bool _dragging = false;

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    final count = widget.labels.length;

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: PrepColors.sand,
        borderRadius: BorderRadius.circular(PrepSpace.rControl + 2),
        border: Border.all(color: PrepColors.hairline),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final segWidth = constraints.maxWidth / count;
          final currentFrac = _dragFraction ?? widget.selectedIndex.toDouble();
          final previewIndex = currentFrac.round().clamp(0, count - 1);

          return GestureDetector(
            onHorizontalDragStart: (d) {
              setState(() {
                _dragging = true;
                _dragFraction = ((d.localPosition.dx - segWidth / 2) / segWidth)
                    .clamp(0.0, (count - 1).toDouble());
              });
            },
            onHorizontalDragUpdate: (d) {
              setState(() {
                _dragFraction = ((d.localPosition.dx - segWidth / 2) / segWidth)
                    .clamp(-0.08, (count - 1) + 0.08);
              });
            },
            onHorizontalDragEnd: (_) {
              final target = (_dragFraction ?? widget.selectedIndex.toDouble())
                  .round()
                  .clamp(0, count - 1);
              setState(() {
                _dragging = false;
                _dragFraction = null;
              });
              if (target != widget.selectedIndex) {
                HapticFeedback.selectionClick();
                widget.onChanged(target);
              }
            },
            onHorizontalDragCancel: () {
              setState(() {
                _dragging = false;
                _dragFraction = null;
              });
            },
            child: Stack(
              children: [
                AnimatedPositioned(
                  duration: (_dragging || reduceMotion) ? Duration.zero : PrepMotion.lens,
                  curve: PrepMotion.glassSpring,
                  left: (currentFrac.clamp(0.0, (count - 1).toDouble())) * segWidth,
                  top: 0,
                  bottom: 0,
                  width: segWidth,
                  child: AnimatedScale(
                    scale: (_dragging && !reduceMotion) ? 1.03 : 1.0,
                    duration: PrepMotion.fast,
                    curve: PrepMotion.standard,
                    child: Container(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(PrepSpace.rControl - 2),
                        gradient: const LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [Color(0xFFFFFFFF), PrepColors.linen],
                        ),
                        border: Border.all(color: PrepColors.hairlineStrong, width: 0.8),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x141C1B19),
                            blurRadius: 8,
                            offset: Offset(0, 2),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                Row(
                  children: List.generate(count, (i) {
                    final active = i == previewIndex;
                    return Expanded(
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () {
                          HapticFeedback.selectionClick();
                          widget.onChanged(i);
                        },
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          child: Text(
                            widget.labels[i],
                            textAlign: TextAlign.center,
                            style: PrepTheme.body(
                              13,
                              weight: active ? FontWeight.w600 : FontWeight.w500,
                              color: active ? PrepColors.ink : PrepColors.inkSecondary,
                            ),
                          ),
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
    );
  }
}

/// Restrained Astryx Stone categorical pill with tiny status dot (heydamir/unslop Section 3).
class SubjectPill extends StatelessWidget {
  final String subjectId;
  final bool compact;

  const SubjectPill(this.subjectId, {super.key, this.compact = false});

  @override
  Widget build(BuildContext context) {
    final subj = GhanaShsData.subjectById(subjectId);
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 8 : 10,
        vertical: compact ? 3 : 4,
      ),
      decoration: BoxDecoration(
        color: subj.softTint,
        borderRadius: BorderRadius.circular(PrepSpace.rInner),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 5,
            height: 5,
            decoration: BoxDecoration(
              color: subj.accent,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 5),
          Text(
            subj.label,
            style: PrepTheme.body(
              compact ? 11 : 12,
              weight: FontWeight.w600,
              color: subj.accent,
            ),
          ),
        ],
      ),
    );
  }
}

/// Frosted Liquid Glass badge (bilalgursen/liquid-glass "Flow") for overlays on images/video covers.
class GlassOverlayBadge extends StatelessWidget {
  final String text;
  final bool isLive;

  const GlassOverlayBadge(this.text, {super.key, this.isLive = false});

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(PrepSpace.rInner),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(
            color: const Color(0x9E1C1B19),
            borderRadius: BorderRadius.circular(PrepSpace.rInner),
            border: Border.all(color: Colors.white.withValues(alpha: 0.22), width: 0.7),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (isLive) ...[
                Container(
                  width: 6,
                  height: 6,
                  decoration: const BoxDecoration(
                    color: Color(0xFFEF6B5B),
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 5),
              ],
              Text(
                text,
                style: PrepTheme.mono(10.5, color: PrepColors.linen),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Honest live indicator (sentence case per heydamir/unslop, only on live items).
class LiveBadge extends StatefulWidget {
  final String label;
  const LiveBadge({super.key, this.label = 'Live'});

  @override
  State<LiveBadge> createState() => _LiveBadgeState();
}

class _LiveBadgeState extends State<LiveBadge> with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: PrepColors.crimsonLiveSoft,
        borderRadius: BorderRadius.circular(PrepSpace.rInner),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          FadeTransition(
            opacity: Tween<double>(begin: 0.4, end: 1.0).animate(_controller),
            child: Container(
              width: 6,
              height: 6,
              decoration: const BoxDecoration(
                color: PrepColors.crimsonLive,
                shape: BoxShape.circle,
              ),
            ),
          ),
          const SizedBox(width: 5),
          Text(
            widget.label,
            style: PrepTheme.body(
              11,
              weight: FontWeight.w600,
              color: PrepColors.crimsonLive,
            ),
          ),
        ],
      ),
    );
  }
}

class SectionHeader extends StatelessWidget {
  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;

  const SectionHeader({
    super.key,
    required this.title,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(
            title,
            style: PrepTheme.display(20, weight: FontWeight.w500),
          ),
        ),
        if (actionLabel != null && onAction != null)
          TextButton(
            onPressed: onAction,
            style: TextButton.styleFrom(
              foregroundColor: PrepColors.terracotta,
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            child: Text(
              actionLabel!,
              style: PrepTheme.body(13, weight: FontWeight.w600, color: PrepColors.terracotta),
            ),
          ),
      ],
    );
  }
}

/// Frosted Liquid Glass bottom sheet (bilalgursen/liquid-glass "Rise") for Live YouTube Sessions.
void showLiveClassSheet(
  BuildContext context, {
  required LiveClassSession session,
  required VoidCallback onAskAi,
}) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    barrierColor: const Color(0x551C1B19),
    builder: (ctx) {
      return ClipRRect(
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
          child: Container(
            decoration: const BoxDecoration(
              color: Color(0xF0FDFCF9),
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              border: Border(top: BorderSide(color: PrepColors.glassRimTop, width: 1.2)),
            ),
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 38,
                        height: 4,
                        decoration: BoxDecoration(
                          color: PrepColors.hairlineStrong,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        const LiveBadge(label: 'YouTube session'),
                        const SizedBox(width: 8),
                        SubjectPill(session.subjectId, compact: true),
                        const Spacer(),
                        Text(
                          '${session.watchingCount} studying',
                          style: PrepTheme.mono(11, color: PrepColors.inkSecondary),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(session.title, style: PrepTheme.display(21)),
                    const SizedBox(height: 4),
                    Text(
                      '${session.teacherName} · ${session.durationLabel}',
                      style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                    ),
                    const SizedBox(height: 16),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(14),
                      child: AspectRatio(
                        aspectRatio: 16 / 9,
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            Image.asset('assets/images/classes_cover.jpg', fit: BoxFit.cover),
                            Image.network(
                              session.thumbnailUrl,
                              fit: BoxFit.cover,
                              errorBuilder: (_, _, _) => const SizedBox.shrink(),
                            ),
                            Container(color: const Color(0x451C1B19)),
                            Center(
                              child: GlassButton(
                                label: 'Play on YouTube',
                                icon: Icons.play_arrow_rounded,
                                compact: true,
                                onPressed: () => launchYoutubeSession(ctx, session.youtubeUrl, session.title),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(session.summary, style: PrepTheme.body(14, color: PrepColors.inkSecondary)),
                    const SizedBox(height: 12),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: PrepColors.paper,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: PrepColors.hairline),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Class notes preview',
                            style: PrepTheme.body(12, weight: FontWeight.w600, color: PrepColors.inkSecondary),
                          ),
                          const SizedBox(height: 8),
                          ...session.keyTakeaways.map(
                            (pt) => Padding(
                              padding: const EdgeInsets.only(bottom: 6),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text('• ', style: TextStyle(color: PrepColors.terracotta, fontWeight: FontWeight.w600)),
                                  Expanded(child: Text(pt, style: PrepTheme.body(13))),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: GlassButton(
                            label: 'Study in AI',
                            icon: Icons.auto_stories_outlined,
                            onPressed: () {
                              Navigator.pop(ctx);
                              onAskAi();
                            },
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: GlassButton(
                            label: 'Open YouTube',
                            icon: Icons.open_in_new_rounded,
                            tinted: true,
                            onPressed: () => launchYoutubeSession(ctx, session.youtubeUrl, session.title),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    },
  );
}

/// Calm frosted Liquid Glass waiting sheet for assigned classes that have not started yet.
void showWaitingClassSheet(
  BuildContext context, {
  required AssignedClassItem item,
  required bool isReminded,
  required VoidCallback onToggleReminder,
}) {
  showModalBottomSheet<void>(
    context: context,
    backgroundColor: Colors.transparent,
    barrierColor: const Color(0x551C1B19),
    builder: (ctx) {
      return ClipRRect(
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
          child: Container(
            decoration: const BoxDecoration(
              color: Color(0xF0FDFCF9),
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              border: Border(top: BorderSide(color: PrepColors.glassRimTop, width: 1.2)),
            ),
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 14, 24, 28),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 38,
                      height: 4,
                      decoration: BoxDecoration(
                        color: PrepColors.hairlineStrong,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Image.asset(
                      'assets/images/empty_class.png',
                      width: 128,
                      height: 128,
                      fit: BoxFit.contain,
                    ),
                    const SizedBox(height: 8),
                    SubjectPill(item.subjectId),
                    const SizedBox(height: 10),
                    Text(
                      'Class has not started yet',
                      style: PrepTheme.display(21),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '${item.teacherName} scheduled "${item.title}" for ${item.scheduledDay} at ${item.scheduledTime} (${item.countdownLabel}).',
                      style: PrepTheme.body(14, color: PrepColors.inkSecondary),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 14),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: PrepColors.paper,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: PrepColors.hairline),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Teacher prep note',
                            style: PrepTheme.body(12, weight: FontWeight.w600, color: PrepColors.sage),
                          ),
                          const SizedBox(height: 4),
                          Text(item.prepNote, style: PrepTheme.body(13)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),
                    Row(
                      children: [
                        Expanded(
                          child: GlassButton(
                            label: 'Preview topic',
                            onPressed: () {
                              Navigator.pop(ctx);
                              launchYoutubeSession(ctx, item.youtubeUrl, item.title);
                            },
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: GlassButton(
                            label: isReminded ? 'Reminder set' : 'Remind me',
                            icon: isReminded
                                ? Icons.notifications_active_rounded
                                : Icons.notifications_none_rounded,
                            tinted: true,
                            onPressed: () {
                              onToggleReminder();
                              Navigator.pop(ctx);
                            },
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    },
  );
}
