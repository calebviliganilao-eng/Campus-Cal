# CampusCal
Campus event and room-change bulletin. The Blade website uses Laravel sessions. The native Flutter Android client uses Sanctum bearer tokens. Both clients read and update one MySQL database.

## Windows prerequisites
PHP 8.3.36 with openssl, curl, mbstring, fileinfo, PDO MySQL, XML, DOM and zip. Enable PDO SQLite for isolated tests. Set upload_max_filesize=5M and post_max_size=8M in php.ini. Install Composer 2.11.2, MySQL Community Server 8.4.6, Node.js 22.23.3, npm 10.9.9, Git and VS Code. Laravel 12.72.0 and Sanctum 4.4.0 are locked in composer.lock.

For Android use Flutter 3.38.5 (Dart 3.10.4), JDK 17, Android SDK Platform 36, Build Tools 35.0.0, NDK 28.2.13676358, Android SDK Command-line Tools and Platform Tools. Install Android Studio and create an API 36 emulator, or enable USB debugging on an Android 7.0+ device. Add flutter, adb, mysql, php, composer, node and code to PATH.

## Open and configure
Extract the ZIP. In PowerShell at its root:
```powershell
code .\CampusCal.code-workspace
mysql -u root -p
```
In the MySQL prompt, replace the password placeholder with your own:
```sql
CREATE DATABASE campuscal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'campuscal'@'localhost' IDENTIFIED BY '<your-local-password>';
GRANT ALL PRIVILEGES ON campuscal.* TO 'campuscal'@'localhost';
exit
```
In the VS Code terminal:
```powershell
cd backend
Copy-Item .env.example .env
code .env
```
Set DB_PASSWORD to that user's password. The template selects mysql, database campuscal, port 3306 and Asia/Manila campus time. Set APP_TIMEZONE to the campus timezone and APP_URL to the address users can open, including port 8000. To deliver password resets, set MAIL_MAILER=smtp and your SMTP host, port, username, password and sender. Local log mail writes reset links to storage/logs/laravel.log.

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
The admin command prompts for a new name, email and hidden password. Migration creates no accounts or bulletin content. Open http://localhost:8000. Keep a second terminal running the expiry scheduler:
```powershell
cd backend
php artisan schedule:work
```
Orders reserve inventory for up to 30 minutes or until event end. Seller confirmation records the sale. No payment is processed. The scheduler releases expired reservations and alerts sellers about unsold inventory. Only the public disk is linked. Ticket proof stays in storage/app/private.

## Android
In another root terminal:
```powershell
cd mobile
flutter doctor -v
flutter doctor --android-licenses
flutter pub get
flutter devices
flutter run --dart-define=API_URL=http://10.0.2.2:8000/api
```
10.0.2.2 reaches the host from the Android Studio emulator. For a physical USB device use:
```powershell
adb reverse tcp:8000 tcp:8000
flutter run --dart-define=API_URL=http://127.0.0.1:8000/api
```
For Wi-Fi use your PC's LAN IPv4 address in API_URL, a shared trusted network and allow the Laravel server port through the private-network firewall. Set APP_URL to a reachable address for password reset links. The app's refresh button reloads the feed. The drawer switches screens. The app keeps the token in memory until sign-out or process exit.

## Build and install
From mobile, with a USB-connected Android device:
```powershell
flutter build apk --debug --dart-define=API_URL=http://127.0.0.1:8000/api
adb reverse tcp:8000 tcp:8000
adb install -r build/app/outputs/flutter-apk/app-debug.apk
```
For an HTTPS deployment replace the hostname below. The generated Android project uses development signing for local installation. Configure a private release signing key before store distribution.
```powershell
flutter build apk --release --dart-define=API_URL=https://your-campus-host.example/api
adb install -r build/app/outputs/flutter-apk/app-release.apk
```
Production Laravel needs HTTPS, APP_DEBUG=false, SESSION_SECURE_COOKIE=true, a configured mailer and a scheduled invocation of php artisan schedule:run every minute.

## Tests
From the project root:
```powershell
cd backend
php artisan test
cd ../mobile
flutter analyze
flutter test
```
PHPUnit defaults to an isolated in-memory SQLite database. To also run against MySQL, create a separate disposable campuscal_test database, grant your test account access to that database and set DB_CONNECTION=mysql, DB_DATABASE=campuscal_test, DB_USERNAME and DB_PASSWORD in the test terminal environment. RefreshDatabase resets the test schema. Never point these tests at a live database.

## Device acceptance
Register a student on Android, submit an event and confirm pending status under Account. Sign into the website as administrator, review the submission and approve it. Refresh Android and select the event date in Calendar. Submit a ticket listing, review its private proof on the admin website and approve it. With a separate buyer request a ticket. Confirm in the seller account and check both accounts' notices and remaining availability. Change the event room in Admin and refresh the account notices. For expiry, leave a listing with unsold inventory until the event ends with the scheduler running.

## Download CampusCal for Android
Download the latest phone-installable APK from [GitHub Releases](https://github.com/calebviliganilao-eng/Campus-Cal/releases/latest/download/CampusCal-Android.apk).

On Android, open the link, download `CampusCal-Android.apk`, then tap the downloaded file and choose **Install**. If prompted, allow your browser or Files app to install unknown apps. The app connects to the production CampusCal API over HTTPS; it does not require a local server or emulator.

This direct-download APK is signed with the Android debug key for sideloading and demonstrations. It is not signed for Google Play distribution. If Android reports a signature conflict with an older installation, uninstall that copy before installing this APK; uninstalling removes its local app data.
