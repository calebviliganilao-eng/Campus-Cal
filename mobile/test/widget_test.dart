import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:campuscal/campus.dart';
import 'package:campuscal/campus_theme.dart';
import 'package:campuscal/main.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

class MemoryCampusSessionStore implements CampusSessionStore {
  String? token;
  @override
  Future<String?> read() async => token;
  @override
  Future<void> write(String value) async => token = value;
  @override
  Future<void> clear() async => token = null;
}

void main() {
  testWidgets('theme selection applies and persists across the app', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final sessionStore = MemoryCampusSessionStore();
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(360, 800);
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetPhysicalSize);
    await http.runWithClient(
      () async {
        await tester.pumpWidget(CampusApp(sessionStore: sessionStore));
        await tester.pumpAndSettle();
        expect(
          Theme.of(tester.element(find.byType(Scaffold).first)).brightness,
          Brightness.light,
        );
        await tester.tap(find.text('Sign in'));
        await tester.pumpAndSettle();
        expect(sessionStore.token, 'session');
        await tester.tap(find.byType(NavigationDestination).at(4));
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.text('Theme'));
        await tester.tap(find.byType(DropdownButtonFormField<ThemeMode>));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Dark').last);
        await tester.pumpAndSettle();
        expect(
          Theme.of(tester.element(find.text('Appearance'))).brightness,
          Brightness.dark,
        );
        expect(
          (await SharedPreferences.getInstance()).getString('theme_mode'),
          'dark',
        );
        expect(
          campusDarkTheme.scaffoldBackgroundColor,
          const Color(0xff121214),
        );
        expect(campusTheme.scaffoldBackgroundColor, const Color(0xfffaf8f4));
        for (final index in [0, 1, 2, 3, 4]) {
          await tester.tap(find.byType(NavigationDestination).at(index));
          await tester.pumpAndSettle();
          expect(
            Theme.of(tester.element(find.byType(Scaffold).first)).brightness,
            Brightness.dark,
          );
          expect(tester.takeException(), isNull);
        }
      },
      () => MockClient((request) async {
        if (request.url.path.endsWith('/login')) {
          return http.Response('{"token":"session"}', 200);
        }
        return http.Response(
          '{"user":{"name":"Student","admin":false},"events":[],"notices":[],"pinned_events":[],"submissions":[]}',
          200,
        );
      }),
    );
  });

  testWidgets('login layout fits phone, tablet, and desktop widths', (
    tester,
  ) async {
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetPhysicalSize);
    for (final width in [360.0, 768.0, 1024.0, 1440.0, 1920.0]) {
      tester.view.physicalSize = Size(width, width < 700 ? 800 : 900);
      await tester.pumpWidget(
        MaterialApp(
          theme: campusTheme,
          darkTheme: campusDarkTheme,
          home: Campus(sessionStore: MemoryCampusSessionStore()),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Sign in to CampusCal'), findsOneWidget);
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('signed-in tabs remain responsive without overflow', (
    tester,
  ) async {
    final sessionStore = MemoryCampusSessionStore()..token = 'session';
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetPhysicalSize);
    await http.runWithClient(
      () async {
        for (final width in [360.0, 768.0, 1024.0, 1440.0, 1920.0]) {
          tester.view.physicalSize = Size(width, width < 700 ? 800 : 900);
          await tester.pumpWidget(
            MaterialApp(
              theme: campusTheme,
              darkTheme: campusDarkTheme,
              home: Campus(sessionStore: sessionStore),
            ),
          );
          await tester.pumpAndSettle();
          for (final index in [0, 1, 2, 3, 4]) {
            await tester.tap(find.byType(NavigationDestination).at(index));
            await tester.pumpAndSettle();
            expect(tester.takeException(), isNull);
          }
        }
      },
      () => MockClient((request) async {
        expect(request.url.path, endsWith('/data'));
        return http.Response(
          '{"user":{"id":1,"name":"Student","admin":false},"events":[],"notices":[],"pinned_events":[],"submissions":[]}',
          200,
        );
      }),
    );
  });

  testWidgets('opens native login', (tester) async {
    final sessionStore = MemoryCampusSessionStore();
    await tester.pumpWidget(
      MaterialApp(
        theme: campusTheme,
        home: Campus(sessionStore: sessionStore),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Sign in to CampusCal'), findsOneWidget);
    await tester.tap(find.text('Register'));
    await tester.pumpAndSettle();
    expect(find.text('Create your CampusCal account'), findsOneWidget);
    expect(find.text('Full name'), findsOneWidget);
    expect(find.text('Register'), findsOneWidget);
    expect(
      find.text('Use your @g.msuiit.edu.ph email address.'),
      findsOneWidget,
    );
    expect(
      find.text(
        '10–128 characters with uppercase, lowercase, numbers, and symbols.',
      ),
      findsOneWidget,
    );
  });

  testWidgets('registers through the shared CampusCal API', (tester) async {
    final sessionStore = MemoryCampusSessionStore();
    var registered = false;
    await http.runWithClient(
      () async {
        await tester.pumpWidget(
          MaterialApp(
            theme: campusTheme,
            home: Campus(sessionStore: sessionStore),
          ),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.text('Register'));
        await tester.pumpAndSettle();
        await tester.enterText(
          find.byKey(const ValueKey('Register/name')),
          'Mobile Student',
        );
        await tester.enterText(
          find.byKey(const ValueKey('Register/email')),
          'mobile@g.msuiit.edu.ph',
        );
        await tester.enterText(
          find.byKey(const ValueKey('Register/password')),
          'CampusCal-Test-42!',
        );
        await tester.scrollUntilVisible(
          find.text('Register').last,
          150,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.ensureVisible(find.text('Register').last);
        await tester.tap(find.text('Register').last);
        await tester.pumpAndSettle();
        expect(registered, isTrue);
        expect(sessionStore.token, 'registered-session');
        expect(find.text('Today at MSU-IIT'), findsOneWidget);
      },
      () => MockClient((request) async {
        if (request.url.path.endsWith('/register')) {
          expect(request.method, 'POST');
          expect(request.body, contains('mobile@g.msuiit.edu.ph'));
          expect(request.body, contains('CampusCal-Test-42!'));
          registered = true;
          return http.Response('{"token":"registered-session"}', 200);
        }
        expect(request.url.path, endsWith('/data'));
        return http.Response(
          '{"user":{"id":9,"name":"Mobile Student","admin":false},"events":[],"notices":[],"pinned_events":[],"submissions":[]}',
          200,
        );
      }),
    );
  });

  testWidgets('requests a reset link and submits the reset token', (
    tester,
  ) async {
    var resetLinkRequested = false;
    var passwordReset = false;
    await http.runWithClient(
      () async {
        await tester.pumpWidget(
          MaterialApp(
            theme: campusTheme,
            home: Campus(sessionStore: MemoryCampusSessionStore()),
          ),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.text('Forgot password'));
        await tester.pumpAndSettle();
        await tester.enterText(
          find.byKey(const ValueKey('Forgot password/email')),
          'student@g.msuiit.edu.ph',
        );
        await tester.tap(find.text('Send reset link'));
        await tester.pumpAndSettle();
        expect(resetLinkRequested, isTrue);
        await tester.pump(const Duration(seconds: 4));
        await tester.pumpAndSettle();
        await tester.tap(find.text('I have a reset token'));
        await tester.pumpAndSettle();
        await tester.enterText(
          find.byKey(const ValueKey('Reset password/email')),
          'student@g.msuiit.edu.ph',
        );
        await tester.enterText(
          find.byKey(const ValueKey('Reset password/token')),
          'email-reset-token',
        );
        await tester.enterText(
          find.byKey(const ValueKey('Reset password/password')),
          'CampusCal-New-42!',
        );
        await tester.tap(find.text('Reset password').last);
        await tester.pumpAndSettle();
        expect(passwordReset, isTrue);
        expect(find.text('Sign in to CampusCal'), findsOneWidget);
      },
      () => MockClient((request) async {
        if (request.url.path.endsWith('/forgot')) {
          expect(request.method, 'POST');
          expect(request.body, contains('student@g.msuiit.edu.ph'));
          resetLinkRequested = true;
          return http.Response(
            '{"message":"If registered, this address will receive a reset link."}',
            200,
          );
        }
        expect(request.url.path, endsWith('/reset'));
        expect(request.method, 'POST');
        expect(request.body, contains('email-reset-token'));
        expect(request.body, contains('CampusCal-New-42!'));
        passwordReset = true;
        return http.Response('{"ok":true}', 200);
      }),
    );
  });

  testWidgets('shows a friendly message when the network is offline', (
    tester,
  ) async {
    await http.runWithClient(() async {
      await tester.pumpWidget(
        MaterialApp(
          theme: campusTheme,
          home: Campus(sessionStore: MemoryCampusSessionStore()),
        ),
      );
      await tester.pumpAndSettle();
      await tester.enterText(
        find.byKey(const ValueKey('Sign in/email')),
        'student@g.msuiit.edu.ph',
      );
      await tester.enterText(
        find.byKey(const ValueKey('Sign in/password')),
        'CampusCal-Test-42!',
      );
      await tester.tap(find.text('Sign in').first);
      await tester.pumpAndSettle();
      expect(
        find.text(
          'Could not connect to CampusCal. Check your internet connection and try again.',
        ),
        findsOneWidget,
      );
    }, () => MockClient((_) async => throw const SocketException('offline')));
  });

  testWidgets('restores an API session and clears it on sign out', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final sessionStore = MemoryCampusSessionStore();
    var logoutSent = false;
    await http.runWithClient(
      () async {
        await tester.pumpWidget(
          MaterialApp(
            theme: campusTheme,
            home: Campus(sessionStore: sessionStore),
          ),
        );
        await tester.pumpAndSettle();
        await tester.enterText(
          find.byKey(const ValueKey('Sign in/email')),
          'student@g.msuiit.edu.ph',
        );
        await tester.enterText(
          find.byKey(const ValueKey('Sign in/password')),
          'CampusCal-Test-42!',
        );
        await tester.tap(find.text('Sign in').first);
        await tester.pumpAndSettle();
        expect(find.text('Today at MSU-IIT'), findsOneWidget);

        await tester.pumpWidget(
          MaterialApp(
            theme: campusTheme,
            home: Campus(sessionStore: sessionStore),
          ),
        );
        await tester.pumpAndSettle();
        expect(find.text('Today at MSU-IIT'), findsOneWidget);
        expect(sessionStore.token, 'test-session');

        await tester.tap(find.byType(NavigationDestination).at(4));
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(
          find.text('Sign out'),
          250,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.tap(find.text('Sign out'));
        await tester.pumpAndSettle();
        expect(find.text('Sign in to CampusCal'), findsOneWidget);
        expect(sessionStore.token, isNull);
        expect(logoutSent, isTrue);
        expect(tester.takeException(), isNull);
      },
      () => MockClient((request) async {
        if (request.url.path.endsWith('/login')) {
          return http.Response('{"token":"test-session"}', 200);
        }
        if (request.url.path.endsWith('/logout')) {
          logoutSent = true;
          return http.Response('{"message":"Signed out."}', 200);
        }
        return http.Response(
          '{"user":{"name":"Student","admin":false},"events":[],"notices":[],"pinned_events":[],"submissions":[]}',
          200,
        );
      }),
    );
  });

  testWidgets('opens event details and account without marketplace data', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final sessionStore = MemoryCampusSessionStore();
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(360, 800);
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetPhysicalSize);
    final eventDate = campusManilaNow()
        .add(const Duration(days: 1))
        .toIso8601String()
        .substring(0, 10);
    var saved = false;
    var reminderRead = false;
    await http.runWithClient(
      () async {
        await tester.pumpWidget(
          MaterialApp(
            theme: campusTheme,
            home: Campus(sessionStore: sessionStore),
          ),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.text('Sign in'));
        await tester.pumpAndSettle();
        expect(find.text('Today at MSU-IIT'), findsOneWidget);
        expect(find.text('Submit'), findsOneWidget);
        expect(find.text('Approvals'), findsNothing);
        expect(find.text('Tickets'), findsNothing);

        final event = find.text('Research Forum');
        await tester.ensureVisible(event);
        await tester.pumpAndSettle();
        await tester.tap(event);
        await tester.pumpAndSettle();
        expect(find.text('A campus research event.'), findsOneWidget);
        await tester.ensureVisible(find.text('Save event'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Save event'));
        await tester.pumpAndSettle();
        expect(find.text('Remove saved event'), findsOneWidget);

        await tester.tap(find.byType(NavigationDestination).at(2));
        await tester.pumpAndSettle();
        expect(find.text('Saved events'), findsOneWidget);
        expect(find.text('Research Forum'), findsOneWidget);
        expect(find.text('Remove saved event'), findsOneWidget);

        await tester.tap(find.byType(NavigationDestination).at(4));
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(find.text('My submissions'), 100);
        await tester.pumpAndSettle();
        expect(find.text('My submissions'), findsOneWidget);
        await tester.ensureVisible(find.text('2 unread'));
        await tester.pumpAndSettle();
        expect(find.text('2 unread'), findsOneWidget);
        final reminder = find.ancestor(
          of: find.text('Upcoming saved event'),
          matching: find.byType(Card),
        );
        final markReminder = find.descendant(
          of: reminder,
          matching: find.text('Mark read'),
        );
        await tester.scrollUntilVisible(markReminder, 100);
        await tester.pumpAndSettle();
        await tester.tap(markReminder);
        await tester.pumpAndSettle();
        expect(reminderRead, isTrue);
        expect(find.text('1 unread'), findsOneWidget);

        await tester.tap(find.byType(NavigationDestination).at(1));
        await tester.pumpAndSettle();
        expect(find.text('Tap a date to see its events.'), findsOneWidget);
        await tester.tap(find.bySemanticsLabel(RegExp('events scheduled')));
        await tester.pumpAndSettle();
        expect(find.text('1 event'), findsOneWidget);
        expect(find.text('Research Forum'), findsOneWidget);
        await tester.tap(find.byTooltip('Next month'));
        await tester.pumpAndSettle();

        await tester.tap(find.text('Submit'));
        await tester.pumpAndSettle();
        expect(
          find.text('Send your proposal for admin review.'),
          findsOneWidget,
        );
        final chooseDate = find.text('Choose date');
        await tester.scrollUntilVisible(
          chooseDate,
          100,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.tap(chooseDate);
        await tester.pumpAndSettle();
        expect(find.byType(DatePickerDialog), findsOneWidget);
      },
      () {
        return MockClient((request) async {
          if (request.url.path.endsWith('/login')) {
            return http.Response('{"token":"test-session"}', 200);
          }
          if (request.url.path.endsWith('/events/1/pin')) {
            expect(request.method, 'POST');
            saved = true;
            return http.Response('{"ok":true}', 200);
          }
          if (request.url.path.endsWith('/events/1/reminder-read')) {
            expect(request.method, 'POST');
            reminderRead = true;
            return http.Response('{"ok":true}', 200);
          }
          expect(request.url.path, endsWith('/data'));
          final pins = saved
              ? '[{"event_id":1,"reminder_for":${reminderRead ? '"$eventDate"' : 'null'}}]'
              : '[]';
          return http.Response('''
          {"user":{"id":1,"name":"Sample Student","admin":false},
           "events":[{"id":1,"title":"Research Forum","date":"$eventDate","status":"approved",
             "start":"09:00","end":"11:00","category":"Campus Event",
             "venue":"Campus Hall","organizer":"Research Office",
             "description":"A campus research event."}],
           "notices":[{"id":1,"is_read":false,"message":"Venue changed."}],
           "submissions":[],"pinned_events":$pins}
        ''', 200);
        });
      },
    );
  });

  testWidgets('admins review and approve proposals without a submission tab', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final sessionStore = MemoryCampusSessionStore();
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(360, 800);
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetPhysicalSize);
    var approved = false;
    var rejected = false;
    var profileSaved = false;
    var roleChanged = false;
    const pending = '''
      {"id":3,"title":"Robotics Meetup","description":"An event to review.",
       "date":"2026-12-10","start":"09:00","end":"11:00",
       "venue":"Campus Hall","organizer":"Robotics Club","status":"pending"}
    ''';
    const secondPending = '''
      {"id":4,"title":"Accessibility Talk","description":"A second event to review.",
       "date":"2026-12-11","start":"10:00","end":"11:00",
       "venue":"Library","organizer":"Student Council","status":"pending"}
    ''';

    await http.runWithClient(
      () async {
        await tester.pumpWidget(
          MaterialApp(
            theme: campusTheme,
            home: Campus(sessionStore: sessionStore),
          ),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.text('Sign in'));
        await tester.pumpAndSettle();
        expect(find.text('Submit'), findsNothing);
        expect(find.text('Robotics Meetup'), findsNothing);

        await tester.tap(find.text('Approvals'));
        await tester.pumpAndSettle();
        expect(find.text('2 pending'), findsOneWidget);
        await tester.tap(find.text('Robotics Meetup'));
        await tester.pumpAndSettle();
        expect(find.text('An event to review.'), findsOneWidget);
        expect(find.text('Reject'), findsOneWidget);
        await tester.tap(find.text('Reject'));
        await tester.pumpAndSettle();
        expect(find.text('Reject event?'), findsOneWidget);
        await tester.tap(find.text('Reject').last);
        await tester.pumpAndSettle();
        expect(find.text('Event rejected.'), findsOneWidget);
        expect(find.text('1 pending'), findsOneWidget);
        await tester.pump(const Duration(seconds: 4));
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(
          find.text('Accessibility Talk'),
          200,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.tap(find.text('Accessibility Talk'));
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.text('Approve'));
        await tester.tap(find.text('Approve').first);
        await tester.pumpAndSettle();
        expect(find.text('Approve event?'), findsOneWidget);
        await tester.tap(find.text('Approve').last);
        await tester.pumpAndSettle();
        expect(find.text('Event approved.'), findsOneWidget);
        await tester.scrollUntilVisible(
          find.text('0 pending'),
          -250,
          scrollable: find.byType(Scrollable).first,
        );
        expect(find.text('0 pending'), findsOneWidget);
        expect(approved, isTrue);
        final rolesHeading = find.text('Manage user roles · 1');
        await tester.scrollUntilVisible(
          rolesHeading,
          250,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.tap(find.byTooltip('Change user role'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Administrator').last);
        await tester.pumpAndSettle();
        await tester.tap(find.text('Change role'));
        await tester.pumpAndSettle();
        expect(roleChanged, isTrue);
        await tester.tap(find.byType(NavigationDestination).at(4));
        await tester.pumpAndSettle();
        expect(find.text('Campus Admin'), findsOneWidget);
        expect(find.text('My submissions'), findsNothing);
        await tester.tap(find.text('Edit profile'));
        await tester.pumpAndSettle();
        await tester.pump(const Duration(seconds: 4));
        await tester.pumpAndSettle();
        expect(find.text('Choose profile photo'), findsOneWidget);
        expect(find.text('admin@example.test'), findsOneWidget);
        await tester.enterText(
          find.byKey(const ValueKey('Edit profile/phone')),
          '09171234567',
        );
        final submit = find.text('Save profile');
        await tester.scrollUntilVisible(
          submit,
          200,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.ensureVisible(submit);
        await tester.pumpAndSettle();
        await tester.tap(submit);
        await tester.pumpAndSettle();
        expect(profileSaved, isTrue);
        expect(find.text('Edit profile'), findsOneWidget);
        expect(find.text('Approvals'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
      () => MockClient((request) async {
        final path = request.url.path;
        if (path.endsWith('/login')) {
          return http.Response('{"token":"admin-session","admin":true}', 200);
        }
        if (path.endsWith('/review/events/3')) {
          expect(request.method, 'POST');
          expect(request.body, contains('rejected'));
          rejected = true;
          return http.Response('{"ok":true}', 200);
        }
        if (path.endsWith('/review/events/4')) {
          expect(request.method, 'POST');
          expect(request.body, contains('approved'));
          approved = true;
          return http.Response('{"ok":true}', 200);
        }
        if (path.endsWith('/admin')) {
          final events = approved
              ? '[]'
              : rejected
              ? '[$secondPending]'
              : '[$pending,$secondPending]';
          return http.Response(
            '''{"events":$events,"access_requests":[],
            "venue_requests":[],"description_requests":[],"reports":[],
            "users":[{"id":7,"name":"Organizer","email":"organizer@example.test","admin":false}]}''',
            200,
          );
        }
        if (path.endsWith('/users/7/role')) {
          expect(request.method, 'POST');
          expect(request.body, contains('admin'));
          roleChanged = true;
          return http.Response('{"ok":true}', 200);
        }
        if (path.endsWith('/profile')) {
          expect(request.method, 'POST');
          expect(request.body, contains('09171234567'));
          profileSaved = true;
          return http.Response('{"ok":true}', 200);
        }
        expect(path, endsWith('/data'));
        final events = approved
            ? '[]'
            : rejected
            ? '[$secondPending]'
            : '[$pending,$secondPending]';
        return http.Response(
          '{"user":{"name":"Campus Admin","email":"admin@example.test","admin":true},"events":$events}',
          200,
        );
      }),
    );
  });
}
