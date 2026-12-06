import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../features/auth/data/datasources/auth_local_datasource.dart';
import '../../features/auth/presentation/providers/auth_provider.dart';
import '../config/api_config.dart';

String _stripQuotes(String raw) {
  var value = raw.trim();
  if (value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'")))) {
    value = value.substring(1, value.length - 1).trim();
  }
  return value;
}

bool _isUsableSupabaseConfigValue(String value) {
  final trimmed = value.trim();
  if (trimmed.isEmpty) return false;
  if (trimmed.contains('PROJECT_REF') ||
      trimmed.contains('your-project-ref') ||
      trimmed.contains('ganti_dengan') ||
      trimmed.contains('your-public')) {
    return false;
  }
  return true;
}

/// Membuat instance [Dio] terpusat yang menyisipkan Bearer token secara
/// otomatis sekaligus menyegarkan JWT Supabase yang kedaluwarsa (HTTP 401)
/// menggunakan `refresh_token` tersimpan tanpa duplikasi panggilan konkuren.
Dio createAuthorizedDio({
  required AuthLocalDataSource authLocalDataSource,
  String? baseUrl,
  String? supabaseUrl,
  String? supabaseAnonKey,
}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: baseUrl ?? ApiConfig.baseUrl,
      connectTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 45),
      headers: const <String, String>{
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    ),
  );

  var resolvedSupabaseUrl = _stripQuotes(supabaseUrl ?? ApiConfig.supabaseUrl);
  var resolvedSupabaseAnonKey = _stripQuotes(
    supabaseAnonKey ?? ApiConfig.supabaseAnonKey,
  );
  Future<String?>? inFlightRefresh;

  Future<({String baseUrl, String anonKey})?> resolveSupabaseConfig() async {
    if (_isUsableSupabaseConfigValue(resolvedSupabaseUrl) &&
        _isUsableSupabaseConfigValue(resolvedSupabaseAnonKey)) {
      final normalized = resolvedSupabaseUrl.endsWith('/')
          ? resolvedSupabaseUrl.substring(0, resolvedSupabaseUrl.length - 1)
          : resolvedSupabaseUrl;
      return (baseUrl: normalized, anonKey: resolvedSupabaseAnonKey);
    }

    try {
      final response = await dio.get<Map<String, dynamic>>(
        '/auth/public-config',
        options: Options(
          extra: const <String, dynamic>{'skipAuth': true, '_retried': true},
        ),
      );
      final rawData = response.data?['data'];
      if (rawData is Map<String, dynamic>) {
        final remoteUrl = _stripQuotes(rawData['supabaseUrl']?.toString() ?? '');
        final remoteAnonKey = _stripQuotes(
          rawData['supabaseAnonKey']?.toString() ?? '',
        );
        if (_isUsableSupabaseConfigValue(remoteUrl) &&
            _isUsableSupabaseConfigValue(remoteAnonKey)) {
          resolvedSupabaseUrl = remoteUrl;
          resolvedSupabaseAnonKey = remoteAnonKey;
          final normalized = resolvedSupabaseUrl.endsWith('/')
              ? resolvedSupabaseUrl.substring(0, resolvedSupabaseUrl.length - 1)
              : resolvedSupabaseUrl;
          return (baseUrl: normalized, anonKey: resolvedSupabaseAnonKey);
        }
      }
    } catch (_) {
      // Abaikan jika backend tidak mengembalikan konfigurasi publik
    }
    return null;
  }

  Future<String?> refreshAccessToken(String? failedAuthHeader) async {
    try {
      final currentStored = await authLocalDataSource.getToken();
      final failedToken =
          failedAuthHeader != null && failedAuthHeader.startsWith('Bearer ')
          ? failedAuthHeader.substring('Bearer '.length).trim()
          : null;
      if (currentStored != null &&
          currentStored.isNotEmpty &&
          failedToken != null &&
          currentStored != failedToken) {
        return currentStored;
      }

      if (inFlightRefresh != null) {
        return await inFlightRefresh;
      }

      final refreshFuture = () async {
        final refreshToken = await authLocalDataSource.getRefreshToken();
        if (refreshToken == null || refreshToken.trim().isEmpty) {
          return null;
        }

        final config = await resolveSupabaseConfig();
        if (config == null) {
          return null;
        }

        final response = await dio.post<Map<String, dynamic>>(
          '${config.baseUrl}/auth/v1/token',
          queryParameters: const <String, dynamic>{
            'grant_type': 'refresh_token',
          },
          data: <String, dynamic>{'refresh_token': refreshToken},
          options: Options(
            headers: <String, dynamic>{
              'apikey': config.anonKey,
              'Content-Type': 'application/json',
            },
            extra: const <String, dynamic>{'skipAuth': true, '_retried': true},
          ),
        );

        final body = response.data;
        final newAccessToken = body?['access_token']?.toString();
        final newRefreshToken = body?['refresh_token']?.toString();
        if (newAccessToken == null || newAccessToken.isEmpty) {
          return null;
        }

        await authLocalDataSource.saveToken(newAccessToken);
        if (newRefreshToken != null && newRefreshToken.isNotEmpty) {
          await authLocalDataSource.saveRefreshToken(newRefreshToken);
        }
        return newAccessToken;
      }();

      inFlightRefresh = refreshFuture;
      try {
        return await refreshFuture;
      } finally {
        inFlightRefresh = null;
      }
    } catch (_) {
      return null;
    }
  }

  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) async {
        // Jangan kirim token aplikasi ke host eksternal (mis. signed URL
        // Supabase Storage) yang sudah memiliki otorisasi sendiri.
        if (options.extra['skipAuth'] == true) {
          return handler.next(options);
        }
        try {
          final token = await authLocalDataSource.getToken();
          if (token != null &&
              token.isNotEmpty &&
              !options.headers.containsKey('Authorization')) {
            options.headers['Authorization'] = 'Bearer $token';
          }
        } catch (_) {
          // Fallback if local storage unavailable in tests
        }
        return handler.next(options);
      },
      onError: (err, handler) async {
        final statusCode = err.response?.statusCode;
        final skipAuth = err.requestOptions.extra['skipAuth'] == true;
        final alreadyRetried = err.requestOptions.extra['_retried'] == true;

        if (statusCode != 401 || skipAuth || alreadyRetried) {
          return handler.next(err);
        }

        final failedAuthHeader =
            err.requestOptions.headers['Authorization']?.toString();
        final refreshedToken = await refreshAccessToken(failedAuthHeader);
        if (refreshedToken == null || refreshedToken.isEmpty) {
          return handler.next(err);
        }

        try {
          final retryOptions = err.requestOptions;
          retryOptions.headers['Authorization'] = 'Bearer $refreshedToken';
          retryOptions.extra['_retried'] = true;
          final response = await dio.fetch<dynamic>(retryOptions);
          return handler.resolve(response);
        } on DioException catch (retryErr) {
          return handler.next(retryErr);
        } catch (_) {
          return handler.next(err);
        }
      },
    ),
  );

  return dio;
}

/// Centralized Dio HTTP client provider required by `mobile/AGENTS.md`.
final dioClientProvider = Provider<Dio>((ref) {
  final authLocalDataSource = ref.watch(authLocalDataSourceProvider);
  return createAuthorizedDio(authLocalDataSource: authLocalDataSource);
});
