import 'dart:async';
import 'package:material_ui/material_ui.dart';

import '../models/study_models.dart';
import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import '../widgets/prep_widgets.dart';

class QuizRoomScreen extends StatefulWidget {
  final QuizRoom room;
  final AppState state;

  const QuizRoomScreen({super.key, required this.room, required this.state});

  @override
  State<QuizRoomScreen> createState() => _QuizRoomScreenState();
}

class _QuizRoomScreenState extends State<QuizRoomScreen> {
  int _currentIndex = 0;
  int? _selectedOption;
  bool _answered = false;
  int _score = 0;
  bool _finished = false;
  late int _secondsLeft;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _startQuestionTimer();
  }

  void _startQuestionTimer() {
    _timer?.cancel();
    _secondsLeft = widget.room.secondsPerQuestion;
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) {
        t.cancel();
        return;
      }
      if (_answered || _finished) {
        t.cancel();
        return;
      }
      if (_secondsLeft <= 1) {
        t.cancel();
        setState(() {
          _secondsLeft = 0;
          _answered = true;
        });
      } else {
        setState(() => _secondsLeft--);
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _selectOption(int index) {
    if (_answered) return;
    _timer?.cancel();
    final correct = widget.room.questions[_currentIndex].correctIndex == index;
    setState(() {
      _selectedOption = index;
      _answered = true;
      if (correct) _score++;
    });
  }

  void _nextQuestion() {
    if (_currentIndex + 1 >= widget.room.questions.length) {
      widget.state.recordQuizScore(widget.room.id, _score, widget.room.questions.length);
      setState(() => _finished = true);
      return;
    }
    setState(() {
      _currentIndex++;
      _selectedOption = null;
      _answered = false;
    });
    _startQuestionTimer();
  }

  void _restart() {
    setState(() {
      _currentIndex = 0;
      _selectedOption = null;
      _answered = false;
      _score = 0;
      _finished = false;
    });
    _startQuestionTimer();
  }

  @override
  Widget build(BuildContext context) {
    final questions = widget.room.questions;

    return Scaffold(
      backgroundColor: PrepColors.paper,
      appBar: AppBar(
        title: Text(widget.room.title, style: PrepTheme.display(19)),
        actions: [
          if (widget.room.isLiveNow)
            const Padding(
              padding: EdgeInsets.only(right: 16),
              child: Center(child: LiveBadge()),
            ),
        ],
      ),
      body: SafeArea(
        child: _finished ? _buildResultView(questions.length) : _buildQuestionView(questions),
      ),
    );
  }

  Widget _buildQuestionView(List<QuizQuestion> questions) {
    final q = questions[_currentIndex];
    final progress = (_currentIndex + 1) / questions.length;
    final dynamicRank = (widget.room.activePlayers ~/ 3 - _score * 3).clamp(1, widget.room.activePlayers);

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
          child: Column(
            children: [
              Row(
                children: [
                  SubjectPill(widget.room.subjectId, compact: true),
                  const SizedBox(width: 8),
                  Text(
                    'Q${_currentIndex + 1} of ${questions.length}',
                    style: PrepTheme.body(
                      13,
                      weight: FontWeight.w700,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                  const Spacer(),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: _secondsLeft <= 8 ? PrepColors.crimsonLiveSoft : PrepColors.sand,
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.timer_outlined,
                          size: 14,
                          color: _secondsLeft <= 8 ? PrepColors.crimsonLive : PrepColors.ink,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          '${_secondsLeft}s',
                          style: PrepTheme.body(
                            12,
                            weight: FontWeight.w700,
                            color: _secondsLeft <= 8 ? PrepColors.crimsonLive : PrepColors.ink,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              ClipRRect(
                borderRadius: BorderRadius.circular(99),
                child: LinearProgressIndicator(
                  value: progress,
                  minHeight: 6,
                  backgroundColor: PrepColors.parchment,
                  color: PrepColors.terracotta,
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Text(
                    '${widget.room.activePlayers} students in room',
                    style: PrepTheme.body(11, color: PrepColors.inkMuted),
                  ),
                  const Spacer(),
                  Text(
                    'Live Rank #$dynamicRank · Score $_score',
                    style: PrepTheme.body(11, weight: FontWeight.w700, color: PrepColors.sage),
                  ),
                ],
              ),
            ],
          ),
        ),
        Expanded(
          child: SingleChildScrollView(
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    color: PrepColors.linen,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: PrepColors.hairline),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        q.yearTag,
                        style: PrepTheme.body(
                          10,
                          weight: FontWeight.w800,
                          color: PrepColors.terracotta,
                          letterSpacing: 0.7,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        q.prompt,
                        style: PrepTheme.display(20, height: 1.3),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                ...List.generate(q.options.length, (i) {
                  final letter = String.fromCharCode(65 + i);
                  final isSelected = _selectedOption == i;
                  final isCorrect = q.correctIndex == i;

                  Color bg = PrepColors.linen;
                  Color border = PrepColors.hairline;
                  Color badgeBg = PrepColors.sand;
                  Color badgeText = PrepColors.ink;

                  if (_answered) {
                    if (isCorrect) {
                      bg = PrepColors.sageSoft;
                      border = PrepColors.sage;
                      badgeBg = PrepColors.sage;
                      badgeText = PrepColors.linen;
                    } else if (isSelected && !isCorrect) {
                      bg = PrepColors.crimsonLiveSoft;
                      border = PrepColors.crimsonLive;
                      badgeBg = PrepColors.crimsonLive;
                      badgeText = PrepColors.linen;
                    }
                  }

                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: TactileCard(
                      color: bg,
                      borderColor: border,
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                      onTap: () => _selectOption(i),
                      child: Row(
                        children: [
                          Container(
                            width: 30,
                            height: 30,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: badgeBg,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              letter,
                              style: PrepTheme.body(13, weight: FontWeight.w700, color: badgeText),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              q.options[i],
                              style: PrepTheme.body(14, weight: FontWeight.w600),
                            ),
                          ),
                          if (_answered && isCorrect)
                            const Icon(Icons.check_circle_rounded, color: PrepColors.sage, size: 20)
                          else if (_answered && isSelected && !isCorrect)
                            const Icon(Icons.cancel_rounded, color: PrepColors.crimsonLive, size: 20),
                        ],
                      ),
                    ),
                  );
                }),
                if (_answered) ...[
                  const SizedBox(height: 8),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: PrepColors.sand,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: PrepColors.hairlineStrong),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _selectedOption == q.correctIndex
                              ? 'Correct · WAEC Marking Note'
                              : 'Worked Solution',
                          style: PrepTheme.body(
                            12,
                            weight: FontWeight.w800,
                            color: _selectedOption == q.correctIndex
                                ? PrepColors.sage
                                : PrepColors.terracotta,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(q.explanation, style: PrepTheme.body(13)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: _nextQuestion,
                      child: Text(
                        _currentIndex + 1 >= questions.length
                            ? 'See Final Score'
                            : 'Next Question',
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildResultView(int total) {
    final pct = total == 0 ? 0 : ((_score / total) * 100).round();
    final verdict = pct >= 75
        ? 'Distinction Form — WASSCE Ready'
        : pct >= 50
            ? 'Solid Progress — Review Missed Steps'
            : 'Good Warm-Up — Open the PDF Pack';

    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            Image.asset('assets/images/quiz_spot.png', width: 148, height: 148),
            const SizedBox(height: 12),
            SubjectPill(widget.room.subjectId),
            const SizedBox(height: 12),
            Text(
              '$_score / $total ($pct%)',
              style: PrepTheme.display(34, weight: FontWeight.w700),
            ),
            const SizedBox(height: 6),
            Text(
              verdict,
              style: PrepTheme.body(15, weight: FontWeight.w600, color: PrepColors.sage),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              'Completed ${widget.room.title} with ${widget.room.activePlayers} Ghanaian SHS students.',
              style: PrepTheme.body(13, color: PrepColors.inkSecondary),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: _restart,
                    child: const Text('Retake Quiz'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: FilledButton(
                    onPressed: () => Navigator.of(context).pop(),
                    child: const Text('Back to Quizzes'),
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
