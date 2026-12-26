import 'package:material_ui/material_ui.dart';

import '../state/app_state.dart';
import '../theme/prep_theme.dart';
import '../widgets/prep_widgets.dart';

class SettingsScreen extends StatefulWidget {
  final AppState state;

  const SettingsScreen({super.key, required this.state});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late final TextEditingController _nameCtrl;
  late final TextEditingController _schoolCtrl;
  late final TextEditingController _geminiKeyCtrl;
  late String _formLevel;
  late String _programme;
  bool _obscureKey = true;

  static const _forms = ['SHS 1', 'SHS 2', 'SHS 3'];
  static const _programmes = [
    'General Science',
    'General Arts',
    'Business',
    'Visual Arts',
    'Home Economics',
  ];

  @override
  void initState() {
    super.initState();
    final p = widget.state.profile;
    _nameCtrl = TextEditingController(text: p.name);
    _schoolCtrl = TextEditingController(text: p.school);
    _geminiKeyCtrl = TextEditingController(text: p.geminiApiKey);
    _formLevel = _forms.contains(p.formLevel) ? p.formLevel : _forms.last;
    _programme = _programmes.contains(p.programme) ? p.programme : _programmes.first;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _schoolCtrl.dispose();
    _geminiKeyCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    await widget.state.updateProfile(
      name: _nameCtrl.text,
      school: _schoolCtrl.text,
      formLevel: _formLevel,
      programme: _programme,
      geminiApiKey: _geminiKeyCtrl.text,
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Profile & study preferences saved')),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final downloadedCount = widget.state.downloadedPdfIds.length;
    final friendsCount = widget.state.addedFriendIds.length;

    return Scaffold(
      backgroundColor: PrepColors.paper,
      appBar: AppBar(
        title: Text('Settings & Profile', style: PrepTheme.display(21)),
      ),
      body: ListView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 36),
        children: [
          TactileCard(
            color: PrepColors.sand,
            child: Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: Image.asset(
                    'assets/images/app_icon.png',
                    width: 56,
                    height: 56,
                    fit: BoxFit.cover,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('EDUCLASS SHS Beta', style: PrepTheme.display(19, weight: FontWeight.w500)),
                      const SizedBox(height: 2),
                      Text(
                        '$downloadedCount offline PDFs · $friendsCount study friends',
                        style: PrepTheme.mono(11.5, color: PrepColors.inkSecondary),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          Text('Student identity', style: PrepTheme.display(18, weight: FontWeight.w500)),
          const SizedBox(height: 4),
          Text(
            'Your name appears in the welcome greeting on Home and in study groups.',
            style: PrepTheme.body(12, color: PrepColors.inkSecondary),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _nameCtrl,
            decoration: const InputDecoration(
              labelText: 'Your name',
              prefixIcon: Icon(Icons.person_outline_rounded, size: 20),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _schoolCtrl,
            decoration: const InputDecoration(
              labelText: 'Senior High School',
              prefixIcon: Icon(Icons.school_outlined, size: 20),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: _formLevel,
                  decoration: const InputDecoration(labelText: 'Form'),
                  items: _forms.map((f) => DropdownMenuItem(value: f, child: Text(f))).toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => _formLevel = v);
                  },
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                flex: 2,
                child: DropdownButtonFormField<String>(
                  initialValue: _programme,
                  decoration: const InputDecoration(labelText: 'Programme'),
                  items: _programmes
                      .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => _programme = v);
                  },
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Text('AI Notebook engine', style: PrepTheme.display(18, weight: FontWeight.w500)),
          const SizedBox(height: 4),
          Text(
            'EduClass AI works offline over your SHS PDFs. Add an optional Gemini API key below to switch AI Studio to live Gemini 2.5 Flash.',
            style: PrepTheme.body(12, color: PrepColors.inkSecondary),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _geminiKeyCtrl,
            obscureText: _obscureKey,
            decoration: InputDecoration(
              labelText: 'Gemini API Key (optional)',
              hintText: 'AIza...',
              prefixIcon: const Icon(Icons.key_outlined, size: 20),
              suffixIcon: IconButton(
                icon: Icon(
                  _obscureKey ? Icons.visibility_outlined : Icons.visibility_off_outlined,
                  size: 20,
                ),
                onPressed: () => setState(() => _obscureKey = !_obscureKey),
              ),
            ),
          ),
          const SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: _save,
              child: const Text('Save Changes'),
            ),
          ),
        ],
      ),
    );
  }
}
