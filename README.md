# CampusCal

<img src="./backend/public/images/campuscal-logo.png" alt="CampusCal logo" width="180">

A campus event and venue change bulletin for **Mindanao State University–Iligan Institute of Technology**.

[![Latest release](https://img.shields.io/github/v/release/calebviliganilao-eng/Campus-Cal?color=811435)](https://github.com/calebviliganilao-eng/Campus-Cal/releases/latest)
[![APK downloads](https://img.shields.io/github/downloads/calebviliganilao-eng/Campus-Cal/total?color=811435)](https://github.com/calebviliganilao-eng/Campus-Cal/releases)
![Platforms](https://img.shields.io/badge/platforms-Android%20%7C%20Web-811435)

[![Download Android APK](https://img.shields.io/badge/Download%20Android%20APK-811435?style=for-the-badge&logo=android&logoColor=white)](https://github.com/calebviliganilao-eng/Campus-Cal/releases/latest/download/CampusCal-Android.apk)
[![GitHub Releases](https://img.shields.io/badge/GitHub%20Releases-24292F?style=for-the-badge&logo=github&logoColor=white)](https://github.com/calebviliganilao-eng/Campus-Cal/releases)
[![Open Web App](https://img.shields.io/badge/Open%20Web%20App-E5BD55?style=for-the-badge)](https://backend-ten-psi-85.vercel.app/)

[How to install on Android](#install-on-android)

## Features

- Browse approved campus events by bulletin, calendar, or search.
- Open event details to check the poster, schedule, venue, and organizer.
- Save events and read reminders, venue changes, and cancellations in Notifications.
- Submit event proposals and track their review status in My Events.
- Request updates to an approved event you organized.
- Review submissions and manage published events with an administrator account.
- Use the same CampusCal account on the website and in the Android app.

## Screenshots

Android app screens from a CampusCal presentation demo.

<p>
  <img src="./docs/screenshots/android-bulletin.png" alt="CampusCal Android bulletin with upcoming events" width="185">
  <img src="./docs/screenshots/android-calendar.png" alt="CampusCal Android monthly calendar" width="185">
  <img src="./docs/screenshots/android-event-details.png" alt="CampusCal Android event details with poster and venue" width="185">
</p>

## Install on Android

1. On your Android phone, tap **[Download CampusCal APK](https://github.com/calebviliganilao-eng/Campus-Cal/releases/latest/download/CampusCal-Android.apk)**.
2. Open **CampusCal-Android.apk** from your browser's Downloads menu or the Files app.
3. If Android asks, open **Settings** from the prompt and allow installs from the browser or Files app you used. Return to the installer.
4. Tap **Install**, then **Open**. Sign in with your CampusCal account.

If the direct link does not open, go to the [latest GitHub release](https://github.com/calebviliganilao-eng/Campus-Cal/releases/latest), expand **Assets**, and select **CampusCal-Android.apk**.

> [!NOTE]
> This APK is a demo build signed with the Android debug key for direct installation. It connects to the live CampusCal API over HTTPS.

## FAQ

### Do I need an emulator or a computer?

No. Install the APK directly on your Android phone. You can also use [CampusCal in your browser](https://backend-ten-psi-85.vercel.app/).

### What if Android reports a signing conflict?

An older CampusCal build may use a different signing key. Uninstalling that build lets you install the GitHub APK and removes local app data from the old installation.

## Technology

| Layer | Stack |
| --- | --- |
| Web | Laravel, Blade, JavaScript, Vite |
| Android | Flutter and Dart |
| Authentication | Laravel sessions on the web, Sanctum tokens on Android |
| Database | PostgreSQL in production, MySQL for the local setup below |

## Developer setup

<details>
<summary>Run the Laravel website on Windows</summary>

Install PHP 8.3 or later with OpenSSL, cURL, Mbstring, Fileinfo, PDO MySQL, XML, DOM, and ZIP. Install Composer, MySQL, Node.js 22, npm, and Git. Enable PDO SQLite for isolated tests. For local uploads, set `upload_max_filesize=5M` and `post_max_size=8M` in `php.ini`.

Create a local MySQL database and user. Replace the password placeholder.

```sql
CREATE DATABASE campuscal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'campuscal'@'localhost' IDENTIFIED BY '<your-local-password>';
GRANT ALL PRIVILEGES ON campuscal.* TO 'campuscal'@'localhost';
```

From the repository root, prepare the backend configuration.

```powershell
cd backend
Copy-Item .env.example .env
```

Set `DB_PASSWORD` in `backend/.env` to the local database user's password. The template uses MySQL on port 3306 and the Asia/Manila timezone. Set `APP_URL` to the address clients can reach. Use your SMTP settings for password reset email or the local log mailer to inspect reset links in `storage/logs/laravel.log`.

```powershell
composer install
php artisan key:generate
php artisan migrate
php artisan storage:link
npm.cmd ci
npm.cmd run build
php artisan campus:admin
php artisan serve --host=0.0.0.0 --port=8000
```

Open `http://localhost:8000`. The admin command prompts for the name, email, and password. Migrations start with an empty bulletin.

Run `php artisan schedule:work` in a second backend terminal when testing reservation expiry. For production configuration, see [Vercel deployment notes](./backend/VERCEL.md).

</details>

<details>
<summary>Build and test the Android app</summary>

Install Flutter, JDK 17, and the Android SDK tools. Check the toolchain with `flutter doctor -v`. For a USB-connected Android phone with USB debugging enabled, run the following from the repository root while the local backend is running.

```powershell
cd mobile
flutter pub get
adb reverse tcp:8000 tcp:8000
flutter run --dart-define=API_URL=http://127.0.0.1:8000/api
```

In the Android Studio emulator, use `http://10.0.2.2:8000/api` as `API_URL`. For testing over Wi-Fi, use the development computer's LAN address.

To build an APK against CampusCal's production API, run this from `mobile`.

```powershell
flutter build apk --release --dart-define=API_URL=https://backend-ten-psi-85.vercel.app/api
```

The APK is written to `build/app/outputs/flutter-apk/app-release.apk`. Configure a private release signing key before distributing through Google Play.

</details>

<details>
<summary>Run the project tests</summary>

```powershell
cd backend
php artisan test
cd ../mobile
flutter analyze
flutter test
```

The backend test suite uses an isolated in-memory SQLite database by default. When checking MySQL compatibility, point tests at a separate disposable database because `RefreshDatabase` resets the test schema.

</details>
