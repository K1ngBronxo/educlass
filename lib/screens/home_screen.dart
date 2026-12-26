import 'package:material_ui/material_ui.dart';

import '../data/ghana_shs_data.dart';
import '../models/study_models.dart';
import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import '../widgets/prep_widgets.dart';
import 'pdf_reader_screen.dart';
import 'quiz_room_screen.dart';
import 'settings_screen.dart';

class HomeScreen extends StatelessWidget {
  final AppState state;

  const HomeScreen({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final profile = state.profile;
    final liveCount = GhanaShsData.liveClasses.length;
    final todayAssigned = GhanaShsData.assignedClasses
        .where((c) => c.scheduledDay == 'Today')
        .length;
    final completedCount = state.completedDailyTopics.length;
    final totalTopics = GhanaShsData.dailyTopics.length;

    return CustomScrollView(
      physics: const BouncingScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(
          child: SafeArea(
            bottom: false,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Quiet editorial top bar: EDUCLASS wordmark + school chip + Settings
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                  child: Row(
                    children: [
                      Text(
                        'EDUCLASS',
                        style: PrepTheme.body(
                          13,
                          weight: FontWeight.w600,
                          letterSpacing: 1.4,
                          color: PrepColors.ink,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Flexible(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: PrepColors.linen,
                            borderRadius: BorderRadius.circular(PrepSpace.rInner),
                            border: Border.all(color: PrepColors.hairline),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 6,
                                height: 6,
                                decoration: const BoxDecoration(
                                  color: PrepColors.sage,
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 6),
                              Flexible(
                                child: Text(
                                  '${profile.school} · ${profile.formLevel}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: PrepTheme.body(
                                    11.5,
                                    weight: FontWeight.w500,
                                    color: PrepColors.inkSecondary,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      GlassSurface(
                        radius: 12,
                        blurSigma: 12,
                        padding: EdgeInsets.zero,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(12),
                          onTap: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => SettingsScreen(state: state),
                              ),
                            );
                          },
                          child: const Padding(
                            padding: EdgeInsets.all(9),
                            child: Icon(Icons.tune_rounded, size: 19, color: PrepColors.ink),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                // Hero Welcome Banner — exact #F6F2E9 canvas + Liquid Glass action buttons
                _HeroWelcomeBanner(
                  greeting: state.greetingTimeLabel,
                  studentName: profile.name,
                  statusLine: '$liveCount live classes on · $todayAssigned assigned today',
                  onOpenNotebook: () => state.setTab(2),
                  onJoinLiveQuiz: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => QuizRoomScreen(
                          room: GhanaShsData.quizRooms.first,
                          state: state,
                        ),
                      ),
                    );
                  },
                ),

                const SizedBox(height: PrepSpace.s24),

                // Quick Desk Shortcuts with custom sliced gouache icons
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: PrepSpace.s16),
                  child: Row(
                    children: [
                      Expanded(
                        child: _QuickIconTile(
                          iconName: 'tutorials',
                          label: 'Tutorials',
                          sublabel: 'YouTube',
                          onTap: () => state.jumpToClasses(2),
                        ),
                      ),
                      const SizedBox(width: PrepSpace.s8),
                      Expanded(
                        child: _QuickIconTile(
                          iconName: 'notebook',
                          label: 'PDFs',
                          sublabel: '${state.allPdfs.length} packs',
                          onTap: () => state.jumpToLibrary(0),
                        ),
                      ),
                      const SizedBox(width: PrepSpace.s8),
                      Expanded(
                        child: _QuickIconTile(
                          iconName: 'groups',
                          label: 'Friends',
                          sublabel: 'Find peers',
                          onTap: () => state.jumpToCommunity(1),
                        ),
                      ),
                      const SizedBox(width: PrepSpace.s8),
                      Expanded(
                        child: _QuickIconTile(
                          iconName: 'news',
                          label: 'Edu News',
                          sublabel: 'GH desk',
                          onTap: () => state.jumpToCommunity(2),
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: PrepSpace.s24),

                // Today's Study Topics
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: PrepSpace.s16),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Topics to learn today',
                          style: PrepTheme.display(20, weight: FontWeight.w500),
                        ),
                      ),
                      Text(
                        '$completedCount/$totalTopics done',
                        style: PrepTheme.mono(12, color: PrepColors.terracotta),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: PrepSpace.s12),
                SizedBox(
                  height: 168,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    physics: const BouncingScrollPhysics(),
                    padding: const EdgeInsets.symmetric(horizontal: PrepSpace.s16),
                    itemCount: GhanaShsData.dailyTopics.length,
                    separatorBuilder: (_, _) => const SizedBox(width: PrepSpace.s12),
                    itemBuilder: (context, index) {
                      final topic = GhanaShsData.dailyTopics[index];
                      final done = state.completedDailyTopics.contains(topic.id);
                      return _DailyTopicCard(
                        topic: topic,
                        done: done,
                        onToggleDone: () => state.toggleDailyTopic(topic.id),
                        onOpenYoutube: () => launchYoutubeSession(
                          context,
                          topic.youtubeUrl,
                          topic.title,
                        ),
                        onOpenPdf: () {
                          final doc = state.allPdfs.firstWhere(
                            (d) => d.id == topic.relatedPdfId,
                            orElse: () => state.allPdfs.first,
                          );
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => PdfReaderScreen(doc: doc, state: state),
                            ),
                          );
                        },
                      );
                    },
                  ),
                ),

                const SizedBox(height: PrepSpace.s24),

                // Live Classes Strip
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: PrepSpace.s16),
                  child: SectionHeader(
                    title: 'Live classes now',
                    actionLabel: 'See all',
                    onAction: () => state.jumpToClasses(0),
                  ),
                ),
                const SizedBox(height: PrepSpace.s12),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: PrepSpace.s16),
                  child: Column(
                    children: GhanaShsData.liveClasses.take(3).map((session) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: PrepSpace.s12),
                        child: _CompactLiveClassCard(
                          session: session,
                          onTap: () => showLiveClassSheet(
                            context,
                            session: session,
                            onAskAi: () {
                              final doc = state.allPdfs.firstWhere(
                                (p) => p.id == session.relatedPdfId,
                                orElse: () => state.allPdfs.first,
                              );
                              state.openPdfInAiStudio(
                                doc,
                                initialPrompt: 'Summarize key WASSCE points for ${session.title}',
                              );
                            },
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: PrepSpace.s12),

                // Live Quiz Spotlight inside a frosted Liquid Glass Card
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: PrepSpace.s16),
                  child: GestureDetector(
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => QuizRoomScreen(
                            room: GhanaShsData.quizRooms.first,
                            state: state,
                          ),
                        ),
                      );
                    },
                    child: GlassSurface(
                      radius: PrepSpace.rCard,
                      tint: PrepColors.sand.withValues(alpha: 0.72),
                      elevated: true,
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const LiveBadge(label: 'Live quiz room'),
                                const SizedBox(height: 8),
                                Text(
                                  'WASSCE Core Maths sprint',
                                  style: PrepTheme.display(19, weight: FontWeight.w500),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '48 SHS students competing on Circle Theorems and Mensuration.',
                                  style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                                ),
                                const SizedBox(height: 12),
                                Row(
                                  children: [
                                    Text(
                                      'Join quiz',
                                      style: PrepTheme.body(
                                        13,
                                        weight: FontWeight.w600,
                                        color: PrepColors.terracotta,
                                      ),
                                    ),
                                    const SizedBox(width: 4),
                                    const Icon(
                                      Icons.arrow_forward_rounded,
                                      size: 16,
                                      color: PrepColors.terracotta,
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Image.asset(
                            'assets/images/quiz_spot.png',
                            width: 92,
                            height: 92,
                            fit: BoxFit.contain,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                const SizedBox(height: PrepSpace.s24),

                // Edu News GH Compact Gazette Digest
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: PrepSpace.s16),
                  child: SectionHeader(
                    title: 'Edu News GH',
                    actionLabel: 'All bulletins',
                    onAction: () => state.jumpToCommunity(2),
                  ),
                ),
                const SizedBox(height: PrepSpace.s12),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: PrepSpace.s16),
                  child: Column(
                    children: GhanaShsData.eduNewsArticles.take(2).map((article) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: PrepSpace.s12),
                        child: TactileCard(
                          onTap: () => state.jumpToCommunity(2),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: article.isUrgent
                                          ? PrepColors.crimsonLiveSoft
                                          : PrepColors.sand,
                                      borderRadius: BorderRadius.circular(PrepSpace.rInner),
                                    ),
                                    child: Text(
                                      article.category,
                                      style: PrepTheme.body(
                                        11,
                                        weight: FontWeight.w600,
                                        color: article.isUrgent
                                            ? PrepColors.crimsonLive
                                            : PrepColors.inkSecondary,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      '${article.source} · ${article.publishedAgo}',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: PrepTheme.mono(11, color: PrepColors.inkMuted),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Text(
                                article.headline,
                                style: PrepTheme.body(14, weight: FontWeight.w600),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                article.summary,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 108),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _HeroWelcomeBanner extends StatelessWidget {
  final String greeting;
  final String studentName;
  final String statusLine;
  final VoidCallback onOpenNotebook;
  final VoidCallback onJoinLiveQuiz;

  const _HeroWelcomeBanner({
    required this.greeting,
    required this.studentName,
    required this.statusLine,
    required this.onOpenNotebook,
    required this.onJoinLiveQuiz,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      color: PrepColors.paper,
      child: Stack(
        children: [
          Positioned(
            right: -18,
            top: -4,
            bottom: 34,
            width: 222,
            child: ShaderMask(
              shaderCallback: (bounds) => const LinearGradient(
                begin: Alignment.centerLeft,
                end: Alignment.centerRight,
                colors: [Colors.transparent, Colors.black, Colors.black],
                stops: [0.0, 0.28, 1.0],
              ).createShader(bounds),
              blendMode: BlendMode.dstIn,
              child: Image.asset(
                'assets/images/hero_desk.jpg',
                fit: BoxFit.cover,
                alignment: Alignment.centerRight,
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  greeting,
                  style: PrepTheme.body(
                    12,
                    weight: FontWeight.w600,
                    color: PrepColors.terracotta,
                  ),
                ),
                const SizedBox(height: 4),
                FractionallySizedBox(
                  widthFactor: 0.62,
                  child: Text(
                    'Welcome,\n$studentName',
                    style: PrepTheme.display(30, weight: FontWeight.w500, height: 1.08),
                  ),
                ),
                const SizedBox(height: 8),
                FractionallySizedBox(
                  widthFactor: 0.58,
                  child: Text(
                    statusLine,
                    style: PrepTheme.body(13, color: PrepColors.inkSecondary, height: 1.4),
                  ),
                ),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    GlassButton(
                      label: 'AI Notebook',
                      icon: Icons.auto_stories_rounded,
                      tinted: true,
                      compact: true,
                      onPressed: onOpenNotebook,
                    ),
                    GlassButton(
                      label: 'Live quiz',
                      compact: true,
                      onPressed: onJoinLiveQuiz,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickIconTile extends StatelessWidget {
  final String iconName;
  final String label;
  final String sublabel;
  final VoidCallback onTap;

  const _QuickIconTile({
    required this.iconName,
    required this.label,
    required this.sublabel,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return TactileCard(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
      radius: 14,
      onTap: onTap,
      child: Column(
        children: [
          GouacheIcon(iconName, size: 34),
          const SizedBox(height: 8),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: PrepTheme.body(12, weight: FontWeight.w600),
          ),
          const SizedBox(height: 2),
          Text(
            sublabel,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: PrepTheme.body(10.5, color: PrepColors.inkMuted),
          ),
        ],
      ),
    );
  }
}

class _DailyTopicCard extends StatelessWidget {
  final DailyTopicItem topic;
  final bool done;
  final VoidCallback onToggleDone;
  final VoidCallback onOpenYoutube;
  final VoidCallback onOpenPdf;

  const _DailyTopicCard({
    required this.topic,
    required this.done,
    required this.onToggleDone,
    required this.onOpenYoutube,
    required this.onOpenPdf,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 248,
      child: TactileCard(
        padding: const EdgeInsets.all(14),
        color: done ? PrepColors.sageSoft : PrepColors.linen,
        borderColor: done ? const Color(0xFFB7CFC4) : PrepColors.hairline,
        onTap: onOpenPdf,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                SubjectPill(topic.subjectId, compact: true),
                const Spacer(),
                GestureDetector(
                  onTap: onToggleDone,
                  child: Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      color: done ? PrepColors.sage : Colors.transparent,
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: done ? PrepColors.sage : PrepColors.hairlineStrong,
                        width: 1.4,
                      ),
                    ),
                    child: done
                        ? const Icon(Icons.check_rounded, size: 15, color: PrepColors.linen)
                        : null,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text(
              topic.title,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: PrepTheme.body(14, weight: FontWeight.w600, height: 1.25),
            ),
            const SizedBox(height: 4),
            Text(
              topic.focusCue,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: PrepTheme.body(12, color: PrepColors.inkSecondary, height: 1.3),
            ),
            const Spacer(),
            Row(
              children: [
                Text(
                  topic.estimatedMinutes,
                  style: PrepTheme.mono(11, color: PrepColors.inkMuted),
                ),
                const Spacer(),
                GestureDetector(
                  onTap: onOpenYoutube,
                  child: Row(
                    children: [
                      const Icon(Icons.play_circle_outline_rounded, size: 16, color: PrepColors.terracotta),
                      const SizedBox(width: 4),
                      Text(
                        'Watch',
                        style: PrepTheme.body(12, weight: FontWeight.w600, color: PrepColors.terracotta),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _CompactLiveClassCard extends StatelessWidget {
  final LiveClassSession session;
  final VoidCallback onTap;

  const _CompactLiveClassCard({required this.session, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return TactileCard(
      padding: const EdgeInsets.all(12),
      onTap: onTap,
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: SizedBox(
              width: 82,
              height: 66,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Image.asset('assets/images/classes_cover.jpg', fit: BoxFit.cover),
                  Image.network(
                    session.thumbnailUrl,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) => const SizedBox.shrink(),
                  ),
                  Container(color: const Color(0x2E1C1B19)),
                  Center(
                    child: ClipOval(
                      child: BackdropFilter(
                        filter: const ColorFilter.mode(Colors.transparent, BlendMode.dst),
                        child: Container(
                          width: 28,
                          height: 28,
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.90),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
                            Icons.play_arrow_rounded,
                            size: 18,
                            color: PrepColors.terracotta,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const LiveBadge(),
                    const SizedBox(width: 6),
                    SubjectPill(session.subjectId, compact: true),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        '${session.watchingCount} live',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.end,
                        style: PrepTheme.mono(11, color: PrepColors.inkMuted),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  session.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: PrepTheme.body(14, weight: FontWeight.w600),
                ),
                const SizedBox(height: 2),
                Text(
                  session.channelName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
