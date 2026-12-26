import 'package:material_ui/material_ui.dart';

import '../data/ghana_shs_data.dart';
import '../models/study_models.dart';
import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import '../widgets/prep_widgets.dart';
import 'group_chat_screen.dart';

class CommunityScreen extends StatefulWidget {
  final AppState state;

  const CommunityScreen({super.key, required this.state});

  @override
  State<CommunityScreen> createState() => _CommunityScreenState();
}

class _CommunityScreenState extends State<CommunityScreen> {
  String _friendQuery = '';
  bool _onlyOnlineFriends = false;
  String _newsCategory = 'All';

  void _showCreateGroupSheet() {
    final nameCtrl = TextEditingController();
    final mottoCtrl = TextEditingController();
    final subGroupsCtrl = TextEditingController(text: 'past-questions, announcements');
    String subjectId = 'emaths';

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
                  Text('Create Study Group', style: PrepTheme.display(21)),
                  const SizedBox(height: 4),
                  Text(
                    'Includes an open #general chat for everyone plus custom admin-managed sub-groups.',
                    style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Group Name (e.g. Presec Bio & Maths Prep)',
                    ),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    initialValue: subjectId,
                    decoration: const InputDecoration(labelText: 'Primary Subject'),
                    items: GhanaShsData.subjects
                        .map((s) => DropdownMenuItem(value: s.id, child: Text(s.label)))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setSheetState(() => subjectId = v);
                    },
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: mottoCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Short purpose / motto',
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: subGroupsCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Sub-groups (comma separated)',
                      helperText: '#general is added automatically. "announcements" becomes admin-only.',
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () {
                        if (nameCtrl.text.trim().isEmpty) return;
                        final subs = subGroupsCtrl.text
                            .split(',')
                            .map((s) => s.trim())
                            .where((s) => s.isNotEmpty)
                            .toList();
                        final created = widget.state.createStudyGroup(
                          name: nameCtrl.text,
                          subjectId: subjectId,
                          motto: mottoCtrl.text,
                          subGroupNames: subs,
                        );
                        Navigator.pop(ctx);
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => GroupChatScreen(
                              groupId: created.id,
                              state: widget.state,
                            ),
                          ),
                        );
                      },
                      child: const Text('Create Group & Open #general'),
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

  void _showNewsReader(EduNewsArticle article) {
    final saved = widget.state.bookmarkedNewsIds.contains(article.id);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: PrepColors.linen,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return DraggableScrollableSheet(
          expand: false,
          initialChildSize: 0.78,
          maxChildSize: 0.94,
          builder: (_, scrollCtrl) {
            return SingleChildScrollView(
              controller: scrollCtrl,
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
              child: Column(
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
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: article.isUrgent
                              ? PrepColors.crimsonLiveSoft
                              : PrepColors.sand,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          article.category,
                          style: PrepTheme.body(
                            10,
                            weight: FontWeight.w800,
                            color: article.isUrgent
                                ? PrepColors.crimsonLive
                                : PrepColors.inkSecondary,
                          ),
                        ),
                      ),
                      const Spacer(),
                      Text(
                        '${article.publishedAgo} · ${article.readMinutes}',
                        style: PrepTheme.body(12, color: PrepColors.inkMuted),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(article.headline, style: PrepTheme.display(22, height: 1.2)),
                  const SizedBox(height: 6),
                  Text(
                    article.source,
                    style: PrepTheme.body(12, weight: FontWeight.w700, color: PrepColors.terracotta),
                  ),
                  const SizedBox(height: 16),
                  const Divider(),
                  const SizedBox(height: 16),
                  ...article.bodyParagraphs.map(
                    (p) => Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: Text(p, style: PrepTheme.body(15, height: 1.6)),
                    ),
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () {
                        widget.state.toggleNewsBookmark(article.id);
                        Navigator.pop(ctx);
                      },
                      icon: Icon(saved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded),
                      label: Text(saved ? 'Remove Bookmark' : 'Save Bulletin'),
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
    final subTab = widget.state.communitySubTab;

    return SafeArea(
      bottom: false,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
            child: Row(
              children: [
                GouacheIcon(subTab == 2 ? 'news' : 'groups', size: 34),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        subTab == 2 ? 'Edu News GH' : 'Study Community',
                        style: PrepTheme.display(23),
                      ),
                      Text(
                        switch (subTab) {
                          0 => 'General rooms & admin sub-groups like Discord',
                          1 => 'Find SHS classmates revising your subjects',
                          _ => 'GES, WAEC, teacher strike advisories & scholarships',
                        },
                        style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                      ),
                    ],
                  ),
                ),
                if (subTab == 0)
                  FilledButton.icon(
                    onPressed: _showCreateGroupSheet,
                    style: FilledButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                    ),
                    icon: const Icon(Icons.add_rounded, size: 17),
                    label: const Text('New'),
                  ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: SpringSegmentedControl(
              labels: const ['Groups', 'Friends', 'Edu News'],
              selectedIndex: subTab,
              onChanged: widget.state.setCommunitySubTab,
            ),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              child: switch (subTab) {
                0 => _buildGroupsView(context),
                1 => _buildFriendsView(context),
                _ => _buildEduNewsView(context),
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGroupsView(BuildContext context) {
    final groups = widget.state.groups;
    return ListView.builder(
      key: const ValueKey('groups_view'),
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 2, 16, 108),
      itemCount: groups.length + 1,
      itemBuilder: (context, index) {
        if (index == 0) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: SizedBox(
                height: 132,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    Image.asset('assets/images/groups_cover.jpg', fit: BoxFit.cover),
                    Container(
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.bottomCenter,
                          end: Alignment.topCenter,
                          colors: [Color(0xD81F1D1A), Color(0x221F1D1A)],
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.end,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Study Groups · General & Sub-Groups',
                            style: PrepTheme.display(18, color: PrepColors.linen),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Chat openly in #general or jump into focused admin sub-channels.',
                            style: PrepTheme.body(12, color: const Color(0xFFEAE3D5)),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        }

        final group = groups[index - 1];
        return Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: TactileCard(
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => GroupChatScreen(groupId: group.id, state: widget.state),
                ),
              );
            },
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    SubjectPill(group.subjectId, compact: true),
                    const SizedBox(width: 8),
                    Text(
                      '${group.memberCount} members',
                      style: PrepTheme.body(11, color: PrepColors.inkMuted, weight: FontWeight.w600),
                    ),
                    const Spacer(),
                    if (group.isCurrentUserAdmin)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: PrepColors.terracottaSoft,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          'Admin',
                          style: PrepTheme.body(10, weight: FontWeight.w800, color: PrepColors.terracotta),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(group.name, style: PrepTheme.body(16, weight: FontWeight.w700)),
                const SizedBox(height: 3),
                Text(group.motto, style: PrepTheme.body(12, color: PrepColors.inkSecondary)),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: group.channels.map((ch) {
                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                      decoration: BoxDecoration(
                        color: ch.isGeneral ? PrepColors.sageSoft : PrepColors.paper,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                          color: ch.isGeneral ? const Color(0xFFB5CEC3) : PrepColors.hairline,
                        ),
                      ),
                      child: Text(
                        '# ${ch.name}',
                        style: PrepTheme.body(
                          11,
                          weight: FontWeight.w700,
                          color: ch.isGeneral ? PrepColors.sage : PrepColors.inkSecondary,
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildFriendsView(BuildContext context) {
    final q = _friendQuery.trim().toLowerCase();
    final friends = GhanaShsData.initialFriends.where((f) {
      if (_onlyOnlineFriends && !f.isOnline) return false;
      if (q.isEmpty) return true;
      final subjs = f.strongSubjects.map((id) => GhanaShsData.subjectById(id).label.toLowerCase()).join(' ');
      return f.name.toLowerCase().contains(q) ||
          f.school.toLowerCase().contains(q) ||
          subjs.contains(q);
    }).toList();

    return Column(
      key: const ValueKey('friends_view'),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  onChanged: (v) => setState(() => _friendQuery = v),
                  decoration: const InputDecoration(
                    hintText: 'Search name, school (PRESEC, Achimota) or subject...',
                    prefixIcon: Icon(Icons.search_rounded, size: 20, color: PrepColors.inkMuted),
                    isDense: true,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilterChip(
                label: const Text('Online'),
                selected: _onlyOnlineFriends,
                selectedColor: PrepColors.sageSoft,
                checkmarkColor: PrepColors.sage,
                side: const BorderSide(color: PrepColors.hairline),
                onSelected: (v) => setState(() => _onlyOnlineFriends = v),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        Expanded(
          child: ListView.builder(
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(16, 2, 16, 108),
            itemCount: friends.length + 1,
            itemBuilder: (context, index) {
              if (index == 0) {
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: TactileCard(
                    color: PrepColors.sand,
                    padding: const EdgeInsets.all(12),
                    onTap: () {
                      widget.state.setTab(2);
                      widget.state.sendAiMessage('Find online study buddies for my SHS subjects');
                    },
                    child: Row(
                      children: [
                        const GouacheIcon('notebook', size: 28),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Ask EduClass AI to match you with study partners by subject',
                            style: PrepTheme.body(12, weight: FontWeight.w600),
                          ),
                        ),
                        const Icon(Icons.arrow_forward_rounded, size: 17, color: PrepColors.terracotta),
                      ],
                    ),
                  ),
                );
              }

              final friend = friends[index - 1];
              final added = widget.state.addedFriendIds.contains(friend.id);
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: TactileCard(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Stack(
                        children: [
                          CircleAvatar(
                            radius: 22,
                            backgroundColor: PrepColors.sand,
                            child: Text(
                              friend.initials,
                              style: PrepTheme.body(14, weight: FontWeight.w700, color: PrepColors.ink),
                            ),
                          ),
                          Positioned(
                            right: 0,
                            bottom: 0,
                            child: Container(
                              width: 12,
                              height: 12,
                              decoration: BoxDecoration(
                                color: friend.isOnline ? PrepColors.sage : PrepColors.inkMuted,
                                shape: BoxShape.circle,
                                border: Border.all(color: PrepColors.linen, width: 2),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(friend.name, style: PrepTheme.body(15, weight: FontWeight.w700)),
                            Text(
                              '${friend.school} · ${friend.formLevel}',
                              style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              friend.statusLine,
                              style: PrepTheme.body(12, color: PrepColors.inkMuted),
                            ),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 6,
                              runSpacing: 4,
                              children: friend.strongSubjects
                                  .map((id) => SubjectPill(id, compact: true))
                                  .toList(),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      TextButton(
                        onPressed: () => widget.state.toggleFriend(friend.id),
                        style: TextButton.styleFrom(
                          backgroundColor: added ? PrepColors.sageSoft : PrepColors.terracotta,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                        child: Text(
                          added ? 'Friends' : 'Add',
                          style: PrepTheme.body(
                            12,
                            weight: FontWeight.w700,
                            color: added ? PrepColors.sage : PrepColors.linen,
                          ),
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

  Widget _buildEduNewsView(BuildContext context) {
    const categories = ['All', 'Teachers & Strikes', 'WAEC', 'GES', 'Scholarships'];
    final articles = _newsCategory == 'All'
        ? GhanaShsData.eduNewsArticles
        : GhanaShsData.eduNewsArticles.where((a) => a.category == _newsCategory).toList();

    return Column(
      key: const ValueKey('news_view'),
      children: [
        SizedBox(
          height: 38,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: categories.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (context, index) {
              final cat = categories[index];
              final active = _newsCategory == cat;
              return GestureDetector(
                onTap: () => setState(() => _newsCategory = cat),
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
                      cat,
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
        ),
        const SizedBox(height: 10),
        Expanded(
          child: ListView.builder(
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(16, 2, 16, 108),
            itemCount: articles.length + 1,
            itemBuilder: (context, index) {
              if (index == 0) {
                return Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: SizedBox(
                      height: 132,
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          Image.asset('assets/images/news_cover.jpg', fit: BoxFit.cover),
                          Container(
                            decoration: const BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.bottomCenter,
                                end: Alignment.topCenter,
                                colors: [Color(0xDD1F1D1A), Color(0x201F1D1A)],
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.end,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Edu News GH · Campus Noticeboard',
                                  style: PrepTheme.display(18, color: PrepColors.linen),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  'Verified GES calendar updates, teacher union notices & WASSCE alerts.',
                                  style: PrepTheme.body(12, color: const Color(0xFFEAE3D5)),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }

              final article = articles[index - 1];
              final saved = widget.state.bookmarkedNewsIds.contains(article.id);
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: TactileCard(
                  onTap: () => _showNewsReader(article),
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
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              article.category,
                              style: PrepTheme.body(
                                10,
                                weight: FontWeight.w800,
                                color: article.isUrgent
                                    ? PrepColors.crimsonLive
                                    : PrepColors.inkSecondary,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '${article.publishedAgo} · ${article.readMinutes}',
                            style: PrepTheme.body(11, color: PrepColors.inkMuted),
                          ),
                          const Spacer(),
                          GestureDetector(
                            onTap: () => widget.state.toggleNewsBookmark(article.id),
                            child: Icon(
                              saved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
                              size: 20,
                              color: saved ? PrepColors.terracotta : PrepColors.inkMuted,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(article.headline, style: PrepTheme.display(18, height: 1.25)),
                      const SizedBox(height: 6),
                      Text(
                        article.summary,
                        style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        '${article.source} · Tap to read full bulletin',
                        style: PrepTheme.body(11, weight: FontWeight.w700, color: PrepColors.terracotta),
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
