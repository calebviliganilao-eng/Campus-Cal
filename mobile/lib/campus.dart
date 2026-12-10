import 'dart:convert';
import 'dart:async';
import 'dart:io';
import 'package:flutter/foundation.dart' show kReleaseMode;
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:file_picker/file_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'campus_theme.dart';

part 'campus_account.dart';

const developmentApiUrl = 'http://10.0.2.2:8000/api';
const productionApiUrl = 'https://backend-ten-psi-85.vercel.app/api';
const base = String.fromEnvironment(
  'API_URL',
  defaultValue: kReleaseMode ? productionApiUrl : developmentApiUrl,
);
const _sessionKey = 'campuscal_access_token';

abstract interface class CampusSessionStore {
  Future<String?> read();
  Future<void> write(String token);
  Future<void> clear();
}

class SecureCampusSessionStore implements CampusSessionStore {
  const SecureCampusSessionStore();
  static const _storage = FlutterSecureStorage();

  @override
  Future<String?> read() async {
    final token = await _storage.read(key: _sessionKey);
    if (token != null) return token;
    final legacy = await SharedPreferences.getInstance();
    final oldToken = legacy.getString(_sessionKey);
    if (oldToken != null) {
      await _storage.write(key: _sessionKey, value: oldToken);
      await legacy.remove(_sessionKey);
    }
    return oldToken;
  }

  @override
  Future<void> write(String token) =>
      _storage.write(key: _sessionKey, value: token);

  @override
  Future<void> clear() => _storage.delete(key: _sessionKey);
}

class CampusApiException implements Exception {
  const CampusApiException(this.message, [this.statusCode]);
  final String message;
  final int? statusCode;
  @override
  String toString() => message;
}

DateTime campusManilaNow() {
  final now = DateTime.now().toUtc().add(const Duration(hours: 8));
  return DateTime(
    now.year,
    now.month,
    now.day,
    now.hour,
    now.minute,
    now.second,
  );
}

class Campus extends StatefulWidget {
  const Campus({
    super.key,
    this.themeMode = ThemeMode.light,
    this.onThemeModeChanged,
    this.sessionStore = const SecureCampusSessionStore(),
  });
  final ThemeMode themeMode;
  final ValueChanged<ThemeMode>? onThemeModeChanged;
  final CampusSessionStore sessionStore;
  @override
  State<Campus> createState() => _CampusState();
}

class _CampusState extends State<Campus> {
  String token = '', page = 'Sign in', message = '', search = '', category = '';
  String eventFilter = 'upcoming';
  int visibleEventCount = 20;
  bool busy = false;
  bool sessionReady = false;
  bool approvalsLoading = false;
  String? approvalsError;
  Map data = {};
  Map? adminData;
  List? approvals;
  String eventOrigin = 'Dashboard';
  int avatarRevision = 0;
  DateTime day = campusManilaNow();
  DateTime? dataFetchedAt, approvalsFetchedAt;
  final values = <String, String>{};
  final files = <String, PlatformFile>{};
  final searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _restoreSession();
  }

  Future<void> _restoreSession() async {
    try {
      final savedToken = await widget.sessionStore.read();
      if (savedToken != null && savedToken.isNotEmpty) {
        token = savedToken;
        await run();
      }
    } catch (_) {
      if (mounted) message = 'Could not restore your session. Please sign in.';
    } finally {
      if (mounted) setState(() => sessionReady = true);
    }
  }

  @override
  void dispose() {
    searchController.dispose();
    super.dispose();
  }

  bool get isAdmin =>
      data['user']?['admin'] == true || data['user']?['admin'] == 1;
  Color get accentColor => Theme.of(context).brightness == Brightness.dark
      ? Theme.of(context).colorScheme.secondary
      : Theme.of(context).colorScheme.primary;
  List<String> get tabs => [
    'Dashboard',
    'Calendar',
    'Saved events',
    isAdmin ? 'Approvals' : 'Submit event',
    'Account',
  ];

  void selectTab(String next) {
    go(next);
    final now = DateTime.now();
    final stale =
        dataFetchedAt == null ||
        now.difference(dataFetchedAt!) > const Duration(seconds: 60);
    final approvalsStale =
        approvalsFetchedAt == null ||
        now.difference(approvalsFetchedAt!) > const Duration(seconds: 60);
    if (data.isEmpty ||
        stale ||
        (next == 'Approvals' && (approvals == null || approvalsStale))) {
      run();
    }
  }

  Future<void> refresh() => run();
  Future<Map> request(
    String path, {
    Map<String, String>? fields,
    bool delete = false,
  }) async {
    final uri = Uri.parse('$base/$path');
    final headers = {
      'Accept': 'application/json',
      if (token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
    late http.Response r;
    try {
      if (delete) {
        r = await http
            .delete(uri, headers: headers)
            .timeout(const Duration(seconds: 20));
      } else if (fields == null) {
        r = await http
            .get(uri, headers: headers)
            .timeout(const Duration(seconds: 20));
      } else {
        final req = http.MultipartRequest('POST', uri)
          ..headers.addAll(headers)
          ..fields.addAll(fields);
        final uploadKey = switch (path) {
          'events' => 'poster',
          'profile' => 'avatar',
          _ => null,
        };
        final uploadPath = files[uploadKey]?.path;
        if (uploadKey != null && uploadPath != null) {
          req.files.add(
            await http.MultipartFile.fromPath(uploadKey, uploadPath),
          );
        }
        r = await http.Response.fromStream(
          await req.send().timeout(const Duration(seconds: 20)),
        );
      }
    } on SocketException {
      throw const CampusApiException(
        'Could not connect to CampusCal. Check your internet connection and try again.',
      );
    } on TimeoutException {
      throw const CampusApiException(
        'CampusCal is taking too long to respond. Please try again.',
      );
    } on http.ClientException {
      throw const CampusApiException(
        'Could not connect securely to CampusCal. Check your connection and try again.',
      );
    }
    dynamic decoded;
    try {
      decoded = r.body.isEmpty ? null : jsonDecode(r.body);
    } on FormatException {
      throw const CampusApiException(
        'CampusCal is temporarily unavailable. Please try again shortly.',
      );
    }
    final body = decoded is Map ? decoded : <dynamic, dynamic>{};
    if (r.statusCode >= 400) {
      final errors = body['errors'];
      final detail = errors is Map
          ? errors.values
                .expand((value) => value is List ? value : [value])
                .join(' ')
          : body['message'];
      final friendly = switch (r.statusCode) {
        401 => 'Your session has expired. Please sign in again.',
        403 => 'You do not have permission to do that.',
        404 => 'That CampusCal item could not be found.',
        429 => 'Too many attempts. Please wait a moment and try again.',
        >= 500 =>
          'CampusCal is temporarily unavailable. Please try again shortly.',
        _ =>
          detail?.toString().trim().isNotEmpty == true
              ? detail.toString()
              : 'CampusCal could not complete that request.',
      };
      throw CampusApiException(friendly, r.statusCode);
    }
    return body;
  }

  void go(String next) {
    setState(() {
      page = next;
      values.clear();
      files.clear();
      message = '';
    });
  }

  Future<void> run({
    String? path,
    Map<String, String>? fields,
    bool delete = false,
  }) async {
    if (busy || (path == 'events' && isAdmin)) return;
    setState(() {
      busy = true;
      message = '';
      if (page == 'Approvals') {
        approvalsLoading = true;
        approvalsError = null;
      }
    });
    try {
      final response = path == null
          ? {}
          : await request(
              path,
              fields: fields ?? Map.of(values),
              delete: delete,
            );
      if (path == 'profile' && files.containsKey('avatar')) {
        avatarRevision = DateTime.now().microsecondsSinceEpoch;
      }
      if (path == 'logout') {
        token = '';
        await widget.sessionStore.clear();
        data = {};
        adminData = null;
        approvals = null;
        category = '';
        search = '';
        avatarRevision = 0;
        searchController.clear();
        go('Sign in');
      }
      final signingIn = response['token'] != null;
      if (signingIn) {
        token = response['token'].toString();
        await widget.sessionStore.write(token);
      }
      if (token.isNotEmpty) {
        try {
          data = await request('data');
          dataFetchedAt = DateTime.now();
        } catch (_) {
          if (signingIn) {
            token = '';
            await widget.sessionStore.clear();
          }
          rethrow;
        }
        if (!mounted) return;
        if (signingIn || (path == null && page == 'Sign in')) go('Dashboard');
        if (isAdmin && page == 'Submit event') go('Approvals');
        if (!isAdmin && page == 'Approvals') go('Dashboard');
        if (page == 'Approvals') {
          final result = await request('admin');
          adminData = result;
          approvals = result['events'] as List? ?? [];
          approvalsFetchedAt = DateTime.now();
        }
      }
      if (['events', 'profile'].contains(path)) {
        go('Account');
      }
      if (path == 'reset' && response['ok'] == true) go('Sign in');
      message =
          response['message'] ??
          switch (path) {
            null => '',
            'login' || 'logout' => '',
            'register' => 'Account created.',
            'reset' => 'Password reset. Please sign in.',
            'profile' => 'Profile saved.',
            _
                when path.startsWith('review/events/') &&
                    fields?['status'] == 'rejected' =>
              'Event rejected.',
            _ when path.startsWith('review/events/') => 'Event approved.',
            _
                when path == 'read' ||
                    path.endsWith('/read') ||
                    path.endsWith('/reminder-read') =>
              '',
            _ when path.endsWith('/pin') =>
              delete ? 'Saved event removed.' : 'Event saved.',
            _ when path.startsWith('users/') => 'User role updated.',
            _ when path.endsWith('/resolve') => 'Report marked resolved.',
            _ => 'Saved.',
          };
      if (path != null && mounted) {
        final messenger = ScaffoldMessenger.maybeOf(context);
        if (messenger != null && message.isNotEmpty) {
          messenger.showSnackBar(
            SnackBar(
              content: Text(message),
              duration: const Duration(seconds: 3),
            ),
          );
        }
        message = '';
      }
    } catch (e) {
      if (e is CampusApiException && e.statusCode == 401 && token.isNotEmpty) {
        token = '';
        data = {};
        adminData = null;
        approvals = null;
        dataFetchedAt = null;
        await widget.sessionStore.clear();
        page = 'Sign in';
      }
      message = e.toString();
      if (page == 'Approvals') {
        approvalsError = message;
        message = '';
      } else if (mounted) {
        final messenger = ScaffoldMessenger.maybeOf(context);
        if (messenger != null && message.isNotEmpty) {
          messenger.showSnackBar(
            SnackBar(
              content: Text(message),
              duration: const Duration(seconds: 3),
            ),
          );
        }
        message = '';
      }
    } finally {
      if (mounted) {
        setState(() {
          busy = false;
          approvalsLoading = false;
        });
      }
    }
  }

  Widget field(String name, {String? initial, String? label}) {
    if (initial != null) values.putIfAbsent(name, () => initial);
    return TextFormField(
      key: ValueKey('$page/$name'),
      initialValue: values[name],
      decoration: InputDecoration(
        labelText:
            label ??
            switch (name) {
              'title' => 'Event title',
              'name' => 'Full name',
              'start' => 'Start time',
              'end' => 'End time',
              _ => name[0].toUpperCase() + name.substring(1),
            },
      ),
      enabled: !busy,
      keyboardType: name == 'phone' ? TextInputType.phone : null,
      obscureText: name == 'password',
      minLines: name == 'description' || name == 'bio' ? 3 : 1,
      maxLines: name == 'description' || name == 'bio' ? 5 : 1,
      maxLength: name == 'bio' ? 500 : null,
      onChanged: (v) => values[name] = v,
    );
  }

  Widget button(String label, VoidCallback fn) =>
      OutlinedButton(onPressed: busy ? null : fn, child: Text(label));
  Widget upload(String name) => OutlinedButton.icon(
    icon: const Icon(Icons.image_outlined),
    label: Text(
      files[name]?.name ??
          (name == 'avatar' ? 'Choose profile photo' : 'Choose event poster'),
    ),
    onPressed: busy
        ? null
        : () async {
            final pick = await FilePicker.pickFiles(
              type: FileType.custom,
              allowedExtensions: ['png', 'jpg', 'jpeg', 'webp'],
            );
            if (pick.isEmpty) return;
            final selected = pick.single;
            final size = await selected.length();
            if (!mounted) return;
            setState(() {
              if (size == null || selected.path == null) {
                message = 'This image could not be opened.';
                return;
              }
              if (size > 3 * 1024 * 1024) {
                message = 'Choose an image up to 3 MB.';
                return;
              }
              files[name] = selected;
              message = '';
            });
          },
  );
  List get events => (data['events'] as List? ?? [])
      .where((event) => event['status'] != 'pending')
      .toList();
  DateTime? eventMoment(Map event, String key) {
    final parts = '${event['date'] ?? ''} ${event[key] ?? '00:00'}'.split(
      RegExp(r'[- :T]'),
    );
    if (parts.length < 5) return null;
    final values = parts.take(5).map(int.tryParse).toList();
    if (values.any((value) => value == null)) return null;
    return DateTime(values[0]!, values[1]!, values[2]!, values[3]!, values[4]!);
  }

  String date(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
  String displayDate(Object? raw) {
    final parsed = DateTime.tryParse(raw?.toString() ?? '');
    return parsed == null
        ? raw?.toString() ?? ''
        : MaterialLocalizations.of(context).formatMediumDate(parsed);
  }

  Widget panel(List<Widget> children) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: children,
      ),
    ),
  );

  Widget heading(String title, {String? detail}) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        title,
        style: const TextStyle(
          fontSize: 28,
          fontWeight: FontWeight.w800,
          letterSpacing: -.9,
        ),
      ),
      if (detail != null)
        Text(
          detail,
          style: TextStyle(
            color: Theme.of(context).colorScheme.onSurfaceVariant,
          ),
        ),
    ],
  );

  Widget helperText(String value) => Text(
    value,
    style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
  );

  Widget poster(Map e, {bool pending = false}) {
    final path =
        e['poster_url'] ??
        (e['poster'] == null ? null : '/storage/${e['poster']}');
    Widget placeholder() => AspectRatio(
      aspectRatio: 16 / 9,
      child: ColoredBox(
        color: Theme.of(context).colorScheme.surfaceContainerHigh,
        child: Icon(
          Icons.image_outlined,
          color: Theme.of(context).colorScheme.onSurfaceVariant,
        ),
      ),
    );
    if ((pending && e['id'] == null) || (!pending && path == null)) {
      return placeholder();
    }
    return AspectRatio(
      aspectRatio: 16 / 9,
      child: Image.network(
        pending
            ? '$base/events/${e['id']}/poster'
            : Uri.parse(base).resolve(path.toString()).toString(),
        headers: pending ? {'Authorization': 'Bearer $token'} : null,
        semanticLabel: 'Poster for ${e['title'] ?? 'campus event'}',
        width: double.infinity,
        fit: BoxFit.cover,
        loadingBuilder: (_, child, progress) => progress == null
            ? child
            : ColoredBox(
                color: Theme.of(context).colorScheme.surfaceContainerHigh,
                child: const Center(
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
              ),
        errorBuilder: (_, _, _) => placeholder(),
      ),
    );
  }

  void openEvent(Map e) {
    if (busy) return;
    eventOrigin = page;
    go('Event ${e['id']}');
  }

  Widget event(Map e) => Card(
    child: InkWell(
      onTap: busy ? null : () => openEvent(e),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          poster(e),
          ListTile(
            title: Text(
              e['title']?.toString() ?? 'Untitled event',
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            subtitle: Text(
              "${displayDate(e['date'])} · ${displayTime(e['start'])}${e['venue'] == null ? '' : ' · ${e['venue']}'}${e['status'] == 'cancelled' ? ' · Cancelled' : ''}",
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
            trailing: const Icon(Icons.chevron_right_rounded),
          ),
        ],
      ),
    ),
  );

  List<Widget> dashboard() {
    final today = campusManilaNow();
    final scheduled = events
        .where((e) => e['date'] == date(today) && e['status'] != 'cancelled')
        .length;
    final categories = events
        .map((e) => e['category'])
        .whereType<String>()
        .where((c) => c.isNotEmpty)
        .toSet();
    final selected = categories.contains(category) ? category : '';
    final matching = events
        .where(
          (e) =>
              (selected.isEmpty || e['category'] == selected) &&
              "${e['title']} ${e['venue']} ${e['description']}"
                  .toLowerCase()
                  .contains(search.trim().toLowerCase()) &&
              _matchesEventFilter(e, today),
        )
        .toList();
    matching.sort((a, b) {
      final left = eventMoment(a, 'start') ?? DateTime(2100);
      final right = eventMoment(b, 'start') ?? DateTime(2100);
      return eventFilter == 'past'
          ? right.compareTo(left)
          : left.compareTo(right);
    });
    return [
      Card(
        color: Theme.of(context).colorScheme.primary,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        child: InkWell(
          onTap: busy
              ? null
              : () {
                  day = today;
                  go('Calendar');
                },
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  MaterialLocalizations.of(context).formatFullDate(today),
                  style: const TextStyle(
                    color: campusGold,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Today at MSU-IIT',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 25,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        '$scheduled scheduled events',
                        style: const TextStyle(color: Colors.white),
                      ),
                    ),
                    const Icon(Icons.arrow_forward_rounded, color: campusGold),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
      heading(switch (eventFilter) {
        'ongoing' => 'Happening now',
        'past' => 'Past events',
        'all' => 'All campus events',
        _ => 'Upcoming events',
      }),
      Wrap(
        spacing: 8,
        runSpacing: 4,
        children: [
          for (final (key, label) in [
            ('upcoming', 'Upcoming'),
            ('ongoing', 'Ongoing'),
            ('past', 'Past'),
            ('all', 'All'),
          ])
            ChoiceChip(
              label: Text(label),
              selected: eventFilter == key,
              onSelected: busy
                  ? null
                  : (_) => setState(() {
                      eventFilter = key;
                      visibleEventCount = 20;
                    }),
            ),
        ],
      ),
      TextField(
        controller: searchController,
        decoration: const InputDecoration(
          labelText: 'Search events',
          prefixIcon: Icon(Icons.search_rounded),
          hintText: 'Title, organizer or venue',
        ),
        onChanged: (v) => setState(() {
          search = v;
          visibleEventCount = 20;
        }),
      ),
      InputDecorator(
        decoration: const InputDecoration(prefixIcon: Icon(Icons.tune_rounded)),
        child: DropdownButtonHideUnderline(
          child: DropdownButton<String>(
            value: selected,
            isExpanded: true,
            isDense: true,
            items: [
              const DropdownMenuItem(value: '', child: Text('All categories')),
              for (final c in categories)
                DropdownMenuItem(
                  value: c,
                  child: Text(c, overflow: TextOverflow.ellipsis),
                ),
            ],
            onChanged: (v) => setState(() {
              category = v ?? '';
              visibleEventCount = 20;
            }),
          ),
        ),
      ),
      if (matching.isEmpty)
        panel([
          Icon(Icons.event_busy_outlined, color: accentColor, size: 28),
          const SizedBox(height: 8),
          Text(switch (eventFilter) {
            'ongoing' => 'No events are happening right now.',
            'past' => 'No past events are available.',
            _ => 'No upcoming events match your filters.',
          }, textAlign: TextAlign.center),
          TextButton(
            onPressed: busy ? null : () => selectTab('Calendar'),
            child: const Text('Browse calendar'),
          ),
        ]),
      for (final e in matching.take(visibleEventCount)) event(e),
      if (matching.length > visibleEventCount)
        TextButton.icon(
          onPressed: () => setState(() => visibleEventCount += 20),
          icon: const Icon(Icons.expand_more_rounded),
          label: Text(
            'Show ${matching.length - visibleEventCount} more events',
          ),
        ),
    ];
  }

  bool _matchesEventFilter(Map event, DateTime now) {
    if (eventFilter == 'all') return true;
    if (event['status'] == 'cancelled') return false;
    final start = eventMoment(event, 'start');
    final end = eventMoment(event, 'end');
    if (start == null || end == null) return false;
    return switch (eventFilter) {
      'ongoing' => !now.isBefore(start) && !now.isAfter(end),
      'past' => now.isAfter(end),
      _ => start.isAfter(now),
    };
  }

  List<Widget> calendar() {
    final local = MaterialLocalizations.of(context);
    final today = campusManilaNow();
    final start = DateTime(day.year, day.month).weekday % 7;
    final days = DateTime(day.year, day.month + 1, 0).day;
    final eventDates = events.map((e) => e['date']).toSet();
    final selectedEvents = events.where((e) => e['date'] == date(day)).toList();
    return [
      heading('Calendar', detail: 'Tap a date to see its events.'),
      panel([
        Row(
          children: [
            Expanded(
              child: Text(
                local.formatMonthYear(day),
                style: const TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 19,
                ),
              ),
            ),
            IconButton(
              tooltip: 'Previous month',
              onPressed: () =>
                  setState(() => day = DateTime(day.year, day.month - 1)),
              icon: const Icon(Icons.chevron_left_rounded),
            ),
            IconButton(
              tooltip: 'Next month',
              onPressed: () =>
                  setState(() => day = DateTime(day.year, day.month + 1)),
              icon: const Icon(Icons.chevron_right_rounded),
            ),
          ],
        ),
        const Divider(height: 10),
        Row(
          children: [
            for (final name in local.narrowWeekdays)
              Expanded(child: Center(child: helperText(name))),
          ],
        ),
        const SizedBox(height: 4),
        GridView.builder(
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 7,
            mainAxisExtent: 48,
          ),
          itemCount: start + days,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemBuilder: (_, index) => index < start
              ? const SizedBox()
              : dayButton(
                  DateTime(day.year, day.month, index - start + 1),
                  today,
                  eventDates,
                ),
        ),
      ]),
      Row(
        children: [
          Expanded(
            child: Text(
              local.formatFullDate(day),
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
            ),
          ),
          Text(
            '${selectedEvents.length} ${selectedEvents.length == 1 ? 'event' : 'events'}',
          ),
          TextButton(
            onPressed: () => setState(() => day = today),
            child: const Text('Today'),
          ),
        ],
      ),
      if (selectedEvents.isEmpty)
        panel([helperText('No events on this date.')]),
      for (final e in selectedEvents)
        Card(
          child: ListTile(
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 14,
              vertical: 4,
            ),
            leading: DecoratedBox(
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.secondaryContainer,
                borderRadius: BorderRadius.circular(9),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 7),
                child: Text(
                  displayTime(e['start']),
                  style: TextStyle(
                    color: Theme.of(context).colorScheme.onSecondaryContainer,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
            title: Text(
              e['title'],
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            subtitle: Text(
              "${e['venue']}${e['status'] == 'cancelled' ? ' · Cancelled' : ''}",
            ),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: busy ? null : () => openEvent(e),
          ),
        ),
    ];
  }

  List<Widget> savedEventsPage() {
    final pins = data['pinned_events'] as List? ?? [];
    final saved =
        events
            .where(
              (event) => pins.any(
                (pin) => pin['event_id'].toString() == event['id'].toString(),
              ),
            )
            .toList()
          ..sort(
            (a, b) => (eventMoment(a, 'start') ?? DateTime(2100)).compareTo(
              eventMoment(b, 'start') ?? DateTime(2100),
            ),
          );
    return [
      heading('Saved events', detail: 'Events you’ve bookmarked for later.'),
      if (saved.isEmpty)
        panel([
          Icon(Icons.bookmark_border_rounded, size: 32, color: accentColor),
          const SizedBox(height: 8),
          const Text('No saved events yet.', textAlign: TextAlign.center),
          helperText(
            'Save an approved event to keep it here and get its reminder.',
          ),
          TextButton(
            onPressed: busy ? null : () => selectTab('Dashboard'),
            child: const Text('Explore events'),
          ),
        ]),
      for (final e in saved)
        Card(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              poster(e),
              Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      e['title']?.toString() ?? 'Untitled event',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 17,
                      ),
                    ),
                    const SizedBox(height: 5),
                    helperText(
                      '${displayDate(e['date'])} · ${displayTime(e['start'])}–${displayTime(e['end'])}',
                    ),
                    helperText(e['venue']?.toString() ?? 'Venue not set'),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TextButton.icon(
                            onPressed: busy ? null : () => openEvent(e),
                            icon: const Icon(Icons.open_in_new_rounded),
                            label: const Text('View details'),
                          ),
                        ),
                        Expanded(child: saveEventButton(e)),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
    ];
  }

  Widget dayButton(DateTime candidate, DateTime today, Set eventDates) {
    final selected = day.day == candidate.day;
    final current = date(candidate) == date(today);
    final hasEvents = eventDates.contains(date(candidate));
    void select() => setState(() => day = candidate);
    return Semantics(
      button: true,
      selected: selected,
      onTap: select,
      label:
          "${MaterialLocalizations.of(context).formatFullDate(candidate)}${hasEvents ? ', events scheduled' : ''}",
      excludeSemantics: true,
      child: Material(
        color: selected
            ? Theme.of(context).colorScheme.primary
            : Colors.transparent,
        shape: CircleBorder(
          side: current && !selected
              ? BorderSide(color: accentColor)
              : BorderSide.none,
        ),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: select,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                '${candidate.day}',
                style: TextStyle(
                  color: selected
                      ? Colors.white
                      : Theme.of(context).colorScheme.onSurface,
                  fontWeight: selected || current
                      ? FontWeight.w800
                      : FontWeight.w500,
                ),
              ),
              const SizedBox(height: 1),
              SizedBox(
                width: 4,
                height: 4,
                child: hasEvents
                    ? const DecoratedBox(
                        decoration: BoxDecoration(
                          color: campusGold,
                          shape: BoxShape.circle,
                        ),
                      )
                    : null,
              ),
            ],
          ),
        ),
      ),
    );
  }

  String displayTime(Object? raw) {
    final time = raw?.toString() ?? '';
    final parts = time.split(':');
    if (parts.length < 2) return time;
    final hour = int.tryParse(parts[0]), minute = int.tryParse(parts[1]);
    if (hour == null || minute == null) return time;
    return MaterialLocalizations.of(context).formatTimeOfDay(
      TimeOfDay(hour: hour, minute: minute),
      alwaysUse24HourFormat: false,
    );
  }

  Widget schedulePicker(String key, String label) {
    final value = values[key];
    return OutlinedButton.icon(
      icon: Icon(
        key == 'date' ? Icons.calendar_today_outlined : Icons.schedule_rounded,
        size: 18,
      ),
      label: Text(value ?? label),
      onPressed: busy
          ? null
          : () async {
              if (key == 'date') {
                final picked = await showDatePicker(
                  context: context,
                  initialDate:
                      DateTime.tryParse(value ?? '') ?? campusManilaNow(),
                  firstDate: DateTime(1900),
                  lastDate: DateTime(2200),
                );
                if (mounted && picked != null) {
                  setState(() => values[key] = date(picked));
                }
                return;
              }
              final parts = value?.split(':');
              final picked = await showTimePicker(
                context: context,
                initialTime: parts == null
                    ? TimeOfDay(hour: key == 'start' ? 9 : 10, minute: 0)
                    : TimeOfDay(
                        hour: int.parse(parts[0]),
                        minute: int.parse(parts[1]),
                      ),
              );
              if (mounted && picked != null) {
                setState(
                  () => values[key] =
                      "${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}",
                );
              }
            },
    );
  }

  List<Widget> proposal() => [
    heading('Submit event', detail: 'Send your proposal for admin review.'),
    panel([
      const Text(
        'Event details',
        style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
      ),
      for (final key in ['title', 'description', 'category', 'organizer']) ...[
        const SizedBox(height: 10),
        field(key),
      ],
    ]),
    panel([
      const Text(
        'Schedule and venue',
        style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
      ),
      const SizedBox(height: 10),
      field('venue'),
      const SizedBox(height: 6),
      schedulePicker('date', 'Choose date'),
      Row(
        children: [
          Expanded(child: schedulePicker('start', 'Starts at')),
          const SizedBox(width: 8),
          Expanded(child: schedulePicker('end', 'Ends at')),
        ],
      ),
    ]),
    panel([
      const Text(
        'Event poster',
        style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
      ),
      helperText('JPG, PNG or WebP · Up to 3 MB'),
      const SizedBox(height: 8),
      upload('poster'),
    ]),
    FilledButton.icon(
      onPressed: busy ? null : () => run(path: 'events'),
      icon: const Icon(Icons.arrow_forward_rounded),
      label: const Text('Submit for review'),
    ),
  ];

  Future<void> reviewEvent(Map event, String status) async {
    final approve = status == 'approved';
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(approve ? 'Approve event?' : 'Reject event?'),
        content: Text(
          'You are about to ${approve ? 'approve' : 'reject'} “${event['title'] ?? 'this event'}”.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(approve ? 'Approve' : 'Reject'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await run(
        path: 'review/events/${event['id']}',
        fields: {'status': status},
      );
    }
  }

  Future<void> reviewRequest(String title, String path, String status) async {
    final approve = status == 'approved';
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(approve ? 'Approve request?' : 'Reject request?'),
        content: Text(
          'You are about to ${approve ? 'approve' : 'reject'} “$title”.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(approve ? 'Approve' : 'Reject'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await run(path: path, fields: {'status': status});
    }
  }

  Widget reviewRequestCard(
    String title,
    String subtitle,
    String path, {
    List<Widget> details = const [],
  }) => Card(
    child: Padding(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          helperText(subtitle),
          ...details,
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: FilledButton(
                  onPressed: busy
                      ? null
                      : () => reviewRequest(title, path, 'approved'),
                  child: const Text('Approve'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton(
                  onPressed: busy
                      ? null
                      : () => reviewRequest(title, path, 'rejected'),
                  child: const Text('Reject'),
                ),
              ),
            ],
          ),
        ],
      ),
    ),
  );

  List<Widget> reviewRequestSection(
    String title,
    List? rows,
    String path, {
    required String Function(Map) nameOf,
    required String Function(Map) summaryOf,
    List<Widget> Function(Map)? detailsOf,
  }) {
    final items = rows ?? const [];
    if (items.isEmpty) return [];
    return [
      panel([
        Text(
          '$title · ${items.length}',
          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
        ),
      ]),
      for (final item in items)
        reviewRequestCard(
          nameOf(item),
          summaryOf(item),
          '$path/${item['id']}',
          details: detailsOf?.call(item) ?? const [],
        ),
    ];
  }

  Future<void> changeRole(Map user, String role) async {
    final label = role == 'admin' ? 'Administrator' : 'Student / Organizer';
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Change account role?'),
        content: Text('Change ${user['name']} to $label?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Change role'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await run(path: 'users/${user['id']}/role', fields: {'role': role});
    }
  }

  Widget userRolesSection(List? users) => panel([
    Text(
      'Manage user roles · ${users?.length ?? 0}',
      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
    ),
    helperText(
      'Administrators can assign administrator access or standard student / organizer access.',
    ),
    for (final user in users ?? const [])
      ListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(user['name']?.toString() ?? 'CampusCal user'),
        subtitle: Text(user['email']?.toString() ?? ''),
        trailing: PopupMenuButton<String>(
          tooltip: 'Change user role',
          enabled:
              !busy && user['id'].toString() != accountUser['id'].toString(),
          onSelected: (role) => changeRole(user, role),
          itemBuilder: (_) => const [
            PopupMenuItem(value: 'student', child: Text('Student / Organizer')),
            PopupMenuItem(value: 'admin', child: Text('Administrator')),
          ],
          child: accountTag(
            user['admin'] == true || user['admin'] == 1
                ? 'Administrator'
                : 'Student / Organizer',
          ),
        ),
      ),
  ]);

  List<Widget> approvalQueue() {
    final queue = approvals;
    final admin = adminData ?? {};
    return [
      heading(
        'Approvals',
        detail: 'Review student and organizer event proposals.',
      ),
      if (approvalsLoading && queue == null)
        panel([
          for (var i = 0; i < 3; i++) ...[
            Container(
              height: 18,
              width: double.infinity,
              color: Theme.of(context).colorScheme.surfaceContainerHigh,
            ),
            const SizedBox(height: 10),
            Container(
              height: 68,
              width: double.infinity,
              color: Theme.of(context).colorScheme.surfaceContainerHigh,
            ),
            if (i < 2) const SizedBox(height: 14),
          ],
          const SizedBox(height: 10),
          helperText('Loading proposals…'),
        ])
      else if (approvalsError != null)
        panel([
          const Text(
            'Could not load proposals',
            style: TextStyle(fontWeight: FontWeight.w800),
          ),
          helperText(approvalsError!),
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              onPressed: busy ? null : () => run(),
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('Try again'),
            ),
          ),
        ])
      else if (queue != null)
        panel([
          Text(
            '${queue.length} pending',
            style: TextStyle(
              color: accentColor,
              fontSize: 17,
              fontWeight: FontWeight.w800,
            ),
          ),
          if (queue.isEmpty) ...[
            const SizedBox(height: 10),
            Icon(
              Icons.task_alt_rounded,
              size: 32,
              color: Theme.of(context).colorScheme.secondary,
            ),
            const SizedBox(height: 6),
            helperText('You’re all caught up. New proposals will appear here.'),
          ],
        ]),
      for (final e in queue ?? [])
        Card(
          child: ExpansionTile(
            key: PageStorageKey('approval-event-${e['id']}'),
            leading: Icon(Icons.fact_check_outlined, color: accentColor),
            title: Text(
              e['title']?.toString() ?? 'Untitled event',
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            subtitle: Text(
              "${displayDate(e['date'])} · ${e['venue'] ?? 'Venue not set'}",
            ),
            childrenPadding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
            expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: poster(e, pending: true),
              ),
              const SizedBox(height: 10),
              Text(e['description']?.toString() ?? 'No description provided.'),
              const SizedBox(height: 6),
              helperText(
                "${e['organizer'] ?? 'Organizer not set'} · ${displayTime(e['start'])}–${displayTime(e['end'])}",
              ),
              if (e['author'] != null)
                helperText("Submitted by ${e['author']}"),
              const SizedBox(height: 8),
              FilledButton.icon(
                onPressed: busy ? null : () => reviewEvent(e, 'approved'),
                icon: const Icon(Icons.check_rounded),
                label: const Text('Approve'),
              ),
              OutlinedButton.icon(
                onPressed: busy ? null : () => reviewEvent(e, 'rejected'),
                icon: const Icon(Icons.close_rounded),
                label: const Text('Reject'),
              ),
            ],
          ),
        ),
      ...reviewRequestSection(
        'Administrator access requests',
        admin['access_requests'] as List?,
        'review/access_requests',
        nameOf: (item) =>
            item['requester_name']?.toString() ?? 'Access request',
        summaryOf: (item) => item['requester_email']?.toString() ?? '',
        detailsOf: (item) => [
          helperText('Campus ID: ${item['campus_id'] ?? 'Not provided'}'),
        ],
      ),
      ...reviewRequestSection(
        'Venue change requests',
        admin['venue_requests'] as List?,
        'venue-review',
        nameOf: (item) => item['title']?.toString() ?? 'Venue change',
        summaryOf: (item) =>
            '${item['author'] ?? 'Organizer'} · ${displayDate(item['event_date'])}',
        detailsOf: (item) => [
          helperText('Requested venue: ${item['to_venue'] ?? 'Not provided'}'),
          helperText(
            '${displayTime(item['event_start'])}–${displayTime(item['event_end'])}',
          ),
        ],
      ),
      ...reviewRequestSection(
        'Description change requests',
        admin['description_requests'] as List?,
        'description-review',
        nameOf: (item) =>
            item['event_title']?.toString() ?? 'Description change',
        summaryOf: (item) =>
            '${item['author'] ?? 'Organizer'} · ${displayDate(item['event_date'])}',
        detailsOf: (item) => [
          helperText('Current: ${item['current_description'] ?? ''}'),
          helperText('Proposed: ${item['proposed_description'] ?? ''}'),
        ],
      ),
      for (final report in admin['reports'] as List? ?? const [])
        panel([
          Row(
            children: [
              Expanded(
                child: Text(
                  '${report['category'] ?? 'Report'} · ${report['title'] ?? 'Website report'}',
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
              accountTag(
                report['status']?.toString() ?? 'open',
                gold: report['status'] == 'open',
              ),
            ],
          ),
          helperText(
            '${report['reporter_name'] ?? 'CampusCal user'} · ${report['reporter_email'] ?? ''}',
          ),
          const SizedBox(height: 6),
          Text(report['description']?.toString() ?? ''),
          if (report['status'] == 'open')
            Align(
              alignment: Alignment.centerRight,
              child: OutlinedButton(
                onPressed: busy
                    ? null
                    : () => run(
                        path: 'reports/${report['id']}/resolve',
                        fields: {},
                      ),
                child: const Text('Mark resolved'),
              ),
            ),
        ]),
      if (adminData != null) userRolesSection(admin['users'] as List?),
    ];
  }

  List<Widget> content() {
    if (page == 'Dashboard') return dashboard();
    if (page == 'Calendar') return calendar();
    if (page == 'Saved events') return savedEventsPage();
    if (page == 'Approvals' && isAdmin) return approvalQueue();
    if (page == 'Submit event' && !isAdmin) return proposal();
    if (page == 'Edit profile') return editProfile();
    if (page == 'Notifications') {
      return accountNotifications(showAll: true);
    }
    if (page.startsWith('Event ')) {
      final e = events.firstWhere(
        (e) => 'Event ${e['id']}' == page,
        orElse: () => null,
      );
      if (e == null) {
        return [
          panel([const Text('This event is no longer available.')]),
        ];
      }
      return [
        heading(
          e['title'],
          detail:
              "${e['category']}${e['status'] == 'cancelled' ? ' · Cancelled' : ''}",
        ),
        Card(child: poster(e)),
        panel([
          Text(
            e['venue'],
            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
          ),
          helperText(
            "${e['date']} · ${displayTime(e['start'])}–${displayTime(e['end'])}",
          ),
          if (e['previous_venue'] != null)
            helperText("Previous venue: ${e['previous_venue']}"),
          helperText(e['organizer']),
          const Divider(height: 22),
          Text(e['description']),
        ]),
        if (e['status'] == 'approved') saveEventButton(e),
      ];
    }
    return accountDashboard();
  }

  Widget authScreen() {
    final register = page == 'Register';
    final forgot = page == 'Forgot password';
    final reset = page == 'Reset password';
    final brandInk = Theme.of(context).brightness == Brightness.dark
        ? campusGold
        : campusMaroon;
    final form = Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Semantics(
            label: 'CampusCal',
            child: ExcludeSemantics(
              child: Container(
                decoration: BoxDecoration(
                  border: Border.all(color: campusGold),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Padding(
                      padding: EdgeInsets.symmetric(horizontal: 6),
                      child: Text(
                        'Campus',
                        style: TextStyle(
                          fontFamily: 'serif',
                          fontStyle: FontStyle.italic,
                          fontSize: 24,
                          color: brandInk,
                        ),
                      ),
                    ),
                    Container(
                      color: campusMaroon,
                      padding: const EdgeInsets.symmetric(horizontal: 5),
                      child: const Text(
                        'Cal',
                        style: TextStyle(
                          fontFamily: 'serif',
                          fontSize: 24,
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          Text(
            'MSU-IIT',
            style: TextStyle(
              letterSpacing: 2,
              fontWeight: FontWeight.bold,
              color: brandInk,
            ),
          ),
          const SizedBox(height: 18),
          Text(
            register
                ? 'Create your CampusCal account'
                : forgot
                ? 'Recover your account'
                : 'Sign in to CampusCal',
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 18),
          for (final name in [
            if (register) 'name',
            'email',
            if (reset) 'token',
            if (!forgot) 'password',
          ])
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: TextFormField(
                key: ValueKey('$page/$name'),
                decoration: InputDecoration(
                  border: const OutlineInputBorder(),
                  helperMaxLines: 3,
                  helperText: register && name == 'email'
                      ? 'Use your @g.msuiit.edu.ph email address.'
                      : register && name == 'password'
                      ? '10–128 characters with uppercase, lowercase, numbers, and symbols.'
                      : null,
                  labelText: {
                    'name': 'Full name',
                    'email': 'Email',
                    'token': 'Reset token from your email',
                    'password': 'Password',
                  }[name],
                ),
                obscureText: name == 'password',
                keyboardType: name == 'email'
                    ? TextInputType.emailAddress
                    : TextInputType.text,
                onChanged: (v) => values[name] = v,
              ),
            ),
          Align(
            alignment: Alignment.centerRight,
            child: FilledButton(
              onPressed: busy
                  ? null
                  : () => run(
                      path: register
                          ? 'register'
                          : forgot
                          ? 'forgot'
                          : reset
                          ? 'reset'
                          : 'login',
                    ),
              child: Text(
                register
                    ? 'Register'
                    : forgot
                    ? 'Send reset link'
                    : reset
                    ? 'Reset password'
                    : 'Sign in',
              ),
            ),
          ),
          if (token.isNotEmpty)
            TextButton.icon(
              onPressed: busy ? null : () => run(),
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('Retry connection'),
            ),
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            children: [
              if (forgot)
                TextButton(
                  onPressed: busy ? null : () => go('Reset password'),
                  child: const Text('I have a reset token'),
                ),
              if (reset)
                TextButton(
                  onPressed: busy ? null : () => go('Forgot password'),
                  child: const Text('Request another reset link'),
                ),
              for (final p in ['Forgot password', 'Register', 'Sign in'])
                if (p != page)
                  TextButton(
                    onPressed: busy ? null : () => go(p),
                    child: Text(p),
                  ),
            ],
          ),
          if (busy) const LinearProgressIndicator(),
          if (message.isNotEmpty) Text(message),
        ],
      ),
    );
    return Scaffold(
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, limits) {
            final wide = limits.maxWidth >= 680 && limits.maxHeight >= 700;
            final photo = Image.asset(
              'assets/graduation.jpg',
              fit: BoxFit.cover,
              width: double.infinity,
              height: wide ? 400 : 130,
              semanticLabel: 'Campus graduation procession',
            );
            final content = ConstrainedBox(
              constraints: BoxConstraints(maxWidth: wide ? 850 : 430),
              child: Card(
                color: Theme.of(context).colorScheme.surface,
                clipBehavior: Clip.antiAlias,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(24),
                ),
                child: wide
                    ? Row(
                        children: [
                          Expanded(flex: 4, child: form),
                          Expanded(flex: 5, child: photo),
                        ],
                      )
                    : Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [photo, form],
                      ),
              ),
            );
            return wide
                ? Center(child: content)
                : SingleChildScrollView(
                    padding: const EdgeInsets.all(16),
                    child: Align(
                      alignment: Alignment.topCenter,
                      child: content,
                    ),
                  );
          },
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (!sessionReady) {
      final fill = Theme.of(context).colorScheme.surfaceContainerHigh;
      return Scaffold(
        body: SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Container(
                height: 24,
                width: 150,
                decoration: BoxDecoration(
                  color: fill,
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              const SizedBox(height: 18),
              Container(
                height: 132,
                decoration: BoxDecoration(
                  color: fill,
                  borderRadius: BorderRadius.circular(18),
                ),
              ),
              const SizedBox(height: 24),
              Container(
                height: 22,
                width: 180,
                decoration: BoxDecoration(
                  color: fill,
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              const SizedBox(height: 12),
              for (var i = 0; i < 3; i++) ...[
                Container(
                  height: 176,
                  decoration: BoxDecoration(
                    color: fill,
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                const SizedBox(height: 12),
              ],
              const Center(child: CircularProgressIndicator()),
            ],
          ),
        ),
      );
    }
    if (token.isEmpty || data.isEmpty) return authScreen();
    final details = page.startsWith('Event ');
    final nested = details || page == 'Edit profile' || page == 'Notifications';
    final parent = details ? eventOrigin : 'Account';
    final index = tabs.indexOf(
      parent == 'Notifications'
          ? 'Account'
          : nested
          ? parent
          : page,
    );
    final unreadNotices = (data['notices'] as List? ?? [])
        .where((notice) => notice['is_read'] == false || notice['is_read'] == 0)
        .length;
    return PopScope(
      canPop: !nested,
      onPopInvokedWithResult: (popped, _) {
        if (!popped && nested && !busy) go(parent);
      },
      child: Scaffold(
        appBar: AppBar(
          leading: nested
              ? BackButton(
                  onPressed: () {
                    if (!busy) go(parent);
                  },
                )
              : null,
          title: const Row(
            children: [
              DecoratedBox(
                decoration: BoxDecoration(
                  color: campusMaroon,
                  borderRadius: BorderRadius.all(Radius.circular(9)),
                ),
                child: Padding(
                  padding: EdgeInsets.all(7),
                  child: Icon(
                    Icons.calendar_month_rounded,
                    color: campusGold,
                    size: 21,
                  ),
                ),
              ),
              SizedBox(width: 9),
              Flexible(
                child: Text(
                  'CampusCal',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
          actions: [
            IconButton(
              tooltip:
                  'Notifications${unreadNotices > 0 ? ', $unreadNotices unread' : ''}',
              onPressed: busy ? null : () => selectTab('Notifications'),
              icon: Badge(
                isLabelVisible: unreadNotices > 0,
                label: Text('$unreadNotices'),
                child: const Icon(Icons.notifications_none_rounded),
              ),
            ),
            IconButton(
              tooltip: 'Refresh',
              onPressed: busy ? null : refresh,
              icon: const Icon(Icons.refresh_rounded),
            ),
          ],
          bottom: busy
              ? const PreferredSize(
                  preferredSize: Size.fromHeight(3),
                  child: LinearProgressIndicator(minHeight: 3),
                )
              : null,
        ),
        bottomNavigationBar: NavigationBar(
          selectedIndex: index < 0 ? 0 : index,
          onDestinationSelected: busy ? null : (i) => selectTab(tabs[i]),
          destinations: [
            const NavigationDestination(
              icon: Icon(Icons.home_outlined),
              label: 'Home',
            ),
            const NavigationDestination(
              icon: Icon(Icons.calendar_month_outlined),
              label: 'Calendar',
            ),
            const NavigationDestination(
              icon: Icon(Icons.bookmarks_outlined),
              label: 'Saved',
            ),
            if (isAdmin)
              const NavigationDestination(
                icon: Icon(Icons.fact_check_outlined),
                label: 'Approvals',
              )
            else
              const NavigationDestination(
                icon: Icon(Icons.add_circle_outline),
                label: 'Submit',
              ),
            const NavigationDestination(
              icon: Icon(Icons.person_outline),
              label: 'Account',
            ),
          ],
        ),
        body: SafeArea(
          bottom: false,
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 640),
              child: RefreshIndicator(
                onRefresh: refresh,
                child: ListView(
                  key: PageStorageKey(
                    page.startsWith('Event ') ? 'event-detail' : page,
                  ),
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                  children: [
                    if (message.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: panel([Text(message)]),
                      ),
                    for (final entry in content())
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: entry,
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
