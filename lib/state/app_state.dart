import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../data/ghana_shs_data.dart';
import '../models/study_models.dart';

class AppState extends ChangeNotifier {
  StudentProfile _profile = GhanaShsData.defaultProfile;
  int _activeTabIndex = 0;
  int _classesSubTab = 0; // 0=Live, 1=Assigned, 2=Tutorials
  int _librarySubTab = 0; // 0=PDFs, 1=Quizzes
  int _communitySubTab = 0; // 0=Groups, 1=Friends, 2=Edu News GH

  final Set<String> _completedDailyTopics = {'dt_5'};
  final Set<String> _downloadedPdfIds = {'pdf_emaths', 'pdf_core_maths', 'pdf_biology'};
  final Set<String> _remindedAssignedIds = {'asg_2'};
  final Set<String> _addedFriendIds = {'fr_1', 'fr_6'};
  final Set<String> _bookmarkedNewsIds = {'news_1'};
  final Set<String> _selectedSourcePdfIds = {'pdf_emaths', 'pdf_core_maths'};
  final Map<String, int> _bestQuizScores = {};

  final List<StudyPdfDoc> _userNotes = [];
  late List<StudyGroup> _groups;
  late List<AiChatMessage> _aiMessages;
  bool _aiThinking = false;

  AppState() {
    _groups = List<StudyGroup>.from(GhanaShsData.initialGroups);
    _aiMessages = [
      AiChatMessage(
        id: 'ai_welcome',
        isUser: false,
        text:
            'Your EduClass Notebook is ready with 2 sources loaded (E-Maths Calculus & Core Maths Circles).\n\n'
            'Ask me to break down a WASSCE concept, quiz you from your PDFs, summarize your notes, or even find online SHS study buddies for any subject.',
        citations: const ['E-Maths Calculus · Sec 1', 'Core Maths Circles · Sec 1'],
        timestamp: 'Just now',
      ),
    ];
    _loadPrefs();
  }

  // Getters
  StudentProfile get profile => _profile;
  int get activeTabIndex => _activeTabIndex;
  int get classesSubTab => _classesSubTab;
  int get librarySubTab => _librarySubTab;
  int get communitySubTab => _communitySubTab;
  Set<String> get completedDailyTopics => _completedDailyTopics;
  Set<String> get downloadedPdfIds => _downloadedPdfIds;
  Set<String> get remindedAssignedIds => _remindedAssignedIds;
  Set<String> get addedFriendIds => _addedFriendIds;
  Set<String> get bookmarkedNewsIds => _bookmarkedNewsIds;
  Set<String> get selectedSourcePdfIds => _selectedSourcePdfIds;
  Map<String, int> get bestQuizScores => _bestQuizScores;
  List<StudyPdfDoc> get allPdfs => [..._userNotes, ...GhanaShsData.studyPdfs];
  List<StudyGroup> get groups => _groups;
  List<AiChatMessage> get aiMessages => _aiMessages;
  bool get aiThinking => _aiThinking;

  List<StudyPdfDoc> get activeSourcePdfs =>
      allPdfs.where((p) => _selectedSourcePdfIds.contains(p.id)).toList();

  String get greetingTimeLabel {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  Future<void> _loadPrefs() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final name = prefs.getString('profile_name');
      final school = prefs.getString('profile_school');
      final form = prefs.getString('profile_form');
      final programme = prefs.getString('profile_programme');
      final geminiKey = prefs.getString('gemini_api_key');

      _profile = _profile.copyWith(
        name: name ?? _profile.name,
        school: school ?? _profile.school,
        formLevel: form ?? _profile.formLevel,
        programme: programme ?? _profile.programme,
        geminiApiKey: geminiKey ?? _profile.geminiApiKey,
      );

      final savedDownloads = prefs.getStringList('downloaded_pdfs');
      if (savedDownloads != null) {
        _downloadedPdfIds
          ..clear()
          ..addAll(savedDownloads);
      }
      final savedFriends = prefs.getStringList('added_friends');
      if (savedFriends != null) {
        _addedFriendIds
          ..clear()
          ..addAll(savedFriends);
      }
      final savedTopics = prefs.getStringList('completed_topics');
      if (savedTopics != null) {
        _completedDailyTopics
          ..clear()
          ..addAll(savedTopics);
      }
      final savedReminders = prefs.getStringList('reminded_assigned');
      if (savedReminders != null) {
        _remindedAssignedIds
          ..clear()
          ..addAll(savedReminders);
      }
      final savedNews = prefs.getStringList('bookmarked_news');
      if (savedNews != null) {
        _bookmarkedNewsIds
          ..clear()
          ..addAll(savedNews);
      }
      notifyListeners();
    } catch (_) {
      // Safe fallback in tests or restricted storage environments.
    }
  }

  Future<void> _saveList(String key, Set<String> values) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(key, values.toList());
    } catch (_) {}
  }

  // Navigation helpers
  void setTab(int index) {
    _activeTabIndex = index;
    notifyListeners();
  }

  void jumpToClasses(int subTab) {
    _classesSubTab = subTab;
    _activeTabIndex = 1;
    notifyListeners();
  }

  void jumpToLibrary(int subTab) {
    _librarySubTab = subTab;
    _activeTabIndex = 3;
    notifyListeners();
  }

  void jumpToCommunity(int subTab) {
    _communitySubTab = subTab;
    _activeTabIndex = 4;
    notifyListeners();
  }

  void setClassesSubTab(int subTab) {
    _classesSubTab = subTab;
    notifyListeners();
  }

  void setLibrarySubTab(int subTab) {
    _librarySubTab = subTab;
    notifyListeners();
  }

  void setCommunitySubTab(int subTab) {
    _communitySubTab = subTab;
    notifyListeners();
  }

  // Profile & settings
  Future<void> updateProfile({
    required String name,
    required String school,
    required String formLevel,
    required String programme,
    required String geminiApiKey,
  }) async {
    final cleanName = name.trim().isEmpty ? 'Student' : name.trim();
    _profile = StudentProfile(
      name: cleanName,
      school: school.trim().isEmpty ? 'SHS Ghana' : school.trim(),
      formLevel: formLevel,
      programme: programme,
      geminiApiKey: geminiApiKey.trim(),
    );
    notifyListeners();
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('profile_name', _profile.name);
      await prefs.setString('profile_school', _profile.school);
      await prefs.setString('profile_form', _profile.formLevel);
      await prefs.setString('profile_programme', _profile.programme);
      await prefs.setString('gemini_api_key', _profile.geminiApiKey);
    } catch (_) {}
  }

  // Interactive toggles
  void toggleDailyTopic(String topicId) {
    if (!_completedDailyTopics.remove(topicId)) {
      _completedDailyTopics.add(topicId);
    }
    notifyListeners();
    _saveList('completed_topics', _completedDailyTopics);
  }

  void toggleDownloadPdf(String pdfId) {
    if (!_downloadedPdfIds.remove(pdfId)) {
      _downloadedPdfIds.add(pdfId);
    }
    notifyListeners();
    _saveList('downloaded_pdfs', _downloadedPdfIds);
  }

  void toggleAssignedReminder(String assignedId) {
    if (!_remindedAssignedIds.remove(assignedId)) {
      _remindedAssignedIds.add(assignedId);
    }
    notifyListeners();
    _saveList('reminded_assigned', _remindedAssignedIds);
  }

  void toggleFriend(String friendId) {
    if (!_addedFriendIds.remove(friendId)) {
      _addedFriendIds.add(friendId);
    }
    notifyListeners();
    _saveList('added_friends', _addedFriendIds);
  }

  void toggleNewsBookmark(String newsId) {
    if (!_bookmarkedNewsIds.remove(newsId)) {
      _bookmarkedNewsIds.add(newsId);
    }
    notifyListeners();
    _saveList('bookmarked_news', _bookmarkedNewsIds);
  }

  void recordQuizScore(String quizId, int score, int total) {
    final prev = _bestQuizScores[quizId] ?? -1;
    final pct = total == 0 ? 0 : ((score / total) * 100).round();
    if (pct > prev) {
      _bestQuizScores[quizId] = pct;
      notifyListeners();
    }
  }

  // NotebookLM Sources management
  void toggleSourcePdf(String pdfId) {
    if (_selectedSourcePdfIds.contains(pdfId)) {
      if (_selectedSourcePdfIds.length > 1) {
        _selectedSourcePdfIds.remove(pdfId);
      }
    } else {
      _selectedSourcePdfIds.add(pdfId);
    }
    notifyListeners();
  }

  void openPdfInAiStudio(StudyPdfDoc doc, {String? initialPrompt}) {
    _selectedSourcePdfIds.add(doc.id);
    _activeTabIndex = 2;
    notifyListeners();
    if (initialPrompt != null && initialPrompt.isNotEmpty) {
      sendAiMessage(initialPrompt);
    }
  }

  void addCustomUserNote({
    required String title,
    required String subjectId,
    required String body,
  }) {
    final id = 'user_note_${DateTime.now().millisecondsSinceEpoch}';
    final note = StudyPdfDoc(
      id: id,
      subjectId: subjectId,
      title: title.trim(),
      subtitle: 'Your personal notebook source',
      assetPath: '',
      pageCount: 1,
      fileSizeLabel: 'Note',
      wassceTag: 'My Note',
      isUserNote: true,
      sections: [
        PdfPageSection(
          heading: title.trim(),
          paragraphs: body.trim().split('\n').where((l) => l.trim().isNotEmpty).toList(),
          workedExample: 'Added directly to your EduClass NotebookLM sources.',
        ),
      ],
      flashcards: const [],
    );
    _userNotes.insert(0, note);
    _selectedSourcePdfIds.add(id);
    notifyListeners();
  }

  // Discord-style Study Groups & Sub-Groups
  StudyGroup createStudyGroup({
    required String name,
    required String subjectId,
    required String motto,
    required List<String> subGroupNames,
  }) {
    final nowId = 'grp_${DateTime.now().millisecondsSinceEpoch}';
    final channels = <GroupChannel>[
      GroupChannel(
        id: '${nowId}_general',
        name: 'general',
        description: 'Open group chat where everyone can discuss freely',
        isGeneral: true,
        messages: [
          GroupMessage(
            id: 'msg_${nowId}_0',
            senderName: _profile.name,
            senderSchool: _profile.school,
            text: 'Created $name! Welcome everyone — let’s share notes, past questions, and prep dates here.',
            timestamp: 'Just now',
            isMe: true,
            isAdmin: true,
          ),
        ],
      ),
    ];

    for (var i = 0; i < subGroupNames.length; i++) {
      final clean = subGroupNames[i]
          .trim()
          .toLowerCase()
          .replaceAll(RegExp(r'[^a-z0-9\- ]'), '')
          .replaceAll(' ', '-');
      if (clean.isEmpty) continue;
      final isAnnouncements = clean.contains('announce') || clean.contains('news');
      channels.add(
        GroupChannel(
          id: '${nowId}_sub_$i',
          name: clean,
          description: isAnnouncements
              ? 'Admin-only Edu News & class schedule notices'
              : 'Dedicated sub-group for #$clean discussions',
          isGeneral: false,
          adminOnlyPost: isAnnouncements,
          messages: [
            GroupMessage(
              id: 'msg_${nowId}_sub_$i',
              senderName: _profile.name,
              senderSchool: 'Group Admin',
              text: 'Sub-group #$clean is ready for focused revision.',
              timestamp: 'Just now',
              isMe: true,
              isAdmin: true,
            ),
          ],
        ),
      );
    }

    final group = StudyGroup(
      id: nowId,
      name: name.trim(),
      subjectId: subjectId,
      adminName: _profile.name,
      memberCount: 1 + _addedFriendIds.length,
      motto: motto.trim().isEmpty ? 'SHS revision & past question study group' : motto.trim(),
      isCurrentUserAdmin: true,
      channels: channels,
    );
    _groups = [group, ..._groups];
    notifyListeners();
    return group;
  }

  void addSubGroupChannel({
    required String groupId,
    required String channelName,
    required String description,
    required bool adminOnlyPost,
  }) {
    final slug = channelName
        .trim()
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9\- ]'), '')
        .replaceAll(' ', '-');
    if (slug.isEmpty) return;

    final idx = _groups.indexWhere((g) => g.id == groupId);
    if (idx == -1) return;
    final group = _groups[idx];
    final newChannel = GroupChannel(
      id: 'ch_${DateTime.now().millisecondsSinceEpoch}',
      name: slug,
      description: description.trim().isEmpty ? 'Sub-group channel' : description.trim(),
      isGeneral: false,
      adminOnlyPost: adminOnlyPost,
      messages: [
        GroupMessage(
          id: 'm_${DateTime.now().millisecondsSinceEpoch}',
          senderName: _profile.name,
          senderSchool: 'Group Admin',
          text: 'Opened new sub-group #$slug.',
          timestamp: 'Just now',
          isMe: true,
          isAdmin: true,
        ),
      ],
    );
    _groups[idx] = group.copyWith(channels: [...group.channels, newChannel]);
    notifyListeners();
  }

  void sendGroupMessage({
    required String groupId,
    required String channelId,
    required String text,
  }) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    final gIdx = _groups.indexWhere((g) => g.id == groupId);
    if (gIdx == -1) return;

    final group = _groups[gIdx];
    final updatedChannels = group.channels.map((ch) {
      if (ch.id != channelId) return ch;
      final msg = GroupMessage(
        id: 'm_${DateTime.now().millisecondsSinceEpoch}',
        senderName: _profile.name,
        senderSchool: _profile.school,
        text: trimmed,
        timestamp: 'Just now',
        isMe: true,
        isAdmin: group.isCurrentUserAdmin,
      );
      return ch.copyWith(messages: [...ch.messages, msg]);
    }).toList();

    _groups[gIdx] = group.copyWith(channels: updatedChannels);
    notifyListeners();
  }

  // Upgraded NotebookLM AI Studio Assistant (grounded local engine + optional live Gemini API)
  Future<void> sendAiMessage(String rawPrompt) async {
    final prompt = rawPrompt.trim();
    if (prompt.isEmpty) return;

    _aiMessages.add(
      AiChatMessage(
        id: 'u_${DateTime.now().millisecondsSinceEpoch}',
        isUser: true,
        text: prompt,
        timestamp: 'Now',
      ),
    );
    _aiThinking = true;
    notifyListeners();

    final sources = activeSourcePdfs;

    // Optional live Gemini call when user configured their own Gemini API key in Settings
    if (_profile.geminiApiKey.isNotEmpty) {
      try {
        final liveReply = await _callGeminiApi(prompt, sources);
        if (liveReply != null && liveReply.isNotEmpty) {
          _aiMessages.add(
            AiChatMessage(
              id: 'a_${DateTime.now().millisecondsSinceEpoch}',
              isUser: false,
              text: liveReply,
              citations: sources.map((s) => '${s.title} (Gemini Live)').toList(),
              suggestedFriends: _matchFriendsIfAsked(prompt),
              timestamp: 'Now',
            ),
          );
          _aiThinking = false;
          notifyListeners();
          return;
        }
      } catch (_) {
        // Gracefully fall back to grounded local SHS tutor engine below.
      }
    }

    await Future<void>.delayed(const Duration(milliseconds: 420));
    final reply = _buildGroundedReply(prompt, sources);
    _aiMessages.add(reply);
    _aiThinking = false;
    notifyListeners();
  }

  Future<String?> _callGeminiApi(String prompt, List<StudyPdfDoc> sources) async {
    final contextBuffer = StringBuffer();
    for (final src in sources) {
      contextBuffer.writeln('SOURCE: ${src.title} (${GhanaShsData.subjectById(src.subjectId).label})');
      for (final sec in src.sections) {
        contextBuffer.writeln('- ${sec.heading}: ${sec.paragraphs.join(" ")}');
        contextBuffer.writeln('  Example: ${sec.workedExample}');
      }
    }

    final uri = Uri.parse(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${_profile.geminiApiKey}',
    );
    final response = await http
        .post(
          uri,
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({
            'contents': [
              {
                'parts': [
                  {
                    'text':
                        'You are EduClass AI, a warm, crystal-clear NotebookLM study tutor for Ghanaian SHS students preparing for WASSCE. '
                        'Ground your answer strictly in the selected study sources below, cite source titles concisely, and keep formatting clean for mobile.\n\n'
                        'SELECTED SOURCES:\n$contextBuffer\n\nSTUDENT QUESTION: $prompt',
                  },
                ],
              },
            ],
          }),
        )
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 200) {
      final decoded = jsonDecode(response.body) as Map<String, dynamic>;
      final candidates = decoded['candidates'] as List<dynamic>?;
      if (candidates != null && candidates.isNotEmpty) {
        final parts = candidates[0]['content']['parts'] as List<dynamic>;
        return parts.map((p) => p['text'] ?? '').join('\n').trim();
      }
    }
    return null;
  }

  List<StudyFriend> _matchFriendsIfAsked(String prompt) {
    final lower = prompt.toLowerCase();
    final wantsFriends = lower.contains('friend') ||
        lower.contains('buddy') ||
        lower.contains('buddies') ||
        lower.contains('partner') ||
        lower.contains('classmate') ||
        lower.contains('group');
    if (!wantsFriends) return const [];

    final matched = GhanaShsData.initialFriends.where((f) {
      for (final subjId in f.strongSubjects) {
        final label = GhanaShsData.subjectById(subjId).label.toLowerCase();
        if (lower.contains(label) || lower.contains(subjId)) return true;
      }
      return false;
    }).toList();

    return matched.isNotEmpty
        ? matched.take(3).toList()
        : GhanaShsData.initialFriends.where((f) => f.isOnline).take(3).toList();
  }

  AiChatMessage _buildGroundedReply(String prompt, List<StudyPdfDoc> sources) {
    final lower = prompt.toLowerCase();
    final friends = _matchFriendsIfAsked(prompt);

    if (friends.isNotEmpty) {
      return AiChatMessage(
        id: 'a_${DateTime.now().millisecondsSinceEpoch}',
        isUser: false,
        text:
            'I checked SHS students currently active on EduClass who match your subjects and study pace. '
            'You can connect directly below or invite them into your study group:',
        citations: const ['EduClass Community Directory'],
        suggestedFriends: friends,
        timestamp: 'Now',
      );
    }

    // Check for summarize request
    if (lower.contains('summar') || lower.contains('brief') || lower.contains('key points')) {
      final bullets = <String>[];
      final cites = <String>[];
      for (final doc in sources.take(3)) {
        final firstSec = doc.sections.first;
        bullets.add('• ${doc.title}: ${firstSec.paragraphs.first}');
        cites.add('${doc.title} · Sec 1');
      }
      return AiChatMessage(
        id: 'a_${DateTime.now().millisecondsSinceEpoch}',
        isUser: false,
        text:
            'Here is a crisp WASSCE study brief across your ${sources.length} selected notebook source(s):\n\n'
            '${bullets.join("\n\n")}\n\n'
            'Want me to generate a 3-question rapid drill from these notes?',
        citations: cites,
        timestamp: 'Now',
      );
    }

    // Check for quiz / test / practice request
    if (lower.contains('quiz') || lower.contains('practice') || lower.contains('test me')) {
      final target = sources.first;
      final fc = target.flashcards.isNotEmpty ? target.flashcards.first : null;
      return AiChatMessage(
        id: 'a_${DateTime.now().millisecondsSinceEpoch}',
        isUser: false,
        text: fc != null
            ? 'Quick WASSCE check from ${target.title}:\n\n'
                'Q1: ${fc.prompt}\n\n'
                'Answer key: ${fc.answer}\n\n'
                'Tip: Jump into Library → Live Quizzes to compete on timed WASSCE questions with classmates!'
            : 'Let’s test your understanding of ${target.title}: explain the main rule from Section 1 in two sentences, and I’ll check it against the WAEC marking scheme.',
        citations: ['${target.title} · Flashcard'],
        timestamp: 'Now',
      );
    }

    // Topic-matched search across all selected sources (and fallback across all SHS PDFs)
    StudyPdfDoc? bestDoc;
    PdfPageSection? bestSection;
    var bestScore = 0;

    final queryTokens = lower
        .replaceAll(RegExp(r'[^a-z0-9 ]'), ' ')
        .split(' ')
        .where((w) => w.length > 2)
        .toSet();

    final searchPool = [...sources, ...allPdfs.where((d) => !sources.contains(d))];
    for (final doc in searchPool) {
      final subjectLabel = GhanaShsData.subjectById(doc.subjectId).label.toLowerCase();
      for (final sec in doc.sections) {
        final blob = '${doc.title} $subjectLabel ${sec.heading} ${sec.paragraphs.join(" ")} ${sec.workedExample}'.toLowerCase();
        var score = 0;
        for (final token in queryTokens) {
          if (blob.contains(token)) score += 2;
        }
        if (sources.contains(doc)) score += 1;
        if (score > bestScore) {
          bestScore = score;
          bestDoc = doc;
          bestSection = sec;
        }
      }
    }

    bestDoc ??= sources.first;
    bestSection ??= bestDoc.sections.first;

    final matchingTutorial = GhanaShsData.shortTutorials.firstWhere(
      (t) => t.subjectId == bestDoc!.subjectId,
      orElse: () => GhanaShsData.shortTutorials.first,
    );

    final snippet = bestSection.paragraphs.take(2).join('\n\n');
    return AiChatMessage(
      id: 'a_${DateTime.now().millisecondsSinceEpoch}',
      isUser: false,
      text:
          'From ${bestDoc.title} — ${bestSection.heading}:\n\n'
          '$snippet\n\n'
          'Worked takeaway:\n${bestSection.workedExample}',
      citations: ['${bestDoc.title} · ${bestSection.heading}'],
      suggestedYoutubeUrl: matchingTutorial.youtubeUrl,
      suggestedYoutubeTitle: '${matchingTutorial.topic} (${matchingTutorial.creator})',
      timestamp: 'Now',
    );
  }
}
