import 'package:material_ui/material_ui.dart';

import '../data/ghana_shs_data.dart';
import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import '../widgets/prep_widgets.dart';
import 'pdf_reader_screen.dart';
import 'quiz_room_screen.dart';

class LibraryScreen extends StatefulWidget {
  final AppState state;

  const LibraryScreen({super.key, required this.state});

  @override
  State<LibraryScreen> createState() => _LibraryScreenState();
}

class _LibraryScreenState extends State<LibraryScreen> {
  String _selectedSubject = 'all';
  String _searchQuery = '';

  @override
  Widget build(BuildContext context) {
    final subTab = widget.state.librarySubTab;

    return SafeArea(
      bottom: false,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
            child: Row(
              children: [
                GouacheIcon(subTab == 0 ? 'notebook' : 'quiz', size: 34),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Library & Quizzes', style: PrepTheme.display(23)),
                      Text(
                        subTab == 0
                            ? 'Searchable SHS subject PDFs & offline WASSCE packs'
                            : 'Join live quizzes or pick your target WASSCE topic',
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
              labels: const ['PDF Library', 'Live Quizzes'],
              selectedIndex: subTab,
              onChanged: widget.state.setLibrarySubTab,
            ),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              child: subTab == 0 ? _buildPdfLibrary(context) : _buildQuizzesView(context),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSubjectChips() {
    final chips = [('all', 'All'), ...GhanaShsData.subjects.map((s) => (s.id, s.label))];
    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: chips.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final (id, label) = chips[index];
          final active = _selectedSubject == id;
          return GestureDetector(
            onTap: () => setState(() => _selectedSubject = id),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 170),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: active ? PrepColors.ink : PrepColors.linen,
                borderRadius: BorderRadius.circular(99),
                border: Border.all(color: active ? PrepColors.ink : PrepColors.hairline),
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

  Widget _buildPdfLibrary(BuildContext context) {
    final query = _searchQuery.trim().toLowerCase();
    final filtered = widget.state.allPdfs.where((doc) {
      if (_selectedSubject != 'all' && doc.subjectId != _selectedSubject) {
        return false;
      }
      if (query.isEmpty) return true;
      final subjName = GhanaShsData.subjectById(doc.subjectId).label.toLowerCase();
      return doc.title.toLowerCase().contains(query) ||
          doc.subtitle.toLowerCase().contains(query) ||
          subjName.contains(query);
    }).toList();

    return Column(
      key: const ValueKey('pdf_view'),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: TextField(
            onChanged: (v) => setState(() => _searchQuery = v),
            decoration: const InputDecoration(
              hintText: 'Search subject or topic (e.g. Calculus, Biology, Harmattan)...',
              prefixIcon: Icon(Icons.search_rounded, size: 20, color: PrepColors.inkMuted),
              isDense: true,
            ),
          ),
        ),
        const SizedBox(height: 10),
        _buildSubjectChips(),
        const SizedBox(height: 10),
        Expanded(
          child: filtered.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const GouacheIcon('notebook', size: 64),
                      const SizedBox(height: 12),
                      Text('No matching PDF packs found', style: PrepTheme.display(18)),
                      const SizedBox(height: 4),
                      Text(
                        'Try searching Core Maths, Biology, Economics, or CRS.',
                        style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                      ),
                    ],
                  ),
                )
              : ListView.builder(
                  physics: const BouncingScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(16, 2, 16, 108),
                  itemCount: filtered.length,
                  itemBuilder: (context, index) {
                    final doc = filtered[index];
                    final saved = widget.state.downloadedPdfIds.contains(doc.id);
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: TactileCard(
                        onTap: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => PdfReaderScreen(doc: doc, state: widget.state),
                            ),
                          );
                        },
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 50,
                              height: 58,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: PrepColors.sand,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const GouacheIcon('notebook', size: 34),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      SubjectPill(doc.subjectId, compact: true),
                                      const SizedBox(width: 6),
                                      Text(
                                        '${doc.pageCount}p · ${doc.fileSizeLabel}',
                                        style: PrepTheme.body(11, color: PrepColors.inkMuted),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 6),
                                  Text(doc.title, style: PrepTheme.body(15, weight: FontWeight.w700)),
                                  const SizedBox(height: 2),
                                  Text(
                                    doc.subtitle,
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                    style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                                  ),
                                  const SizedBox(height: 10),
                                  Row(
                                    children: [
                                      GestureDetector(
                                        onTap: () {
                                          widget.state.toggleDownloadPdf(doc.id);
                                          ScaffoldMessenger.of(context).showSnackBar(
                                            SnackBar(
                                              content: Text(
                                                saved
                                                    ? 'Removed "${doc.title}" from offline downloads'
                                                    : 'Downloaded "${doc.title}" for offline prep',
                                              ),
                                            ),
                                          );
                                        },
                                        child: Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                          decoration: BoxDecoration(
                                            color: saved ? PrepColors.sageSoft : PrepColors.paper,
                                            borderRadius: BorderRadius.circular(8),
                                            border: Border.all(
                                              color: saved ? const Color(0xFFB5CEC3) : PrepColors.hairline,
                                            ),
                                          ),
                                          child: Row(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              Icon(
                                                saved ? Icons.download_done_rounded : Icons.download_rounded,
                                                size: 14,
                                                color: saved ? PrepColors.sage : PrepColors.ink,
                                              ),
                                              const SizedBox(width: 4),
                                              Text(
                                                saved ? 'Saved Offline' : 'Download PDF',
                                                style: PrepTheme.body(
                                                  11,
                                                  weight: FontWeight.w700,
                                                  color: saved ? PrepColors.sage : PrepColors.ink,
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      GestureDetector(
                                        onTap: () => widget.state.openPdfInAiStudio(
                                          doc,
                                          initialPrompt: 'Summarize ${doc.title} for WASSCE revision',
                                        ),
                                        child: Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                          decoration: BoxDecoration(
                                            color: PrepColors.terracottaSoft,
                                            borderRadius: BorderRadius.circular(8),
                                          ),
                                          child: Text(
                                            'Ask AI',
                                            style: PrepTheme.body(
                                              11,
                                              weight: FontWeight.w700,
                                              color: PrepColors.terracotta,
                                            ),
                                          ),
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
                ),
        ),
      ],
    );
  }

  Widget _buildQuizzesView(BuildContext context) {
    final rooms = _selectedSubject == 'all'
        ? GhanaShsData.quizRooms
        : GhanaShsData.quizRooms.where((r) => r.subjectId == _selectedSubject).toList();

    return Column(
      key: const ValueKey('quizzes_view'),
      children: [
        _buildSubjectChips(),
        const SizedBox(height: 10),
        Expanded(
          child: ListView.builder(
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(16, 2, 16, 108),
            itemCount: rooms.length + 1,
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
                        Image.asset('assets/images/quiz_spot.png', width: 72, height: 72),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Live WASSCE Quiz Rooms', style: PrepTheme.display(18)),
                              const SizedBox(height: 2),
                              Text(
                                'Pick any live room or topic area to practise timed WAEC objectives with worked marking notes.',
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

              final room = rooms[index - 1];
              final best = widget.state.bestQuizScores[room.id];

              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: TactileCard(
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => QuizRoomScreen(room: room, state: widget.state),
                      ),
                    );
                  },
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          if (room.isLiveNow) ...[
                            const LiveBadge(label: 'Live now'),
                            const SizedBox(width: 6),
                          ],
                          SubjectPill(room.subjectId, compact: true),
                          const Spacer(),
                          if (best != null)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: PrepColors.sageSoft,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                'Best $best%',
                                style: PrepTheme.body(11, weight: FontWeight.w700, color: PrepColors.sage),
                              ),
                            )
                          else
                            Text(
                              '${room.questions.length} Qs · ${room.secondsPerQuestion}s',
                              style: PrepTheme.body(11, color: PrepColors.inkMuted, weight: FontWeight.w600),
                            ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Text(room.title, style: PrepTheme.body(16, weight: FontWeight.w700)),
                      const SizedBox(height: 3),
                      Text(room.topicArea, style: PrepTheme.body(13, color: PrepColors.inkSecondary)),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Text(
                            room.hostLabel,
                            style: PrepTheme.body(12, color: PrepColors.inkMuted),
                          ),
                          const Spacer(),
                          Text(
                            room.isLiveNow ? 'Join Room →' : 'Start Drill →',
                            style: PrepTheme.body(
                              13,
                              weight: FontWeight.w700,
                              color: PrepColors.terracotta,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}
