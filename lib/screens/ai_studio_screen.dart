import 'package:material_ui/material_ui.dart';

import '../data/ghana_shs_data.dart';
import '../models/study_models.dart';
import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import '../widgets/prep_widgets.dart';

class AiStudioScreen extends StatefulWidget {
  final AppState state;

  const AiStudioScreen({super.key, required this.state});

  @override
  State<AiStudioScreen> createState() => _AiStudioScreenState();
}

class _AiStudioScreenState extends State<AiStudioScreen> {
  final _controller = TextEditingController();
  final _scrollController = ScrollController();

  @override
  void dispose() {
    _controller.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _submit([String? preset]) async {
    final text = (preset ?? _controller.text).trim();
    if (text.isEmpty) return;
    if (preset == null) _controller.clear();
    await widget.state.sendAiMessage(text);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent + 120,
          duration: const Duration(milliseconds: 280),
          curve: Curves.easeOutCubic,
        );
      }
    });
  }

  void _showAddSourceSheet() {
    final titleCtrl = TextEditingController();
    final bodyCtrl = TextEditingController();
    String selectedSubj = 'emaths';

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: PrepColors.linen,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                14,
                20,
                MediaQuery.of(ctx).viewInsets.bottom + 24,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: PrepColors.hairlineStrong,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text('Add Note to Notebook Sources', style: PrepTheme.display(20)),
                  const SizedBox(height: 4),
                  Text(
                    'Paste class notes or past questions so EduClass AI grounds its answers in them.',
                    style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: titleCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Source title (e.g. Organic Chem Prep Notes)',
                    ),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    initialValue: selectedSubj,
                    decoration: const InputDecoration(labelText: 'SHS Subject'),
                    items: GhanaShsData.subjects
                        .map((s) => DropdownMenuItem(value: s.id, child: Text(s.label)))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setSheetState(() => selectedSubj = v);
                    },
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: bodyCtrl,
                    maxLines: 4,
                    decoration: const InputDecoration(
                      labelText: 'Key formulas, definitions, or notes',
                      alignLabelWithHint: true,
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () {
                        if (titleCtrl.text.trim().isEmpty || bodyCtrl.text.trim().isEmpty) {
                          return;
                        }
                        widget.state.addCustomUserNote(
                          title: titleCtrl.text,
                          subjectId: selectedSubj,
                          body: bodyCtrl.text,
                        );
                        Navigator.pop(ctx);
                      },
                      child: const Text('Add Source to Notebook'),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final activeSources = widget.state.activeSourcePdfs;
    final hasGeminiKey = widget.state.profile.geminiApiKey.isNotEmpty;

    return SafeArea(
      bottom: false,
      child: Column(
        children: [
          // Seamless AI Studio Header Card matched to sampled #EFE8D7 sand canvas
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(18),
              child: Container(
                height: 124,
                decoration: BoxDecoration(
                  color: PrepColors.sand,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: PrepColors.hairline),
                ),
                child: Stack(
                  children: [
                    Positioned(
                      right: 0,
                      top: 0,
                      bottom: 0,
                      width: 175,
                      child: ShaderMask(
                        shaderCallback: (bounds) => const LinearGradient(
                          begin: Alignment.centerLeft,
                          end: Alignment.centerRight,
                          colors: [Colors.transparent, Colors.black, Colors.black],
                          stops: [0.0, 0.35, 1.0],
                        ).createShader(bounds),
                        blendMode: BlendMode.dstIn,
                        child: Image.asset(
                          'assets/images/ai_studio_banner.jpg',
                          fit: BoxFit.cover,
                          alignment: Alignment.centerRight,
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 12, 120, 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Row(
                            children: [
                              Container(
                                width: 7,
                                height: 7,
                                decoration: BoxDecoration(
                                  color: hasGeminiKey ? PrepColors.sage : PrepColors.terracotta,
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 6),
                              Flexible(
                                child: Text(
                                  hasGeminiKey ? 'Gemini Live studio' : 'Notebook studio',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: PrepTheme.body(
                                    11.5,
                                    weight: FontWeight.w600,
                                    color: hasGeminiKey ? PrepColors.sage : PrepColors.terracotta,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text('EduClass AI', style: PrepTheme.display(22, weight: FontWeight.w500)),
                          const SizedBox(height: 2),
                          Text(
                            '${activeSources.length} active · Grounded in PDFs',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Toggleable Notebook Sources Shelf (NotebookLM core)
          SizedBox(
            height: 42,
            child: ListView(
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                GestureDetector(
                  onTap: _showAddSourceSheet,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    margin: const EdgeInsets.only(right: 8),
                    decoration: BoxDecoration(
                      color: PrepColors.terracottaSoft,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFE3B8A6)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.add_rounded, size: 16, color: PrepColors.terracotta),
                        const SizedBox(width: 4),
                        Text(
                          'Add Note',
                          style: PrepTheme.body(12, weight: FontWeight.w700, color: PrepColors.terracotta),
                        ),
                      ],
                    ),
                  ),
                ),
                ...widget.state.allPdfs.map((pdf) {
                  final selected = widget.state.selectedSourcePdfIds.contains(pdf.id);
                  final shortTitle = pdf.title.split('&').first.trim();
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: GestureDetector(
                      onTap: () => widget.state.toggleSourcePdf(pdf.id),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 170),
                        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
                        decoration: BoxDecoration(
                          color: selected ? PrepColors.ink : PrepColors.linen,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: selected ? PrepColors.ink : PrepColors.hairline,
                          ),
                        ),
                        child: Row(
                          children: [
                            Icon(
                              selected ? Icons.check_circle_rounded : Icons.description_outlined,
                              size: 14,
                              color: selected ? PrepColors.linen : PrepColors.inkMuted,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              '${GhanaShsData.subjectById(pdf.subjectId).label} · $shortTitle',
                              style: PrepTheme.body(
                                12,
                                weight: FontWeight.w600,
                                color: selected ? PrepColors.linen : PrepColors.inkSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }),
              ],
            ),
          ),

          const SizedBox(height: 10),

          // Quick Studio Actions (Summarize, Quiz Me, Find Study Buddies, Worked Example)
          SizedBox(
            height: 36,
            child: ListView(
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                _PromptPill(
                  label: 'Summarize sources',
                  onTap: () => _submit('Summarize the key WASSCE takeaways from my selected sources'),
                ),
                _PromptPill(
                  label: 'Quiz me',
                  onTap: () => _submit('Quiz me on my active notebook sources'),
                ),
                _PromptPill(
                  label: 'Find E-Maths buddies',
                  onTap: () => _submit('Find online study buddies for E-Maths and Biology'),
                ),
                _PromptPill(
                  label: 'Circle theorems',
                  onTap: () => _submit('Explain circle theorems and cyclic quadrilateral angles'),
                ),
              ],
            ),
          ),

          const SizedBox(height: 8),

          // Grounded Chat Stream
          Expanded(
            child: ListView.builder(
              controller: _scrollController,
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 6, 16, 16),
              itemCount: widget.state.aiMessages.length + (widget.state.aiThinking ? 1 : 0),
              itemBuilder: (context, index) {
                if (index >= widget.state.aiMessages.length) {
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                        decoration: BoxDecoration(
                          color: PrepColors.linen,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: PrepColors.hairline),
                        ),
                        child: Text(
                          'Reading your notebook sources...',
                          style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                        ),
                      ),
                    ),
                  );
                }
                final msg = widget.state.aiMessages[index];
                return _AiMessageBubble(msg: msg, state: widget.state);
              },
            ),
          ),

          // Composer Bar above bottom nav
          Container(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
            decoration: const BoxDecoration(
              color: PrepColors.paper,
              border: Border(top: BorderSide(color: PrepColors.hairline)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _controller,
                    textInputAction: TextInputAction.send,
                    onSubmitted: (_) => _submit(),
                    decoration: const InputDecoration(
                      hintText: 'Ask your notes, solve pasco, or find friends...',
                      isDense: true,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Material(
                  color: PrepColors.terracotta,
                  borderRadius: BorderRadius.circular(14),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(14),
                    onTap: _submit,
                    child: const Padding(
                      padding: EdgeInsets.all(12),
                      child: Icon(Icons.arrow_upward_rounded, color: PrepColors.linen, size: 20),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _PromptPill extends StatelessWidget {
  final String label;
  final VoidCallback onTap;

  const _PromptPill({required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: OutlinedButton(
        onPressed: onTap,
        style: OutlinedButton.styleFrom(
          backgroundColor: PrepColors.linen,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          minimumSize: Size.zero,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
        ),
        child: Text(label, style: PrepTheme.body(12, weight: FontWeight.w600)),
      ),
    );
  }
}

class _AiMessageBubble extends StatelessWidget {
  final AiChatMessage msg;
  final AppState state;

  const _AiMessageBubble({required this.msg, required this.state});

  @override
  Widget build(BuildContext context) {
    if (msg.isUser) {
      return Padding(
        padding: const EdgeInsets.only(bottom: 12, left: 40),
        child: Align(
          alignment: Alignment.centerRight,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            decoration: const BoxDecoration(
              color: PrepColors.terracotta,
              borderRadius: BorderRadius.only(
                topLeft: Radius.circular(16),
                topRight: Radius.circular(16),
                bottomLeft: Radius.circular(16),
                bottomRight: Radius.circular(4),
              ),
            ),
            child: Text(
              msg.text,
              style: PrepTheme.body(14, color: PrepColors.linen),
            ),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.only(bottom: 14, right: 16),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: PrepColors.linen,
          borderRadius: const BorderRadius.only(
            topLeft: Radius.circular(4),
            topRight: Radius.circular(16),
            bottomLeft: Radius.circular(16),
            bottomRight: Radius.circular(16),
          ),
          border: Border.all(color: PrepColors.hairline),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const GouacheIcon('notebook', size: 20),
                const SizedBox(width: 6),
                Text(
                  'EduClass Tutor',
                  style: PrepTheme.body(12, weight: FontWeight.w600, color: PrepColors.sage),
                ),
                const Spacer(),
                Text(msg.timestamp, style: PrepTheme.mono(10, color: PrepColors.inkMuted)),
              ],
            ),
            const SizedBox(height: 8),
            Text(msg.text, style: PrepTheme.body(14, height: 1.5)),
            if (msg.citations.isNotEmpty) ...[
              const SizedBox(height: 10),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: msg.citations
                    .map(
                      (c) => Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: PrepColors.sand,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          c,
                          style: PrepTheme.body(11, weight: FontWeight.w600, color: PrepColors.inkSecondary),
                        ),
                      ),
                    )
                    .toList(),
              ),
            ],
            if (msg.suggestedYoutubeUrl != null) ...[
              const SizedBox(height: 10),
              TactileCard(
                color: PrepColors.paper,
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                radius: 12,
                onTap: () => launchYoutubeSession(
                  context,
                  msg.suggestedYoutubeUrl!,
                  msg.suggestedYoutubeTitle ?? 'Tutorial',
                ),
                child: Row(
                  children: [
                    const GouacheIcon('tutorials', size: 24),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Watch related tutorial',
                            style: PrepTheme.body(11, weight: FontWeight.w700, color: PrepColors.terracotta),
                          ),
                          Text(
                            msg.suggestedYoutubeTitle ?? 'Open on YouTube',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: PrepTheme.body(12, weight: FontWeight.w600),
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.open_in_new_rounded, size: 16, color: PrepColors.terracotta),
                  ],
                ),
              ),
            ],
            if (msg.suggestedFriends.isNotEmpty) ...[
              const SizedBox(height: 10),
              ...msg.suggestedFriends.map((friend) {
                final added = state.addedFriendIds.contains(friend.id);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: PrepColors.paper,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: PrepColors.hairline),
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 18,
                          backgroundColor: PrepColors.sageSoft,
                          child: Text(
                            friend.initials,
                            style: PrepTheme.body(12, weight: FontWeight.w700, color: PrepColors.sage),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(friend.name, style: PrepTheme.body(13, weight: FontWeight.w700)),
                              Text(
                                '${friend.school} · ${friend.strongSubjects.map((id) => GhanaShsData.subjectById(id).label).join(", ")}',
                                style: PrepTheme.body(11, color: PrepColors.inkSecondary),
                              ),
                            ],
                          ),
                        ),
                        TextButton(
                          onPressed: () => state.toggleFriend(friend.id),
                          style: TextButton.styleFrom(
                            backgroundColor: added ? PrepColors.sageSoft : PrepColors.terracotta,
                            foregroundColor: added ? PrepColors.sage : PrepColors.linen,
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            minimumSize: Size.zero,
                          ),
                          child: Text(
                            added ? 'Added' : 'Connect',
                            style: PrepTheme.body(11, weight: FontWeight.w700, color: added ? PrepColors.sage : PrepColors.linen),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ],
          ],
        ),
      ),
    );
  }
}
