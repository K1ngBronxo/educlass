import 'package:material_ui/material_ui.dart';

class StudentProfile {
  final String name;
  final String school;
  final String formLevel;
  final String programme;
  final String geminiApiKey;

  const StudentProfile({
    required this.name,
    required this.school,
    required this.formLevel,
    required this.programme,
    this.geminiApiKey = '',
  });

  StudentProfile copyWith({
    String? name,
    String? school,
    String? formLevel,
    String? programme,
    String? geminiApiKey,
  }) {
    return StudentProfile(
      name: name ?? this.name,
      school: school ?? this.school,
      formLevel: formLevel ?? this.formLevel,
      programme: programme ?? this.programme,
      geminiApiKey: geminiApiKey ?? this.geminiApiKey,
    );
  }
}

class SubjectMeta {
  final String id;
  final String label;
  final String shortCode;
  final Color accent;
  final Color softTint;

  const SubjectMeta({
    required this.id,
    required this.label,
    required this.shortCode,
    required this.accent,
    required this.softTint,
  });
}

class LiveClassSession {
  final String id;
  final String subjectId;
  final String title;
  final String teacherName;
  final String channelName;
  final String youtubeVideoId;
  final int watchingCount;
  final String durationLabel;
  final String summary;
  final List<String> keyTakeaways;
  final String relatedPdfId;

  const LiveClassSession({
    required this.id,
    required this.subjectId,
    required this.title,
    required this.teacherName,
    required this.channelName,
    required this.youtubeVideoId,
    required this.watchingCount,
    required this.durationLabel,
    required this.summary,
    required this.keyTakeaways,
    required this.relatedPdfId,
  });

  String get youtubeUrl => 'https://www.youtube.com/watch?v=$youtubeVideoId';
  String get thumbnailUrl => 'https://img.youtube.com/vi/$youtubeVideoId/hqdefault.jpg';
}

class AssignedClassItem {
  final String id;
  final String subjectId;
  final String title;
  final String teacherName;
  final String groupName;
  final String scheduledDay;
  final String scheduledTime;
  final bool isOnlineNow;
  final String countdownLabel;
  final String youtubeVideoId;
  final String prepNote;

  const AssignedClassItem({
    required this.id,
    required this.subjectId,
    required this.title,
    required this.teacherName,
    required this.groupName,
    required this.scheduledDay,
    required this.scheduledTime,
    required this.isOnlineNow,
    required this.countdownLabel,
    required this.youtubeVideoId,
    required this.prepNote,
  });

  String get youtubeUrl => 'https://www.youtube.com/watch?v=$youtubeVideoId';
}

class ShortTutorialItem {
  final String id;
  final String subjectId;
  final String topic;
  final String creator;
  final String duration;
  final String youtubeVideoId;
  final String hookLine;
  final String relatedPdfId;

  const ShortTutorialItem({
    required this.id,
    required this.subjectId,
    required this.topic,
    required this.creator,
    required this.duration,
    required this.youtubeVideoId,
    required this.hookLine,
    required this.relatedPdfId,
  });

  String get youtubeUrl => 'https://www.youtube.com/watch?v=$youtubeVideoId';
  String get thumbnailUrl => 'https://img.youtube.com/vi/$youtubeVideoId/hqdefault.jpg';
}

class DailyTopicItem {
  final String id;
  final String subjectId;
  final String title;
  final String estimatedMinutes;
  final String focusCue;
  final String relatedPdfId;
  final String youtubeVideoId;

  const DailyTopicItem({
    required this.id,
    required this.subjectId,
    required this.title,
    required this.estimatedMinutes,
    required this.focusCue,
    required this.relatedPdfId,
    required this.youtubeVideoId,
  });

  String get youtubeUrl => 'https://www.youtube.com/watch?v=$youtubeVideoId';
}

class PdfPageSection {
  final String heading;
  final List<String> paragraphs;
  final String workedExample;

  const PdfPageSection({
    required this.heading,
    required this.paragraphs,
    required this.workedExample,
  });
}

class StudyPdfDoc {
  final String id;
  final String subjectId;
  final String title;
  final String subtitle;
  final String assetPath;
  final int pageCount;
  final String fileSizeLabel;
  final String wassceTag;
  final List<PdfPageSection> sections;
  final List<StudyFlashcard> flashcards;
  final bool isUserNote;

  const StudyPdfDoc({
    required this.id,
    required this.subjectId,
    required this.title,
    required this.subtitle,
    required this.assetPath,
    required this.pageCount,
    required this.fileSizeLabel,
    required this.wassceTag,
    required this.sections,
    required this.flashcards,
    this.isUserNote = false,
  });
}

class StudyFlashcard {
  final String prompt;
  final String answer;

  const StudyFlashcard({required this.prompt, required this.answer});
}

class QuizQuestion {
  final String prompt;
  final List<String> options;
  final int correctIndex;
  final String explanation;
  final String yearTag;

  const QuizQuestion({
    required this.prompt,
    required this.options,
    required this.correctIndex,
    required this.explanation,
    required this.yearTag,
  });
}

class QuizRoom {
  final String id;
  final String subjectId;
  final String title;
  final String topicArea;
  final bool isLiveNow;
  final int activePlayers;
  final int secondsPerQuestion;
  final String hostLabel;
  final List<QuizQuestion> questions;

  const QuizRoom({
    required this.id,
    required this.subjectId,
    required this.title,
    required this.topicArea,
    required this.isLiveNow,
    required this.activePlayers,
    required this.secondsPerQuestion,
    required this.hostLabel,
    required this.questions,
  });
}

class GroupMessage {
  final String id;
  final String senderName;
  final String senderSchool;
  final String text;
  final String timestamp;
  final bool isMe;
  final bool isAdmin;

  const GroupMessage({
    required this.id,
    required this.senderName,
    required this.senderSchool,
    required this.text,
    required this.timestamp,
    this.isMe = false,
    this.isAdmin = false,
  });
}

class GroupChannel {
  final String id;
  final String name;
  final String description;
  final bool isGeneral;
  final bool adminOnlyPost;
  final List<GroupMessage> messages;

  const GroupChannel({
    required this.id,
    required this.name,
    required this.description,
    required this.isGeneral,
    this.adminOnlyPost = false,
    required this.messages,
  });

  GroupChannel copyWith({List<GroupMessage>? messages}) {
    return GroupChannel(
      id: id,
      name: name,
      description: description,
      isGeneral: isGeneral,
      adminOnlyPost: adminOnlyPost,
      messages: messages ?? this.messages,
    );
  }
}

class StudyGroup {
  final String id;
  final String name;
  final String subjectId;
  final String adminName;
  final int memberCount;
  final String motto;
  final bool isCurrentUserAdmin;
  final List<GroupChannel> channels;

  const StudyGroup({
    required this.id,
    required this.name,
    required this.subjectId,
    required this.adminName,
    required this.memberCount,
    required this.motto,
    required this.isCurrentUserAdmin,
    required this.channels,
  });

  StudyGroup copyWith({
    int? memberCount,
    List<GroupChannel>? channels,
  }) {
    return StudyGroup(
      id: id,
      name: name,
      subjectId: subjectId,
      adminName: adminName,
      memberCount: memberCount ?? this.memberCount,
      motto: motto,
      isCurrentUserAdmin: isCurrentUserAdmin,
      channels: channels ?? this.channels,
    );
  }
}

class StudyFriend {
  final String id;
  final String name;
  final String school;
  final String formLevel;
  final List<String> strongSubjects;
  final bool isOnline;
  final String statusLine;
  final String initials;

  const StudyFriend({
    required this.id,
    required this.name,
    required this.school,
    required this.formLevel,
    required this.strongSubjects,
    required this.isOnline,
    required this.statusLine,
    required this.initials,
  });
}

class EduNewsArticle {
  final String id;
  final String category;
  final String headline;
  final String source;
  final String publishedAgo;
  final String readMinutes;
  final bool isUrgent;
  final String summary;
  final List<String> bodyParagraphs;

  const EduNewsArticle({
    required this.id,
    required this.category,
    required this.headline,
    required this.source,
    required this.publishedAgo,
    required this.readMinutes,
    required this.isUrgent,
    required this.summary,
    required this.bodyParagraphs,
  });
}

class AiChatMessage {
  final String id;
  final bool isUser;
  final String text;
  final List<String> citations;
  final List<StudyFriend> suggestedFriends;
  final String? suggestedYoutubeUrl;
  final String? suggestedYoutubeTitle;
  final String timestamp;

  const AiChatMessage({
    required this.id,
    required this.isUser,
    required this.text,
    this.citations = const [],
    this.suggestedFriends = const [],
    this.suggestedYoutubeUrl,
    this.suggestedYoutubeTitle,
    required this.timestamp,
  });
}
