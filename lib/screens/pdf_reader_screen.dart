import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

import '../models/study_models.dart';
import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import '../widgets/prep_widgets.dart';

class PdfReaderScreen extends StatefulWidget {
  final StudyPdfDoc doc;
  final AppState state;

  const PdfReaderScreen({super.key, required this.doc, required this.state});

  @override
  State<PdfReaderScreen> createState() => _PdfReaderScreenState();
}

class _PdfReaderScreenState extends State<PdfReaderScreen> {
  int _pageIndex = 0;
  double _fontScale = 1.0;
  bool _savingPdf = false;

  Future<void> _exportBundledPdf() async {
    setState(() => _savingPdf = true);
    if (!widget.state.downloadedPdfIds.contains(widget.doc.id)) {
      widget.state.toggleDownloadPdf(widget.doc.id);
    }

    String message = 'Saved "${widget.doc.title}" for offline study';
    if (!kIsWeb && widget.doc.assetPath.isNotEmpty) {
      try {
        final data = await rootBundle.load(widget.doc.assetPath);
        final dir = await getApplicationDocumentsDirectory();
        final fileName = widget.doc.assetPath.split('/').last;
        final outFile = File('${dir.path}/$fileName');
        await outFile.writeAsBytes(data.buffer.asUint8List(), flush: true);
        message = 'Saved $fileName (${(data.lengthInBytes / 1024).ceil()} KB) to device';
      } catch (_) {}
    }

    if (mounted) {
      setState(() => _savingPdf = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
    }
  }

  void _showFlashcardsSheet() {
    if (widget.doc.flashcards.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Ask AI Studio to generate custom flashcards from this note!')),
      );
      return;
    }

    showModalBottomSheet<void>(
      context: context,
      backgroundColor: PrepColors.linen,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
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
                Text('Quick Recall Cards', style: PrepTheme.display(20)),
                const SizedBox(height: 12),
                ...widget.doc.flashcards.map(
                  (fc) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Container(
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
                          Text(fc.prompt, style: PrepTheme.body(13, weight: FontWeight.w700)),
                          const SizedBox(height: 6),
                          Text(fc.answer, style: PrepTheme.body(13, color: PrepColors.sage)),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final doc = widget.doc;
    final section = doc.sections[_pageIndex.clamp(0, doc.sections.length - 1)];
    final isSaved = widget.state.downloadedPdfIds.contains(doc.id);

    return Scaffold(
      backgroundColor: PrepColors.paper,
      appBar: AppBar(
        title: Text(doc.title, style: PrepTheme.display(18)),
        actions: [
          IconButton(
            tooltip: 'Decrease text size',
            icon: const Icon(Icons.text_decrease_rounded, size: 20),
            onPressed: () => setState(() => _fontScale = (_fontScale - 0.1).clamp(0.85, 1.35)),
          ),
          IconButton(
            tooltip: 'Increase text size',
            icon: const Icon(Icons.text_increase_rounded, size: 20),
            onPressed: () => setState(() => _fontScale = (_fontScale + 0.1).clamp(0.85, 1.35)),
          ),
          IconButton(
            tooltip: isSaved ? 'Saved offline' : 'Download PDF',
            icon: Icon(
              isSaved ? Icons.download_done_rounded : Icons.download_rounded,
              color: isSaved ? PrepColors.sage : PrepColors.ink,
            ),
            onPressed: _savingPdf ? null : _exportBundledPdf,
          ),
        ],
      ),
      body: Column(
        children: [
          // Editorial PDF sheet header bar
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            color: PrepColors.sand,
            child: Row(
              children: [
                SubjectPill(doc.subjectId, compact: true),
                const SizedBox(width: 8),
                Text(
                  '${doc.wassceTag} · ${doc.fileSizeLabel}',
                  style: PrepTheme.body(12, color: PrepColors.inkSecondary, weight: FontWeight.w600),
                ),
                const Spacer(),
                Text(
                  'Page ${_pageIndex + 1} / ${doc.sections.length}',
                  style: PrepTheme.body(
                    12,
                    weight: FontWeight.w700,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ],
            ),
          ),

          // Simulated ruled-paper WASSCE PDF page
          Expanded(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.all(16),
              child: Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  color: PrepColors.linen,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: PrepColors.hairlineStrong),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x0D1F1D1A),
                      blurRadius: 16,
                      offset: Offset(0, 6),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Terracotta rule top accent (matches real generated PDFs)
                    Container(
                      height: 5,
                      decoration: const BoxDecoration(
                        color: PrepColors.terracotta,
                        borderRadius: BorderRadius.vertical(top: Radius.circular(15)),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'EDUCLASS GH · Section ${_pageIndex + 1}',
                            style: PrepTheme.body(
                              10,
                              weight: FontWeight.w800,
                              color: PrepColors.terracotta,
                              letterSpacing: 1.0,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            section.heading,
                            style: PrepTheme.display(22 * _fontScale),
                          ),
                          const SizedBox(height: 16),
                          ...section.paragraphs.map(
                            (p) => Padding(
                              padding: const EdgeInsets.only(bottom: 12),
                              child: Text(
                                p,
                                style: PrepTheme.body(14.5 * _fontScale, height: 1.55),
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: PrepColors.paper,
                              borderRadius: BorderRadius.circular(12),
                              border: const Border(
                                left: BorderSide(color: PrepColors.sage, width: 3),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Worked WASSCE example',
                                  style: PrepTheme.body(
                                    10,
                                    weight: FontWeight.w800,
                                    color: PrepColors.sage,
                                    letterSpacing: 0.7,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  section.workedExample,
                                  style: PrepTheme.body(13.5 * _fontScale, height: 1.5),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Bottom page navigation + NotebookLM AI launch bar
          SafeArea(
            top: false,
            child: Container(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
              decoration: const BoxDecoration(
                color: PrepColors.linen,
                border: Border(top: BorderSide(color: PrepColors.hairline)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (doc.sections.length > 1)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Row(
                        children: [
                          OutlinedButton.icon(
                            onPressed: _pageIndex > 0 ? () => setState(() => _pageIndex--) : null,
                            icon: const Icon(Icons.chevron_left_rounded, size: 18),
                            label: const Text('Prev'),
                          ),
                          const Spacer(),
                          OutlinedButton.icon(
                            onPressed: _showFlashcardsSheet,
                            icon: const Icon(Icons.style_outlined, size: 16),
                            label: const Text('Flashcards'),
                          ),
                          const Spacer(),
                          OutlinedButton.icon(
                            onPressed: _pageIndex < doc.sections.length - 1
                                ? () => setState(() => _pageIndex++)
                                : null,
                            icon: const Icon(Icons.chevron_right_rounded, size: 18),
                            label: const Text('Next'),
                          ),
                        ],
                      ),
                    ),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      onPressed: () {
                        Navigator.of(context).pop();
                        widget.state.openPdfInAiStudio(
                          doc,
                          initialPrompt: 'Explain the key points and worked example in ${doc.title}',
                        );
                      },
                      icon: const Icon(Icons.auto_stories_rounded, size: 18),
                      label: const Text('Study this PDF in AI Studio'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
