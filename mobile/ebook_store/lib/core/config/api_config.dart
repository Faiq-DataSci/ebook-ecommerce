import 'package:flutter/foundation.dart';

/// Environment-aware API & Supabase configuration separating Android emulator
/// (`10.0.2.2`) and physical device / host endpoints per `mobile/AGENTS.md`.
///
/// Seluruh data operasional selalu diambil dari backend REST API dan Supabase Auth.
/// Kredensial publik (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) wajib diberikan via
/// `--dart-define` dan dilarang keras menanam service role key di kode Flutter.
class ApiConfig {
  ApiConfig._();

  static const int defaultPort = 3000;

  static const String _physicalDeviceHost = String.fromEnvironment(
    'API_HOST',
    defaultValue: '192.168.1.100',
  );

  static const bool _usePhysicalDevice = bool.fromEnvironment(
    'USE_PHYSICAL_DEVICE',
    defaultValue: false,
  );

  static const String _customBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: '',
  );

  /// URL proyek Supabase (publik), diteruskan via `--dart-define=SUPABASE_URL=...`
  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: '',
  );

  /// Anon key Supabase (publik, aman untuk klien dengan RLS),
  /// diteruskan via `--dart-define=SUPABASE_ANON_KEY=...`
  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: '',
  );

  static bool get hasSupabaseConfig =>
      supabaseUrl.trim().isNotEmpty && supabaseAnonKey.trim().isNotEmpty;

  static String get baseUrl {
    if (_customBaseUrl.trim().isNotEmpty) {
      return _customBaseUrl.trim();
    }
    if (kIsWeb) {
      return 'http://localhost:$defaultPort/api/v1';
    }
    if (defaultTargetPlatform == TargetPlatform.android &&
        !_usePhysicalDevice) {
      return 'http://10.0.2.2:$defaultPort/api/v1';
    }
    return 'http://$_physicalDeviceHost:$defaultPort/api/v1';
  }
}
