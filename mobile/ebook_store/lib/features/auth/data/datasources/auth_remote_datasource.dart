import 'package:dio/dio.dart';
import '../../../../core/config/api_config.dart';
import '../../domain/entities/auth_failure.dart';
import '../models/user_model.dart';

abstract class AuthRemoteDataSource {
  Future<UserModel> login({required String email, required String password});

  Future<UserModel> register({
    required String fullName,
    required String email,
    required String password,
  });

  Future<void> resendSignupVerification({required String email});
}

/// Remote authentication datasource terintegrasi dengan Supabase Auth REST API
/// dan sinkronisasi pengguna ke backend Express (`POST /api/v1/auth/sync`)
/// sesuai `docs/02-api/authentication-and-authorization.md`.
///
/// Mendukung konfigurasi publik via `--dart-define` sekaligus auto-resolve dari
/// `GET /api/v1/auth/public-config` pada backend agar akun `pengunjung-web` dan
/// `ebook_store` selalu terhubung ke proyek Supabase Auth yang sama tanpa
/// menyimpan secret di klien.
class AuthRemoteDataSourceImpl implements AuthRemoteDataSource {
  final Dio dio;
  String _supabaseUrl;
  String _supabaseAnonKey;

  AuthRemoteDataSourceImpl({
    required this.dio,
    String? supabaseUrl,
    String? supabaseAnonKey,
  }) : _supabaseUrl = _stripQuotes(supabaseUrl ?? ApiConfig.supabaseUrl),
       _supabaseAnonKey = _stripQuotes(
         supabaseAnonKey ?? ApiConfig.supabaseAnonKey,
       );

  String get supabaseUrl => _supabaseUrl;
  String get supabaseAnonKey => _supabaseAnonKey;

  static String _stripQuotes(String raw) {
    var value = raw.trim();
    if (value.length >= 2 &&
        ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'")))) {
      value = value.substring(1, value.length - 1).trim();
    }
    return value;
  }

  static bool _isUsableConfigValue(String value) {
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

  bool get _hasUsableSupabaseConfig =>
      _isUsableConfigValue(_supabaseUrl) &&
      _isUsableConfigValue(_supabaseAnonKey);

  Future<({String baseUrl, String anonKey})> _resolveSupabaseConfig() async {
    if (_hasUsableSupabaseConfig) {
      return (baseUrl: _normalizeSupabaseBaseUrl(), anonKey: _supabaseAnonKey);
    }

    try {
      final response = await dio.get<Map<String, dynamic>>(
        '/auth/public-config',
        options: Options(extra: const <String, dynamic>{'skipAuth': true}),
      );
      final rawData = response.data?['data'];
      if (rawData is Map<String, dynamic>) {
        final remoteUrl = _stripQuotes(rawData['supabaseUrl']?.toString() ?? '');
        final remoteAnonKey = _stripQuotes(
          rawData['supabaseAnonKey']?.toString() ?? '',
        );
        if (_isUsableConfigValue(remoteUrl) &&
            _isUsableConfigValue(remoteAnonKey)) {
          _supabaseUrl = remoteUrl;
          _supabaseAnonKey = remoteAnonKey;
          return (
            baseUrl: _normalizeSupabaseBaseUrl(),
            anonKey: _supabaseAnonKey,
          );
        }
      }
    } on DioException catch (e) {
      if (e.type == DioExceptionType.connectionError ||
          e.type == DioExceptionType.connectionTimeout ||
          e.type == DioExceptionType.receiveTimeout ||
          e.type == DioExceptionType.sendTimeout) {
        throw AuthFailure.networkError(
          message:
              'Tidak dapat terhubung ke server backend untuk memuat konfigurasi masuk akun. Pastikan server aktif dan periksa jaringan Anda.',
        );
      }
    } catch (_) {
      // Lanjutkan ke pesan konfigurasi di bawah
    }

    throw AuthFailure.requestError(
      title: 'Konfigurasi Autentikasi Belum Lengkap',
      message:
          'Konfigurasi SUPABASE_URL dan SUPABASE_ANON_KEY belum tersedia di backend maupun --dart-define.',
    );
  }

  String _normalizeSupabaseBaseUrl() {
    return _supabaseUrl.endsWith('/')
        ? _supabaseUrl.substring(0, _supabaseUrl.length - 1)
        : _supabaseUrl;
  }

  @override
  Future<UserModel> login({
    required String email,
    required String password,
  }) async {
    final config = await _resolveSupabaseConfig();
    final cleanEmail = email.trim().toLowerCase();
    final base = config.baseUrl;

    try {
      // 1. Autentikasi kredensial ke Supabase Auth (sama dengan pengunjung-web)
      final authResponse = await dio.post<Map<String, dynamic>>(
        '$base/auth/v1/token',
        queryParameters: const <String, dynamic>{'grant_type': 'password'},
        data: <String, dynamic>{'email': cleanEmail, 'password': password},
        options: Options(
          headers: <String, dynamic>{
            'apikey': config.anonKey,
            'Content-Type': 'application/json',
          },
          extra: const <String, dynamic>{'skipAuth': true},
        ),
      );

      final authBody = authResponse.data;
      final accessToken = authBody?['access_token']?.toString();
      final refreshToken = authBody?['refresh_token']?.toString();
      if (accessToken == null || accessToken.isEmpty) {
        throw AuthFailure.serverError(
          message: 'Token sesi tidak diterima dari layanan autentikasi.',
        );
      }

      // 2. Sinkronkan & ambil profil otoritatif dari backend Express
      return await _syncUserWithBackend(
        accessToken: accessToken,
        refreshToken: refreshToken,
      );
    } on AuthFailure {
      rethrow;
    } on DioException catch (e) {
      throw _mapLoginDioError(e);
    } catch (_) {
      throw AuthFailure.requestError(
        message: 'Login belum dapat diproses. Silakan coba kembali.',
      );
    }
  }

  @override
  Future<UserModel> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    final config = await _resolveSupabaseConfig();
    final cleanEmail = email.trim().toLowerCase();
    final cleanFullName = fullName.trim();
    final base = config.baseUrl;

    try {
      // 1. Registrasi akun pelanggan baru di Supabase Auth (sama dengan pengunjung-web)
      final signUpResponse = await dio.post<Map<String, dynamic>>(
        '$base/auth/v1/signup',
        data: <String, dynamic>{
          'email': cleanEmail,
          'password': password,
          'data': <String, dynamic>{'full_name': cleanFullName},
        },
        options: Options(
          headers: <String, dynamic>{
            'apikey': config.anonKey,
            'Content-Type': 'application/json',
          },
          extra: const <String, dynamic>{'skipAuth': true},
        ),
      );

      final signUpBody = signUpResponse.data;
      final sessionMap = signUpBody?['session'] is Map<String, dynamic>
          ? signUpBody!['session'] as Map<String, dynamic>
          : null;
      final userMap = signUpBody?['user'] is Map<String, dynamic>
          ? signUpBody!['user'] as Map<String, dynamic>
          : signUpBody;
      final accessToken =
          signUpBody?['access_token']?.toString() ??
          sessionMap?['access_token']?.toString();
      final refreshToken =
          signUpBody?['refresh_token']?.toString() ??
          sessionMap?['refresh_token']?.toString();

      if (accessToken == null || accessToken.isEmpty) {
        final identities = userMap?['identities'];
        if (identities is List && identities.isEmpty) {
          throw AuthFailure.invalidInput(
            title: 'EMAIL SUDAH TERDAFTAR',
            message:
                'Alamat email ini sudah terdaftar di BUKUKITA. Silakan langsung masuk dengan akun Anda.',
            code: 'ERR-409',
            field: 'email',
          );
        }

        throw EmailVerificationRequiredException(
          email: cleanEmail,
          message:
              'Akun berhasil didaftarkan. Buka tautan konfirmasi yang dikirim ke $cleanEmail (periksa juga folder Spam), lalu kembali untuk masuk.',
        );
      }

      // 2. Sinkronkan pengguna baru ke database PostgreSQL via backend Express
      return await _syncUserWithBackend(
        accessToken: accessToken,
        refreshToken: refreshToken,
        fullName: cleanFullName,
      );
    } on EmailVerificationRequiredException {
      rethrow;
    } on AuthFailure {
      rethrow;
    } on DioException catch (e) {
      throw _mapRegisterDioError(e);
    } catch (_) {
      throw AuthFailure.serverError(
        message: 'Gagal memproses pendaftaran. Silakan coba kembali.',
      );
    }
  }

  @override
  Future<void> resendSignupVerification({required String email}) async {
    final config = await _resolveSupabaseConfig();
    final cleanEmail = email.trim().toLowerCase();
    final base = config.baseUrl;

    try {
      await dio.post<Map<String, dynamic>>(
        '$base/auth/v1/resend',
        data: <String, dynamic>{'type': 'signup', 'email': cleanEmail},
        options: Options(
          headers: <String, dynamic>{
            'apikey': config.anonKey,
            'Content-Type': 'application/json',
          },
          extra: const <String, dynamic>{'skipAuth': true},
        ),
      );
    } on DioException catch (e) {
      final serverMessage = _extractServerMessage(e.response?.data);
      if (e.response?.statusCode == 429) {
        throw AuthFailure.requestError(
          title: 'Tunggu Sebentar',
          message:
              'Permintaan kirim ulang terlalu sering. Silakan tunggu 1 menit lalu coba kembali.',
        );
      }
      throw AuthFailure.requestError(
        title: 'Gagal Mengirim Ulang',
        message:
            serverMessage ??
            'Email verifikasi belum dapat dikirim ulang. Coba beberapa saat lagi.',
      );
    }
  }

  Future<UserModel> _syncUserWithBackend({
    required String accessToken,
    String? refreshToken,
    String? fullName,
  }) async {
    final payload = <String, dynamic>{};
    if (fullName != null && fullName.isNotEmpty) {
      payload['fullName'] = fullName;
    }

    final syncResponse = await dio.post<Map<String, dynamic>>(
      '/auth/sync',
      data: payload.isEmpty ? null : payload,
      options: Options(
        headers: <String, dynamic>{'Authorization': 'Bearer $accessToken'},
        extra: const <String, dynamic>{'skipAuth': true},
      ),
    );

    final rawData = syncResponse.data?['data'];
    if (rawData is Map<String, dynamic>) {
      final userMap = rawData['user'] is Map<String, dynamic>
          ? rawData['user'] as Map<String, dynamic>
          : rawData;
      final merged = Map<String, dynamic>.from(userMap);
      merged['token'] = accessToken;
      if (refreshToken != null && refreshToken.isNotEmpty) {
        merged['refreshToken'] = refreshToken;
      }
      return UserModel.fromJson(merged);
    }

    throw AuthFailure.serverError(
      message: 'Format respons sinkronisasi akun dari server tidak dikenali.',
    );
  }

  AuthFailure _mapLoginDioError(DioException e) {
    final statusCode = e.response?.statusCode;
    final rawData = e.response?.data;
    final serverMessage = _extractServerMessage(rawData);
    final errorCode = rawData is Map<String, dynamic>
        ? rawData['error_code']?.toString().toLowerCase()
        : null;
    final lowerMsg = (serverMessage ?? '').toLowerCase();

    if (errorCode == 'email_not_confirmed' ||
        lowerMsg.contains('email not confirmed')) {
      return AuthFailure.invalidCredentials(
        title: 'Email Belum Diverifikasi',
        message:
            'Email Anda belum diverifikasi. Silakan buka tautan konfirmasi di kotak masuk Gmail Anda (cek juga folder Spam), lalu coba masuk kembali.',
        code: 'EMAIL_NOT_CONFIRMED',
        ribbon: 'VERIFIKASI EMAIL',
      );
    }

    if (statusCode == 400 || statusCode == 401) {
      return AuthFailure.invalidCredentials(
        message:
            'Email atau kata sandi salah. Silakan periksa kembali kredensial Anda.',
      );
    }
    if (statusCode == 403) {
      return AuthFailure.invalidCredentials(
        title: 'Akses Ditolak',
        message:
            _extractServerMessage(e.response?.data) ??
            'Akun Anda tidak aktif atau tidak memiliki izin akses.',
      );
    }
    if (statusCode == 409) {
      return AuthFailure.requestError(
        title: 'Sinkronisasi Akun Gagal',
        message:
            serverMessage ??
            'Terjadi konflik data akun saat masuk. Silakan coba kembali beberapa saat lagi.',
        code: 'ERR-409',
        ribbon: 'KONFLIK AKUN',
      );
    }
    if (statusCode != null && statusCode >= 500) {
      return AuthFailure.serverError(
        message:
            'Layanan sedang mengalami gangguan. Silakan coba kembali beberapa saat lagi.',
      );
    }
    if (e.type == DioExceptionType.connectionError ||
        e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.receiveTimeout ||
        e.type == DioExceptionType.sendTimeout) {
      return AuthFailure.networkError(
        message:
            'Koneksi bermasalah. Periksa jaringan internet Anda dan coba kembali.',
      );
    }
    return AuthFailure.requestError(
      message:
          _extractServerMessage(e.response?.data) ??
          'Login belum dapat diproses. Silakan coba kembali.',
    );
  }

  AuthFailure _mapRegisterDioError(DioException e) {
    final statusCode = e.response?.statusCode;
    final serverMessage = _extractServerMessage(e.response?.data);
    if (statusCode == 400 || statusCode == 409 || statusCode == 422) {
      return AuthFailure.invalidInput(
        title: 'Registrasi Gagal',
        message:
            serverMessage ??
            'Email sudah terdaftar atau format data tidak valid.',
      );
    }
    if (statusCode != null && statusCode >= 500) {
      return AuthFailure.serverError(
        message:
            'Layanan sedang mengalami gangguan. Silakan coba kembali beberapa saat lagi.',
      );
    }
    if (e.type == DioExceptionType.connectionError ||
        e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.receiveTimeout ||
        e.type == DioExceptionType.sendTimeout) {
      return AuthFailure.networkError(
        message:
            'Koneksi bermasalah. Periksa jaringan internet Anda dan coba kembali.',
      );
    }
    return AuthFailure.requestError(
      message:
          serverMessage ?? 'Pendaftaran belum dapat diproses. Coba kembali.',
    );
  }

  String? _extractServerMessage(dynamic data) {
    if (data is Map<String, dynamic>) {
      final error = data['error'];
      if (error is Map<String, dynamic> && error['message'] != null) {
        return error['message'].toString();
      }
      if (data['error_description'] != null) {
        return data['error_description'].toString();
      }
      if (data['msg'] != null) {
        return data['msg'].toString();
      }
      if (data['message'] != null) {
        return data['message'].toString();
      }
    }
    return null;
  }
}
