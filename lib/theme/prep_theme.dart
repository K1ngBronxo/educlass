import 'package:material_ui/material_ui.dart';
import 'package:google_fonts/google_fonts.dart';

/// EDUCLASS Design Tokens combining:
/// 1. heydamir/unslop: quiet neutral ramp, 3 ink roles, 4.5:1+ accent contrast,
///    sentence case, 400/500/600 weights, nested radii, hairline borders (6-10% ink).
/// 2. meta/astryx (Stone theme): semantic surface ladder & restrained earthy
///    categorical stops that never overpower the neutral canvas.
/// 3. bilalgursen/liquid-glass: frosted optical glass fills & specular rim highlights.
/// 4. 21ar/open-ui: single motion curve, crisp feedback timing, reduced-motion safety.
class PrepColors {
  PrepColors._();

  // Neutral warm-stone surface ladder (Astryx Stone x sampled hero #F6F2E9)
  static const Color paper = Color(0xFFF6F2E9); // surfaceCanvas
  static const Color linen = Color(0xFFFDFCF9); // surfaceRaised (crisp, calmer than yellowed cream)
  static const Color sand = Color(0xFFEEE9DF); // surfaceSunken (neutral stone step)
  static const Color parchment = Color(0xFFE5DFD3); // surfaceActiveStep

  // Strict 3-role ink hierarchy (heydamir/unslop Section 2)
  static const Color ink = Color(0xFF1C1B19); // textPrimary
  static const Color inkSecondary = Color(0xFF57534E); // textSecondary (Stone 600)
  static const Color inkMuted = Color(0xFF7D776F); // textMuted (AA large / meta)

  // Hairline borders: ink at ~8% and ~15% opacity (heydamir/unslop)
  static const Color hairline = Color(0x141C1B19);
  static const Color hairlineStrong = Color(0x261C1B19);

  // Liquid Glass optical surfaces (bilalgursen/liquid-glass)
  static const Color glassFill = Color(0xC2FDFCF9); // frosted luminous lens
  static const Color glassFillSubtle = Color(0x99F6F2E9);
  static const Color glassLensActive = Color(0xE8FFFFFF);
  static const Color glassRimTop = Color(0xCCFFFFFF); // crisp top specular highlight
  static const Color glassRimBottom = Color(0x1A1C1B19); // delicate underside refraction

  // Single primary accent darkened for >= 4.9:1 AA contrast with white text
  static const Color terracotta = Color(0xFFB44722);
  static const Color terracottaSoft = Color(0xFFF4E6DF);
  static const Color terracottaDark = Color(0xFF8F3517);

  // Restrained Astryx Stone categorical stops (never brighter than the canvas)
  static const Color sage = Color(0xFF2D5947);
  static const Color sageSoft = Color(0xFFE7EFEA);
  static const Color indigo = Color(0xFF334B69);
  static const Color indigoSoft = Color(0xFFE7ECF2);
  static const Color ochre = Color(0xFF9C6E1D);
  static const Color ochreSoft = Color(0xFFF4ECDC);
  static const Color plum = Color(0xFF633D58);
  static const Color plumSoft = Color(0xFFF0E7ED);
  static const Color crimsonLive = Color(0xFFB33629);
  static const Color crimsonLiveSoft = Color(0xFFF7E5E2);
}

/// Strict spacing & nested-radius scale (heydamir/unslop Sections 1 & 7).
class PrepSpace {
  PrepSpace._();

  static const double s4 = 4;
  static const double s8 = 8;
  static const double s12 = 12;
  static const double s16 = 16;
  static const double s24 = 24;
  static const double s32 = 32;
  static const double s48 = 48;
  static const double s64 = 64;

  // Nested radius math: inner = outer - padding (>= 4)
  static const double rPanel = 20;
  static const double rCard = 16;
  static const double rControl = 12;
  static const double rInner = 8;
}

/// Unified motion tokens (heydamir/unslop Section 9 + 21ar/open-ui).
class PrepMotion {
  PrepMotion._();

  static const Duration fast = Duration(milliseconds: 140);
  static const Duration medium = Duration(milliseconds: 240);
  static const Duration lens = Duration(milliseconds: 280);
  static const Curve standard = Curves.easeOutCubic;
  static const Curve glassSpring = Curves.easeOutQuart;
}

class PrepTheme {
  PrepTheme._();

  static TextStyle display(
    double size, {
    FontWeight weight = FontWeight.w500,
    Color color = PrepColors.ink,
    double height = 1.14,
    double letterSpacing = -0.45,
  }) {
    return GoogleFonts.fraunces(
      fontSize: size,
      fontWeight: weight,
      color: color,
      height: height,
      letterSpacing: letterSpacing,
    );
  }

  /// Interface body text: 400 and 500 primary weights, 600 max for rare emphasis
  /// (heydamir/unslop Section 5). Small text never gets negative letter-spacing.
  static TextStyle body(
    double size, {
    FontWeight weight = FontWeight.w400,
    Color color = PrepColors.ink,
    double height = 1.45,
    double letterSpacing = 0,
    List<FontFeature>? fontFeatures,
  }) {
    final cappedWeight = weight.value > FontWeight.w600.value ? FontWeight.w600 : weight;
    final safeTracking = size < 14 && letterSpacing < 0 ? 0.0 : letterSpacing;
    return GoogleFonts.plusJakartaSans(
      fontSize: size,
      fontWeight: cappedWeight,
      color: color,
      height: height,
      letterSpacing: safeTracking,
      fontFeatures: fontFeatures,
    );
  }

  /// Quiet monospace for figures, timers, page counters & metadata (heydamir/unslop Section 7).
  static TextStyle mono(
    double size, {
    FontWeight weight = FontWeight.w500,
    Color color = PrepColors.inkMuted,
  }) {
    return GoogleFonts.jetBrainsMono(
      fontSize: size,
      fontWeight: weight,
      color: color,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
  }

  static ThemeData build() {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: PrepColors.paper,
      colorScheme: const ColorScheme.light(
        primary: PrepColors.terracotta,
        onPrimary: PrepColors.linen,
        secondary: PrepColors.sage,
        onSecondary: PrepColors.linen,
        surface: PrepColors.linen,
        onSurface: PrepColors.ink,
        surfaceContainerHighest: PrepColors.sand,
        outline: PrepColors.hairline,
        error: PrepColors.crimsonLive,
      ),
      textTheme: TextTheme(
        displayLarge: display(34, weight: FontWeight.w500),
        displayMedium: display(28, weight: FontWeight.w500),
        displaySmall: display(24, weight: FontWeight.w500),
        headlineLarge: display(26, weight: FontWeight.w500),
        headlineMedium: display(22, weight: FontWeight.w500),
        headlineSmall: display(18, weight: FontWeight.w500),
        titleLarge: body(18, weight: FontWeight.w600),
        titleMedium: body(15, weight: FontWeight.w600),
        titleSmall: body(13, weight: FontWeight.w500),
        bodyLarge: body(15),
        bodyMedium: body(14),
        bodySmall: body(12, color: PrepColors.inkSecondary),
        labelLarge: body(13, weight: FontWeight.w500),
        labelMedium: body(12, weight: FontWeight.w500),
        labelSmall: body(11, weight: FontWeight.w500, color: PrepColors.inkMuted),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: PrepColors.paper,
        foregroundColor: PrepColors.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: display(21, weight: FontWeight.w500),
      ),
      cardTheme: CardThemeData(
        color: PrepColors.linen,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(PrepSpace.rCard),
          side: const BorderSide(color: PrepColors.hairline, width: 1),
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: PrepColors.hairline,
        thickness: 1,
        space: 1,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: PrepColors.linen,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        hintStyle: body(14, color: PrepColors.inkMuted),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(PrepSpace.rControl),
          borderSide: const BorderSide(color: PrepColors.hairlineStrong),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(PrepSpace.rControl),
          borderSide: const BorderSide(color: PrepColors.hairlineStrong),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(PrepSpace.rControl),
          borderSide: const BorderSide(color: PrepColors.terracotta, width: 1.4),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: PrepColors.terracotta,
          foregroundColor: PrepColors.linen,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PrepSpace.rControl)),
          textStyle: body(14, weight: FontWeight.w600),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: PrepColors.ink,
          side: const BorderSide(color: PrepColors.hairlineStrong),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PrepSpace.rControl)),
          textStyle: body(13, weight: FontWeight.w500),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: PrepColors.ink,
        contentTextStyle: body(13, color: PrepColors.linen, weight: FontWeight.w500),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PrepSpace.rControl)),
      ),
    );
  }
}
