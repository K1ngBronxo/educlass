import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import 'screens/shell_screen.dart';
import 'state/app_state.dart';
import 'theme/prep_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
      systemNavigationBarColor: PrepColors.paper,
      systemNavigationBarIconBrightness: Brightness.dark,
    ),
  );
  runApp(PrepDeskApp(state: AppState()));
}

class PrepDeskApp extends StatelessWidget {
  final AppState state;

  const PrepDeskApp({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'EDUCLASS · SHS Study Companion',
      debugShowCheckedModeBanner: false,
      theme: PrepTheme.build(),
      builder: (context, child) {
        if (!kIsWeb) return child ?? const SizedBox.shrink();
        final size = MediaQuery.of(context).size;
        // On wide desktop viewports during web preview, present in a clean Android frame;
        // on mobile/tablet viewports (<= 520px), fill edge-to-edge natively.
        if (size.width <= 520) return child ?? const SizedBox.shrink();
        return Container(
          color: const Color(0xFFE5DDD0),
          alignment: Alignment.center,
          padding: const EdgeInsets.symmetric(vertical: 20),
          child: Container(
            width: 412,
            height: 860,
            decoration: BoxDecoration(
              color: PrepColors.paper,
              borderRadius: BorderRadius.circular(36),
              border: Border.all(color: const Color(0xFF2B2520), width: 6),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x2A1F1D1A),
                  blurRadius: 36,
                  offset: Offset(0, 16),
                ),
              ],
            ),
            clipBehavior: Clip.antiAlias,
            child: child,
          ),
        );
      },
      home: ShellScreen(state: state),
    );
  }
}
