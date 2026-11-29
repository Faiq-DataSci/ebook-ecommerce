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
}

/// Remote authentication datasource terintegrasi dengan Supabase Auth REST API
/// dan sinkronisasi pengguna ke backend Express (`POST /api/v1/auth/sync`)
/// sesuai `docs/02-api/authentication-and-authorization.md`.
///
/// Tidak ada kredensial simulasi maupun fallback data palsu.
class AuthRemoteDataSourceImpl implements AuthRemoteDataSource {
  final Dio dio;
  final String supabaseUrl;
  final String supabaseAnonKey;

  AuthRemoteDataSourceImpl({
    required this.dio,
    String? supabaseUrl,
    String? supabaseAnonKey,
  }) : supabaseUrl = _stripQuotes(supabaseUrl ?? ApiConfig.supabaseUrl),
       supabaseAnonKey = _stripQuotes(
         supabaseAnonKey ?? ApiConfig.supabaseAnonKey,
       );

  static String _stripQuotes(String raw) {
    var value = raw.trim();
    if (value.length >= 2 &&
        ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'")))) {
      value = value.substring(1, value.length - 1).trim();
    }
    return value;
  }

  void _ensureSupabaseConfigured() {
    if (supabaseUrl.isEmpty || supabaseAnonKey.isEmpty) {
      throw AuthFailure.requestError(
        title: 'Konfigurasi Autentikasi Belum Lengkap',
        message:
            'Konfigurasi SUPABASE_URL dan SUPABASE_ANON_KEY belum diatur. Jalankan aplikasi dengan --dart-define yang sesuai.',
      );
    }
  }

  String _normalizeSupabaseBaseUrl() {
    return supabaseUrl.endsWith('/')
        ? supabaseUrl.substring(0, supabaseUrl.length - 1)
        : supabaseUrl;
  }

  @override
  Future<UserModel> login({
    required String email,
    required String password,
  }) async {
    _ensureSupabaseConfigured();
    final cleanEmail = email.trim().toLowerCase();
    final base = _normalizeSupabaseBaseUrl();

    try {
      // 1. Autentikasi kredensial ke Supabase Auth
      final authResponse = await dio.post<Map<String, dynamic>>(
        '$base/auth/v1/token',
        queryParameters: const <String, dynamic>{'grant_type': 'password'},
        data: <String, dynamic>{'email': cleanEmail, 'password': password},
        options: Options(
          headers: <String, dynamic>{
            'apikey': supabaseAnonKey,
            'Content-Type': 'application/json',
          },
          extra: const <String, dynamic>{'skipAuth': true},
        ),
      );

      final authBody = authResponse.data;
      final accessToken = authBody?['access_token']?.toString();
      if (accessToken == null || accessToken.isEmpty) {
        throw AuthFailure.serverError(
          message: 'Token sesi tidak diterima dari layanan autentikasi.',
        );
      }

      // 2. Sinkronkan & ambil profil otoritatif dari backend Express
      return await _syncUserWithBackend(accessToken: accessToken);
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
    _ensureSupabaseConfigured();
    final cleanEmail = email.trim().toLowerCase();
    final cleanFullName = fullName.trim();
    final base = _normalizeSupabaseBaseUrl();

    try {
      // 1. Registrasi akun pelanggan baru di Supabase Auth
      final signUpResponse = await dio.post<Map<String, dynamic>>(
        '$base/auth/v1/signup',
        data: <String, dynamic>{
          'email': cleanEmail,
          'password': password,
          'data': <String, dynamic>{'full_name': cleanFullName},
        },
        options: Options(
          headers: <String, dynamic>{
            'apikey': supabaseAnonKey,
            'Content-Type': 'application/json',
          },
          extra: const <String, dynamic>{'skipAuth': true},
        ),
      );

      final signUpBody = signUpResponse.data;
      final accessToken =
          signUpBody?['access_token']?.toString() ??
          (signUpBody?['session'] is Map<String, dynamic>
              ? (signUpBody!['session'] as Map<String, dynamic>)['access_token']
                    ?.toString()
              : null);

      if (accessToken == null || accessToken.isEmpty) {
        throw AuthFailure.requestError(
          title: 'Verifikasi Email Diperlukan',
          message:
              'Akun berhasil didaftarkan. Silakan verifikasi email Anda terlebih dahulu lalu masuk kembali.',
        );
      }

      // 2. Sinkronkan pengguna baru ke database PostgreSQL via backend Express
      return await _syncUserWithBackend(
        accessToken: accessToken,
        fullName: cleanFullName,
      );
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

  Future<UserModel> _syncUserWithBackend({
    required String accessToken,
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
      ),
    );

    final rawData = syncResponse.data?['data'];
    if (rawData is Map<String, dynamic>) {
      final merged = Map<String, dynamic>.from(rawData);
      merged['token'] = accessToken;
      return UserModel.fromJson(merged);
    }

    throw AuthFailure.serverError(
      message: 'Format respons sinkronisasi akun dari server tidak dikenali.',
    );
  }

  AuthFailure _mapLoginDioError(DioException e) {
    final statusCode = e.response?.statusCode;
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
