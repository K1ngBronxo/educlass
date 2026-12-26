import 'package:material_ui/material_ui.dart';

import '../data/ghana_shs_data.dart';
import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import '../widgets/prep_widgets.dart';
import 'pdf_reader_screen.dart';

class ClassesScreen extends StatefulWidget {
  final AppState state;

  const ClassesScreen({super.key, required this.state});

  @override
  State<ClassesScreen> createState() => _ClassesScreenState();
}

class _ClassesScreenState extends State<ClassesScreen> {
  String _selectedSubject = 'all';

  @override
  Widget build(BuildContext context) {
    final subTab = widget.state.classesSubTab;

    return SafeArea(
      bottom: false,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
            child: Row(
              children: [
                const GouacheIcon('classes', size: 34),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Classes & Tutorials', style: PrepTheme.display(23)),
                      Text(
                        'Live YouTube lessons, teacher schedules & short clips',
                        style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: SpringSegmentedControl(
              labels: const ['Live Now', 'Assigned', 'Tutorials'],
              selectedIndex: subTab,
              onChanged: widget.state.setClassesSubTab,
            ),
          ),
          const SizedBox(height: 12),
          if (subTab != 1) _buildSubjectFilterRow(),
          Expanded(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              child: switch (subTab) {
                0 => _buildLiveNowList(context),
                1 => _buildAssignedList(context),
                _ => _buildTutorialsList(context),
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSubjectFilterRow() {
    final chips = [('all', 'All Subjects'), ...GhanaShsData.subjects.map((s) => (s.id, s.label))];
    return SizedBox(
      height: 44,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 2, 16, 8),
        itemCount: chips.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final (id, label) = chips[index];
          final active = _selectedSubject == id;
          return GestureDetector(
            onTap: () => setState(() => _selectedSubject = id),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: active ? PrepColors.ink : PrepColors.linen,
                borderRadius: BorderRadius.circular(99),
                border: Border.all(
                  color: active ? PrepColors.ink : PrepColors.hairline,
                ),
              ),
              child: Center(
                child: Text(
                  label,
                  style: PrepTheme.body(
                    12,
                    weight: FontWeight.w600,
                    color: active ? PrepColors.linen : PrepColors.inkSecondary,
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildLiveNowList(BuildContext context) {
    final items = _selectedSubject == 'all'
        ? GhanaShsData.liveClasses
        : GhanaShsData.liveClasses.where((c) => c.subjectId == _selectedSubject).toList();

    return ListView.builder(
      key: const ValueKey('live_list'),
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 108),
      itemCount: items.length + 1,
      itemBuilder: (context, index) {
        if (index == 0) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: PrepColors.sand,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: PrepColors.hairline),
              ),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(10),
                    child: Image.asset(
                      'assets/images/classes_cover.jpg',
                      width: 68,
                      height: 52,
                      fit: BoxFit.cover,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Beta YouTube Teaching Feed',
                          style: PrepTheme.body(13, weight: FontWeight.w700),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Curated Khan Academy, Organic Chemistry Tutor & WAEC sessions while live classrooms roll out.',
                          style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          );
        }

        final session = items[index - 1];
        return Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: TactileCard(
            padding: EdgeInsets.zero,
            onTap: () => showLiveClassSheet(
              context,
              session: session,
              onAskAi: () {
                final doc = widget.state.allPdfs.firstWhere(
                  (p) => p.id == session.relatedPdfId,
                  orElse: () => widget.state.allPdfs.first,
                );
                widget.state.openPdfInAiStudio(
                  doc,
                  initialPrompt: 'Walk me through the main WASSCE ideas from ${session.title}',
                );
              },
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(15)),
                  child: AspectRatio(
                    aspectRatio: 16 / 8.5,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        Image.asset('assets/images/classes_cover.jpg', fit: BoxFit.cover),
                        Image.network(
                          session.thumbnailUrl,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => const SizedBox.shrink(),
                        ),
                        Container(color: const Color(0x381F1D1A)),
                        Positioned(
                          top: 10,
                          left: 10,
                          child: Row(
                            children: [
                              const GlassOverlayBadge('Live session', isLive: true),
                              const SizedBox(width: 6),
                              GlassOverlayBadge('${session.watchingCount} watching'),
                            ],
                          ),
                        ),
                        Center(
                          child: GlassSurface(
                            radius: 99,
                            blurSigma: 14,
                            padding: const EdgeInsets.all(10),
                            tint: const Color(0xDCFDFCF9),
                            child: const Icon(
                              Icons.play_arrow_rounded,
                              color: PrepColors.terracotta,
                              size: 26,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          SubjectPill(session.subjectId, compact: true),
                          const Spacer(),
                          Text(
                            session.durationLabel,
                            style: PrepTheme.body(11, color: PrepColors.inkMuted, weight: FontWeight.w600),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        session.title,
                        style: PrepTheme.body(15, weight: FontWeight.w700),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${session.teacherName} · ${session.channelName}',
                        style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildAssignedList(BuildContext context) {
    final assigned = GhanaShsData.assignedClasses;
    return ListView.builder(
      key: const ValueKey('assigned_list'),
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 108),
      itemCount: assigned.length,
      itemBuilder: (context, index) {
        final item = assigned[index];
        final isReminded = widget.state.remindedAssignedIds.contains(item.id);
        return Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: TactileCard(
            onTap: () {
              if (item.isOnlineNow) {
                launchYoutubeSession(context, item.youtubeUrl, item.title);
              } else {
                showWaitingClassSheet(
                  context,
                  item: item,
                  isReminded: isReminded,
                  onToggleReminder: () => widget.state.toggleAssignedReminder(item.id),
                );
              }
            },
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    SubjectPill(item.subjectId, compact: true),
                    const SizedBox(width: 8),
                    if (item.isOnlineNow)
                      const LiveBadge(label: 'Teacher online')
                    else
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: PrepColors.sand,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          item.countdownLabel,
                          style: PrepTheme.body(11, weight: FontWeight.w600, color: PrepColors.inkSecondary),
                        ),
                      ),
                    const Spacer(),
                    Text(
                      item.scheduledDay,
                      style: PrepTheme.body(12, weight: FontWeight.w700, color: PrepColors.ink),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(item.title, style: PrepTheme.body(15, weight: FontWeight.w700)),
                const SizedBox(height: 4),
                Text(
                  '${item.teacherName} · ${item.groupName} · ${item.scheduledTime}',
                  style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                ),
                const SizedBox(height: 10),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: PrepColors.paper,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    item.prepNote,
                    style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: item.isOnlineNow
                          ? FilledButton.icon(
                              onPressed: () => launchYoutubeSession(
                                context,
                                item.youtubeUrl,
                                item.title,
                              ),
                              icon: const Icon(Icons.videocam_outlined, size: 18),
                              label: const Text('Join Assigned Class'),
                            )
                          : OutlinedButton.icon(
                              onPressed: () => showWaitingClassSheet(
                                context,
                                item: item,
                                isReminded: isReminded,
                                onToggleReminder: () => widget.state.toggleAssignedReminder(item.id),
                              ),
                              icon: Icon(
                                isReminded
                                    ? Icons.notifications_active_rounded
                                    : Icons.schedule_rounded,
                                size: 17,
                                color: isReminded ? PrepColors.sage : PrepColors.inkSecondary,
                              ),
                              label: Text(
                                isReminded
                                    ? 'Reminder set · Not started yet'
                                    : 'Class not started · Check details',
                              ),
                            ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildTutorialsList(BuildContext context) {
    final items = _selectedSubject == 'all'
        ? GhanaShsData.shortTutorials
        : GhanaShsData.shortTutorials.where((t) => t.subjectId == _selectedSubject).toList();

    return ListView.builder(
      key: const ValueKey('tutorials_list'),
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 108),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final tut = items[index];
        return Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: TactileCard(
            padding: const EdgeInsets.all(12),
            onTap: () => launchYoutubeSession(context, tut.youtubeUrl, tut.topic),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: SizedBox(
                    width: 108,
                    height: 76,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        Container(
                          color: PrepColors.sand,
                          alignment: Alignment.center,
                          child: const GouacheIcon('tutorials', size: 42),
                        ),
                        Image.network(
                          tut.thumbnailUrl,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => const SizedBox.shrink(),
                        ),
                        Positioned(
                          right: 6,
                          bottom: 6,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: const Color(0xDD1F1D1A),
                              borderRadius: BorderRadius.circular(5),
                            ),
                            child: Text(
                              tut.duration,
                              style: PrepTheme.body(10, color: PrepColors.linen, weight: FontWeight.w700),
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
                          SubjectPill(tut.subjectId, compact: true),
                          const Spacer(),
                          const Icon(Icons.open_in_new_rounded, size: 15, color: PrepColors.terracotta),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        tut.topic,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: PrepTheme.body(14, weight: FontWeight.w700, height: 1.25),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        tut.hookLine,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Text(
                            '${tut.creator} · YouTube',
                            style: PrepTheme.body(11, weight: FontWeight.w600, color: PrepColors.inkMuted),
                          ),
                          const Spacer(),
                          GestureDetector(
                            onTap: () {
                              final doc = widget.state.allPdfs.firstWhere(
                                (d) => d.id == tut.relatedPdfId,
                                orElse: () => widget.state.allPdfs.first,
                              );
                              Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => PdfReaderScreen(doc: doc, state: widget.state),
                                ),
                              );
                            },
                            child: Text(
                              'PDF Notes',
                              style: PrepTheme.body(11, weight: FontWeight.w700, color: PrepColors.sage),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
