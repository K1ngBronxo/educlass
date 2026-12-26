import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:prepdesk/main.dart';
import 'package:prepdesk/state/app_state.dart';

void main() {
  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;
  });

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('EDUCLASS Home renders wordmark, personalized welcome, and navigates across all 5 tabs', (tester) async {
    tester.view.physicalSize = const Size(412, 915);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    final state = AppState();
    await tester.pumpWidget(PrepDeskApp(state: state));
    await tester.pump(const Duration(milliseconds: 300));

    expect(find.text('EDUCLASS'), findsOneWidget);
    expect(find.textContaining('Welcome,\nKwame'), findsOneWidget);
    expect(find.text('Topics to learn today'), findsOneWidget);
    expect(find.text('Edu News GH'), findsOneWidget);

    // Navigate to Classes via Liquid Glass tab bar
    await tester.tap(find.text('Classes'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Classes & Tutorials'), findsOneWidget);
    expect(find.text('Assigned'), findsOneWidget);

    // Switch to Assigned classes via GlassLens segmented tabs
    await tester.tap(find.text('Assigned'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.textContaining('Class not started'), findsWidgets);

    // Navigate to AI Studio
    await tester.tap(find.text('AI Studio'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('EduClass AI'), findsOneWidget);

    // Navigate to Library
    await tester.tap(find.text('Library'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Library & Quizzes'), findsOneWidget);

    // Navigate to Community
    await tester.tap(find.text('Community'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Study Community'), findsOneWidget);
    expect(find.text('WASSCE Science Squad'), findsOneWidget);
  });

  test('AppState NotebookLM engine cites sources, matches study friends, and creates Discord-style groups', () async {
    final state = AppState();

    await state.sendAiMessage('Summarize my sources');
    expect(state.aiMessages.last.isUser, isFalse);
    expect(state.aiMessages.last.citations, isNotEmpty);

    await state.sendAiMessage('Find online study buddies for E-Maths');
    expect(state.aiMessages.last.suggestedFriends, isNotEmpty);

    final created = state.createStudyGroup(
      name: 'Legon Night Prep',
      subjectId: 'physics',
      motto: 'Kinematics and past questions',
      subGroupNames: ['kinematics', 'announcements'],
    );
    expect(created.channels.first.name, 'general');
    expect(created.channels.first.isGeneral, isTrue);
    expect(created.channels.length, 3);
    expect(created.channels.last.adminOnlyPost, isTrue);

    state.sendGroupMessage(
      groupId: created.id,
      channelId: created.channels.first.id,
      text: 'Ready for 7 PM prep!',
    );
    final updated = state.groups.firstWhere((g) => g.id == created.id);
    expect(updated.channels.first.messages.last.text, 'Ready for 7 PM prep!');
  });
}
