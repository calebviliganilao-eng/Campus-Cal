part of 'campus.dart';

extension _CampusAccount on _CampusState {
  Map get accountUser => data['user'] as Map? ?? {};
  String get accountName => accountUser['name']?.toString().trim() ?? '';
  String get roleLabel => isAdmin ? 'Administrator' : 'Student / Organizer';

  Map<String, Map> get savedPins => {
    for (final pin in data['pinned_events'] as List? ?? [])
      pin['event_id'].toString(): pin as Map,
  };

  Widget accountAvatar({bool preview = false}) {
    final imagePath = preview ? files['avatar']?.path : null;
    final ImageProvider? photo = imagePath != null
        ? FileImage(File(imagePath))
        : accountUser['avatar_url'] != null ||
              accountUser['avatar_path'] != null
        ? NetworkImage(
            "$base/profile/avatar?account=${accountUser['id']}&v=$avatarRevision",
            headers: {'Authorization': 'Bearer $token'},
          )
        : null;
    return Semantics(
      label: 'Profile photo',
      excludeSemantics: true,
      child: CircleAvatar(
        radius: 30,
        backgroundColor: campusGold,
        foregroundColor: campusInk,
        foregroundImage: photo,
        onForegroundImageError: photo == null ? null : (_, _) {},
        child: Text(
          accountName.isEmpty
              ? 'U'
              : accountName.characters.first.toUpperCase(),
          style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w800),
        ),
      ),
    );
  }

  Widget accountTag(String text, {bool gold = false}) => DecoratedBox(
    decoration: BoxDecoration(
      color: gold
          ? Theme.of(context).colorScheme.secondaryContainer
          : Theme.of(context).colorScheme.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(20),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      child: Text(
        text,
        style: TextStyle(
          color: gold
              ? Theme.of(context).colorScheme.onSecondaryContainer
              : Theme.of(context).colorScheme.onSurfaceVariant,
          fontWeight: FontWeight.w700,
          fontSize: 12,
        ),
      ),
    ),
  );

  List<Widget> accountDashboard() => [
    heading('Account'),
    Card(
      color: Theme.of(context).colorScheme.primary,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                accountAvatar(),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        accountName.isEmpty ? 'CampusCal account' : accountName,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 21,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      if (accountUser['email'] != null)
                        Text(
                          accountUser['email'],
                          style: const TextStyle(color: Colors.white),
                        ),
                      const SizedBox(height: 7),
                      accountTag(roleLabel, gold: true),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: busy ? null : () => go('Edit profile'),
              style: FilledButton.styleFrom(
                backgroundColor: campusGold,
                foregroundColor: campusInk,
              ),
              icon: const Icon(Icons.edit_outlined, size: 17),
              label: const Text('Edit profile'),
            ),
          ],
        ),
      ),
    ),
    appearanceSetting(),
    if (!isAdmin) submissionBoard(),
    ...accountNotifications(),
    OutlinedButton.icon(
      onPressed: busy ? null : () => run(path: 'logout', fields: {}),
      icon: const Icon(Icons.logout_rounded),
      label: const Text('Sign out'),
    ),
  ];

  Widget appearanceSetting() => panel([
    const Text(
      'Appearance',
      style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
    ),
    helperText('Choose how CampusCal looks on this device.'),
    const SizedBox(height: 10),
    DropdownButtonFormField<ThemeMode>(
      initialValue: widget.themeMode,
      isExpanded: true,
      decoration: const InputDecoration(labelText: 'Theme'),
      items: const [
        DropdownMenuItem(
          value: ThemeMode.system,
          child: Text('System default'),
        ),
        DropdownMenuItem(value: ThemeMode.light, child: Text('Light')),
        DropdownMenuItem(value: ThemeMode.dark, child: Text('Dark')),
      ],
      onChanged: busy || widget.onThemeModeChanged == null
          ? null
          : (mode) {
              if (mode != null) widget.onThemeModeChanged!(mode);
            },
    ),
  ]);

  List<Widget> editProfile() {
    const years = [
      '1st Year',
      '2nd Year',
      '3rd Year',
      '4th Year',
      '5th Year',
      'Graduate',
      'Faculty / Staff',
    ];
    final selectedYear = values.putIfAbsent(
      'year_level',
      () => accountUser['year_level']?.toString() ?? '',
    );
    Widget profileField(String key, String label) =>
        field(key, label: label, initial: accountUser[key]?.toString() ?? '');
    return [
      heading('Edit profile'),
      panel([
        Align(alignment: Alignment.center, child: accountAvatar(preview: true)),
        const SizedBox(height: 10),
        upload('avatar'),
        Center(child: helperText('JPG, PNG or WebP · Up to 3 MB')),
      ]),
      panel([
        const Text(
          'Personal details',
          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 12),
        profileField('name', 'Full name'),
        const SizedBox(height: 12),
        InputDecorator(
          decoration: const InputDecoration(
            labelText: 'Email address',
            prefixIcon: Icon(Icons.mail_outline),
          ),
          child: SelectableText(accountUser['email']?.toString() ?? ''),
        ),
        const SizedBox(height: 12),
        profileField('phone', 'Contact number'),
        const SizedBox(height: 12),
        profileField('bio', 'About me'),
      ]),
      panel([
        const Text(
          'Campus information',
          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        for (final (key, label) in [
          ('campus_id', 'Campus ID number'),
          ('college', 'College / unit'),
          ('program', 'Program / role'),
        ]) ...[const SizedBox(height: 12), profileField(key, label)],
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          initialValue: years.contains(selectedYear) ? selectedYear : '',
          isExpanded: true,
          decoration: const InputDecoration(labelText: 'Year level'),
          items: [
            const DropdownMenuItem(value: '', child: Text('Choose year level')),
            for (final year in years)
              DropdownMenuItem(value: year, child: Text(year)),
          ],
          onChanged: busy
              ? null
              : (value) => values['year_level'] = value ?? '',
        ),
      ]),
      FilledButton.icon(
        onPressed: busy ? null : () => run(path: 'profile'),
        icon: const Icon(Icons.check_rounded),
        label: const Text('Save profile'),
      ),
    ];
  }

  Widget submissionBoard() {
    final submissions = data['submissions'] as List? ?? [];
    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Padding(
            padding: EdgeInsets.fromLTRB(16, 16, 16, 6),
            child: Text(
              'My submissions',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
          ),
          for (final (status, label, icon) in [
            ('pending', 'Pending', Icons.schedule_rounded),
            ('approved', 'Approved', Icons.check_circle_outline),
            ('rejected', 'Rejected', Icons.cancel_outlined),
            if (submissions.any((e) => e['status'] == 'cancelled'))
              ('cancelled', 'Cancelled', Icons.event_busy_outlined),
          ])
            submissionGroup(
              label,
              icon,
              submissions.where((e) => e['status'] == status).toList(),
            ),
        ],
      ),
    );
  }

  Widget submissionGroup(String label, IconData icon, List items) =>
      ExpansionTile(
        key: PageStorageKey('submission-$label'),
        shape: const Border(),
        leading: Icon(icon, color: accentColor, size: 20),
        title: Row(
          children: [
            Expanded(child: Text(label)),
            accountTag(
              '${items.length}',
              gold: label == 'Pending' && items.isNotEmpty,
            ),
          ],
        ),
        children: [
          if (items.isEmpty)
            const ListTile(dense: true, title: Text('No submissions')),
          for (final e in items)
            ListTile(
              dense: true,
              title: Text(e['title']),
              subtitle: Text("${e['date']} · ${e['venue']}"),
            ),
        ],
      );

  bool unreadNotice(Map notice) =>
      notice['is_read'] == false || notice['is_read'] == 0;

  List<Widget> accountNotifications({bool showAll = false}) {
    final notices = data['notices'] as List? ?? [];
    final pins = savedPins;
    final today = campusManilaNow();
    final first = date(today);
    final last = date(DateTime(today.year, today.month, today.day + 7));
    final reminders = events.where((e) {
      final day = e['date']?.toString() ?? '';
      return e['status'] == 'approved' &&
          pins.containsKey(e['id'].toString()) &&
          day.compareTo(first) >= 0 &&
          day.compareTo(last) <= 0;
    }).toList();
    final unseenUpdates = notices.where((n) => unreadNotice(n)).length;
    final unread =
        unseenUpdates +
        reminders
            .where(
              (e) => pins[e['id'].toString()]?['reminder_for'] != e['date'],
            )
            .length;
    final rows = [
      for (final e in reminders)
        accountNotification(
          Icons.bookmark_outline_rounded,
          'Upcoming saved event',
          e['title'],
          details: [
            Text("${e['date']} · ${displayTime(e['start'])}"),
            helperText(e['venue']),
          ],
          onOpen: busy ? null : () => openEvent(e),
          onRead: pins[e['id'].toString()]?['reminder_for'] == e['date']
              ? null
              : () => run(path: "events/${e['id']}/reminder-read", fields: {}),
        ),
      for (final n in notices) updateNotice(n),
    ];
    return [
      Row(
        children: [
          const Expanded(
            child: Text(
              'Notifications',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
            ),
          ),
          accountTag('$unread unread', gold: unread > 0),
        ],
      ),
      if (rows.isEmpty) panel([helperText('No notifications yet.')]),
      ...showAll ? rows : rows.take(3),
      if (unseenUpdates > 0)
        button('Mark all updates read', () => run(path: 'read', fields: {})),
      if (!showAll && rows.length > 3)
        TextButton(
          onPressed: busy ? null : () => go('Notifications'),
          child: const Text('See all notifications'),
        ),
    ];
  }

  Widget updateNotice(Map notice) {
    final message = notice['message']?.toString() ?? '';
    final saved = RegExp(
      r'^Saved event: (.+) is on (\d{4}-\d{2}-\d{2}) at (\d{2}:\d{2}) in (.+)\.$',
    ).firstMatch(message);
    final eventUpdate = RegExp(
      r'^Event (submitted|approved|rejected) #\d+: (.+)$',
    ).firstMatch(message);
    final change = RegExp(
      r'^Venue changed for (.+?): (.+?) → (.+)$',
      dotAll: true,
    ).firstMatch(message);
    final kind = switch (message) {
      _ when message.startsWith('Venue changed for ') => 'Venue change',
      _ when message.startsWith('Cancelled activity: ') => 'Event cancelled',
      _ when message.startsWith('Website report: ') => 'Website report',
      _ when message.startsWith('Your requested description change') =>
        'Description request',
      _ when eventUpdate?.group(1) == 'submitted' => 'Event submitted',
      _ when eventUpdate?.group(1) == 'approved' => 'Event approved',
      _ when eventUpdate?.group(1) == 'rejected' => 'Event rejected',
      _ when saved != null => 'Saved event',
      _ => 'CampusCal update',
    };
    final localizations = MaterialLocalizations.of(context);
    final when = DateTime.tryParse(
      notice['created_at']?.toString() ?? '',
    )?.toUtc().add(const Duration(hours: 8));
    final eventId = notice['event_id']?.toString();
    Map? relatedEvent;
    if (eventId != null) {
      for (final e in events) {
        if (e['id'].toString() == eventId) {
          relatedEvent = e;
          break;
        }
      }
    }
    final openEventTarget = relatedEvent;
    return accountNotification(
      switch (kind) {
        'Saved event' => Icons.bookmark_outline_rounded,
        'Event submitted' => Icons.upload_file_outlined,
        'Event approved' => Icons.task_alt_rounded,
        'Event rejected' => Icons.event_busy_outlined,
        'Venue change' => Icons.swap_horiz_rounded,
        'Event cancelled' => Icons.event_busy_outlined,
        _ => Icons.notifications_none_rounded,
      },
      kind,
      saved?.group(1) ?? eventUpdate?.group(2) ?? change?.group(1) ?? message,
      details: [
        if (saved != null)
          helperText(
            '${displayDate(saved.group(2))} · ${displayTime(saved.group(3))} · ${saved.group(4)}',
          ),
        if (change != null) ...[
          helperText('Previous venue: ${change.group(2)}'),
          Text('New venue: ${change.group(3)}'),
        ],
        if (when != null)
          helperText(
            '${localizations.formatMediumDate(when)} · ${localizations.formatTimeOfDay(TimeOfDay.fromDateTime(when))}',
          ),
      ],
      onOpen: openEventTarget == null ? null : () => openEvent(openEventTarget),
      onRead: unreadNotice(notice) && notice['id'] != null
          ? () => run(path: "notices/${notice['id']}/read", fields: {})
          : null,
    );
  }

  Widget accountNotification(
    IconData icon,
    String kind,
    String title, {
    List<Widget> details = const [],
    VoidCallback? onOpen,
    VoidCallback? onRead,
  }) => Card(
    child: Padding(
      padding: const EdgeInsets.all(13),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: onRead == null
                ? Theme.of(context).colorScheme.surfaceContainerHigh
                : Theme.of(context).colorScheme.secondaryContainer,
            foregroundColor: accentColor,
            child: Icon(icon, size: 20),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  kind,
                  style: TextStyle(
                    color: accentColor,
                    fontWeight: FontWeight.w700,
                    fontSize: 12,
                  ),
                ),
                if (onOpen == null)
                  Text(
                    title,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  )
                else
                  TextButton(
                    onPressed: onOpen,
                    style: TextButton.styleFrom(
                      padding: EdgeInsets.zero,
                      alignment: Alignment.centerLeft,
                    ),
                    child: Text(title, textAlign: TextAlign.start),
                  ),
                ...details,
                if (onRead != null)
                  TextButton(
                    onPressed: busy ? null : onRead,
                    style: TextButton.styleFrom(
                      padding: EdgeInsets.zero,
                      alignment: Alignment.centerLeft,
                    ),
                    child: const Text('Mark read'),
                  ),
              ],
            ),
          ),
        ],
      ),
    ),
  );

  Widget saveEventButton(Map event) {
    final id = event['id'].toString();
    final saved = savedPins.containsKey(id);
    return OutlinedButton.icon(
      onPressed: busy
          ? null
          : () => run(path: 'events/$id/pin', fields: {}, delete: saved),
      icon: Icon(saved ? Icons.bookmark_rounded : Icons.bookmark_add_outlined),
      label: Text(saved ? 'Remove saved event' : 'Save event'),
    );
  }
}
