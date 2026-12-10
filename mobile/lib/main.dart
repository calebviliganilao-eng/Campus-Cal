import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'campus.dart';
import 'campus_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();
  runApp(
    CampusApp(
      initialThemeMode: switch (prefs.getString('theme_mode')) {
        'light' => ThemeMode.light,
        'dark' => ThemeMode.dark,
        'system' => ThemeMode.system,
        _ => ThemeMode.light,
      },
    ),
  );
}

class CampusApp extends StatefulWidget {
  const CampusApp({
    super.key,
    this.initialThemeMode = ThemeMode.light,
    this.sessionStore = const SecureCampusSessionStore(),
  });
  final ThemeMode initialThemeMode;
  final CampusSessionStore sessionStore;

  @override
  State<CampusApp> createState() => _CampusAppState();
}

class _CampusAppState extends State<CampusApp> {
  late ThemeMode themeMode = widget.initialThemeMode;

  void setThemeMode(ThemeMode mode) {
    setState(() => themeMode = mode);
    SharedPreferences.getInstance().then(
      (prefs) => prefs.setString('theme_mode', mode.name),
    );
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'CampusCal',
    debugShowCheckedModeBanner: false,
    theme: campusTheme,
    darkTheme: campusDarkTheme,
    themeMode: themeMode,
    home: Campus(
      themeMode: themeMode,
      onThemeModeChanged: setThemeMode,
      sessionStore: widget.sessionStore,
    ),
  );
}
