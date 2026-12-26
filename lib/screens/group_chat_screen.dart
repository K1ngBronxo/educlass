import 'package:material_ui/material_ui.dart';

import '../models/study_models.dart';
import '../state/app_state.dart';
import '../theme/prep_theme.dart';

class GroupChatScreen extends StatefulWidget {
  final String groupId;
  final AppState state;

  const GroupChatScreen({super.key, required this.groupId, required this.state});

  @override
  State<GroupChatScreen> createState() => _GroupChatScreenState();
}

class _GroupChatScreenState extends State<GroupChatScreen> {
  String? _activeChannelId;
  final _composer = TextEditingController();

  @override
  void dispose() {
    _composer.dispose();
    super.dispose();
  }

  void _showAddSubGroupSheet(StudyGroup group) {
    final nameCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    bool adminOnly = false;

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
                  Text('New Sub-Group Channel', style: PrepTheme.display(20)),
                  const SizedBox(height: 12),
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Sub-group name (e.g. physics-practicals)',
                      prefixText: '# ',
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: descCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Topic description',
                    ),
                  ),
                  const SizedBox(height: 10),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    activeThumbColor: PrepColors.terracotta,
                    title: Text('Admin-only announcements', style: PrepTheme.body(14, weight: FontWeight.w600)),
                    subtitle: Text(
                      'Only admins can post updates like class schedules or Edu News.',
                      style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                    ),
                    value: adminOnly,
                    onChanged: (v) => setSheetState(() => adminOnly = v),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () {
                        if (nameCtrl.text.trim().isEmpty) return;
                        widget.state.addSubGroupChannel(
                          groupId: group.id,
                          channelName: nameCtrl.text,
                          description: descCtrl.text,
                          adminOnlyPost: adminOnly,
                        );
                        Navigator.pop(ctx);
                      },
                      child: const Text('Create Sub-Group'),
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
    return ListenableBuilder(
      listenable: widget.state,
      builder: (context, _) {
        final group = widget.state.groups.firstWhere(
          (g) => g.id == widget.groupId,
          orElse: () => widget.state.groups.first,
        );
        final channel = group.channels.firstWhere(
          (c) => c.id == _activeChannelId,
          orElse: () => group.channels.first,
        );
        final canPost = !channel.adminOnlyPost || group.isCurrentUserAdmin;

        return Scaffold(
          backgroundColor: PrepColors.paper,
          appBar: AppBar(
            title: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(group.name, style: PrepTheme.display(18)),
                Text(
                  '${group.memberCount} members · Admin: ${group.adminName}',
                  style: PrepTheme.body(11, color: PrepColors.inkSecondary),
                ),
              ],
            ),
            actions: [
              if (group.isCurrentUserAdmin)
                TextButton.icon(
                  onPressed: () => _showAddSubGroupSheet(group),
                  icon: const Icon(Icons.add_rounded, size: 17, color: PrepColors.terracotta),
                  label: Text(
                    'Sub-group',
                    style: PrepTheme.body(12, weight: FontWeight.w700, color: PrepColors.terracotta),
                  ),
                ),
            ],
          ),
          body: Column(
            children: [
              // Discord-style channel rail (#general + sub-groups)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 10),
                decoration: const BoxDecoration(
                  color: PrepColors.sand,
                  border: Border(
                    top: BorderSide(color: PrepColors.hairline),
                    bottom: BorderSide(color: PrepColors.hairline),
                  ),
                ),
                child: SizedBox(
                  height: 36,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    physics: const BouncingScrollPhysics(),
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: group.channels.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 8),
                    itemBuilder: (context, index) {
                      final ch = group.channels[index];
                      final active = ch.id == channel.id;
                      return GestureDetector(
                        onTap: () => setState(() => _activeChannelId = ch.id),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 170),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                          decoration: BoxDecoration(
                            color: active ? PrepColors.ink : PrepColors.linen,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: active ? PrepColors.ink : PrepColors.hairline,
                            ),
                          ),
                          child: Row(
                            children: [
                              Icon(
                                ch.isGeneral
                                    ? Icons.forum_outlined
                                    : (ch.adminOnlyPost
                                        ? Icons.campaign_outlined
                                        : Icons.tag_rounded),
                                size: 14,
                                color: active ? PrepColors.linen : PrepColors.inkSecondary,
                              ),
                              const SizedBox(width: 5),
                              Text(
                                ch.name,
                                style: PrepTheme.body(
                                  12,
                                  weight: FontWeight.w700,
                                  color: active ? PrepColors.linen : PrepColors.ink,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),

              // Active channel description strip
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                color: PrepColors.linen,
                child: Row(
                  children: [
                    Text(
                      channel.isGeneral ? 'General room' : 'Sub-group',
                      style: PrepTheme.body(
                        10,
                        weight: FontWeight.w800,
                        color: channel.isGeneral ? PrepColors.sage : PrepColors.terracotta,
                        letterSpacing: 0.7,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        channel.description,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: PrepTheme.body(12, color: PrepColors.inkSecondary),
                      ),
                    ),
                  ],
                ),
              ),
              const Divider(),

              // Message stream
              Expanded(
                child: ListView.builder(
                  physics: const BouncingScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                  itemCount: channel.messages.length,
                  itemBuilder: (context, index) {
                    final m = channel.messages[index];
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Align(
                        alignment: m.isMe ? Alignment.centerRight : Alignment.centerLeft,
                        child: Container(
                          constraints: const BoxConstraints(maxWidth: 310),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: m.isMe ? PrepColors.terracotta : PrepColors.linen,
                            borderRadius: BorderRadius.circular(14),
                            border: m.isMe ? null : Border.all(color: PrepColors.hairline),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    m.senderName,
                                    style: PrepTheme.body(
                                      12,
                                      weight: FontWeight.w700,
                                      color: m.isMe ? PrepColors.linen : PrepColors.ink,
                                    ),
                                  ),
                                  if (m.isAdmin) ...[
                                    const SizedBox(width: 6),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                                      decoration: BoxDecoration(
                                        color: m.isMe
                                            ? const Color(0x33FFFFFF)
                                            : PrepColors.terracottaSoft,
                                        borderRadius: BorderRadius.circular(4),
                                      ),
                                      child: Text(
                                        'Admin',
                                        style: PrepTheme.body(
                                          9,
                                          weight: FontWeight.w800,
                                          color: m.isMe ? PrepColors.linen : PrepColors.terracotta,
                                        ),
                                      ),
                                    ),
                                  ],
                                  const SizedBox(width: 8),
                                  Text(
                                    m.timestamp,
                                    style: PrepTheme.body(
                                      10,
                                      color: m.isMe
                                          ? const Color(0xCCFFFFFF)
                                          : PrepColors.inkMuted,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 5),
                              Text(
                                m.text,
                                style: PrepTheme.body(
                                  14,
                                  color: m.isMe ? PrepColors.linen : PrepColors.ink,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),

              // Message composer or Admin-only notice
              SafeArea(
                top: false,
                child: Container(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
                  decoration: const BoxDecoration(
                    color: PrepColors.linen,
                    border: Border(top: BorderSide(color: PrepColors.hairline)),
                  ),
                  child: canPost
                      ? Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: _composer,
                                textInputAction: TextInputAction.send,
                                onSubmitted: (_) {
                                  widget.state.sendGroupMessage(
                                    groupId: group.id,
                                    channelId: channel.id,
                                    text: _composer.text,
                                  );
                                  _composer.clear();
                                },
                                decoration: InputDecoration(
                                  hintText: 'Message #${channel.name}...',
                                  isDense: true,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Material(
                              color: PrepColors.terracotta,
                              borderRadius: BorderRadius.circular(12),
                              child: InkWell(
                                borderRadius: BorderRadius.circular(12),
                                onTap: () {
                                  widget.state.sendGroupMessage(
                                    groupId: group.id,
                                    channelId: channel.id,
                                    text: _composer.text,
                                  );
                                  _composer.clear();
                                },
                                child: const Padding(
                                  padding: EdgeInsets.all(12),
                                  child: Icon(Icons.send_rounded, size: 19, color: PrepColors.linen),
                                ),
                              ),
                            ),
                          ],
                        )
                      : Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Icon(Icons.lock_outline_rounded, size: 16, color: PrepColors.inkMuted),
                            const SizedBox(width: 8),
                            Text(
                              'Only group admins can post in #${channel.name}',
                              style: PrepTheme.body(13, color: PrepColors.inkSecondary),
                            ),
                          ],
                        ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
