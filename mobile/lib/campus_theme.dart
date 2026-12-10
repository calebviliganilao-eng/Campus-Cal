import 'package:flutter/material.dart';

const campusMaroon = Color(0xff801a32);
const campusGold = Color(0xfff3c74d);
const campusCream = Color(0xfffaf8f4);
const campusInk = Color(0xff282126);
const campusLine = Color(0xffe6ddd9);

ThemeData campusThemeFor(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final maroon = dark ? const Color(0xff9d174d) : campusMaroon;
  final gold = dark ? const Color(0xffe5bd55) : campusGold;
  final background = dark ? const Color(0xff121214) : campusCream;
  final surface = dark ? const Color(0xff202024) : Colors.white;
  final elevated = dark ? const Color(0xff27272c) : const Color(0xfffffdfb);
  final input = dark ? const Color(0xff29292e) : Colors.white;
  final border = dark ? const Color(0xff34343a) : campusLine;
  final foreground = dark ? const Color(0xffe4e4e7) : campusInk;
  final secondary = dark ? const Color(0xffa1a1aa) : const Color(0xff665a60);
  final accent = dark ? const Color(0xffe08aa5) : maroon;
  final scheme =
      ColorScheme.fromSeed(
        seedColor: maroon,
        brightness: brightness,
        surface: surface,
      ).copyWith(
        primary: maroon,
        onPrimary: dark ? foreground : Colors.white,
        secondary: gold,
        onSecondary: dark ? foreground : campusInk,
        surface: surface,
        onSurface: foreground,
        onSurfaceVariant: secondary,
        surfaceContainer: elevated,
        surfaceContainerHigh: elevated,
        surfaceContainerHighest: input,
        outline: border,
        outlineVariant: border,
        error: dark ? const Color(0xffffb4ab) : const Color(0xffb3261e),
      );
  final shape = RoundedRectangleBorder(
    borderRadius: BorderRadius.circular(14),
    side: BorderSide(color: border),
  );
  final fieldBorder = OutlineInputBorder(
    borderRadius: BorderRadius.circular(12),
    borderSide: BorderSide(color: border),
  );

  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: scheme,
    scaffoldBackgroundColor: background,
    canvasColor: surface,
    dividerColor: border,
    appBarTheme: AppBarTheme(
      backgroundColor: background,
      foregroundColor: foreground,
      scrolledUnderElevation: 0,
      titleTextStyle: TextStyle(
        color: foreground,
        fontSize: 21,
        fontWeight: FontWeight.w800,
        letterSpacing: -.7,
      ),
    ),
    cardTheme: CardThemeData(
      color: surface,
      elevation: 0,
      clipBehavior: Clip.antiAlias,
      margin: EdgeInsets.zero,
      shape: shape,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: input,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      border: fieldBorder,
      enabledBorder: fieldBorder,
      focusedBorder: fieldBorder.copyWith(
        borderSide: BorderSide(color: accent, width: 1.5),
      ),
      labelStyle: TextStyle(color: secondary),
      hintStyle: TextStyle(color: secondary),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: dark ? const Color(0xff18181b) : surface,
      indicatorColor: dark ? const Color(0xff38232d) : const Color(0xffffedb6),
      height: 72,
      iconTheme: WidgetStateProperty.resolveWith(
        (states) => IconThemeData(
          color: states.contains(WidgetState.selected) && dark
              ? const Color(0xfff0b6ca)
              : states.contains(WidgetState.selected)
              ? accent
              : secondary,
        ),
      ),
      labelTextStyle: WidgetStateProperty.resolveWith(
        (states) => TextStyle(
          fontSize: 12,
          fontWeight: states.contains(WidgetState.selected)
              ? FontWeight.w700
              : FontWeight.w500,
          color: states.contains(WidgetState.selected) && dark
              ? const Color(0xfff0b6ca)
              : states.contains(WidgetState.selected)
              ? accent
              : secondary,
        ),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: accent),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: accent,
        side: BorderSide(color: dark ? border : maroon),
      ),
    ),
    iconButtonTheme: IconButtonThemeData(
      style: IconButton.styleFrom(foregroundColor: accent),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: surface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: dark ? elevated : campusInk,
      contentTextStyle: TextStyle(color: dark ? foreground : Colors.white),
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
    progressIndicatorTheme: ProgressIndicatorThemeData(color: accent),
  );
}

final campusTheme = campusThemeFor(Brightness.light);
final campusDarkTheme = campusThemeFor(Brightness.dark);
