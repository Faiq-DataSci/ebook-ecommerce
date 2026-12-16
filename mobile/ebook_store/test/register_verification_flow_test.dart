import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:ebook_store/features/auth/data/datasources/auth_local_datasource.dart';
import 'package:ebook_store/features/auth/data/datasources/auth_remote_datasource.dart';
import 'package:ebook_store/features/auth/data/models/user_model.dart';
import 'package:ebook_store/features/auth/domain/entities/auth_failure.dart';
import 'package:ebook_store/features/auth/presentation/pages/login_screen.dart';
import 'package:ebook_store/features/auth/presentation/pages/register_screen.dart';
import 'package:ebook_store/features/auth/presentation/providers/auth_provider.dart';
import 'package:ebook_store/features/auth/presentation/widgets/login_error_banner.dart';
import 'package:ebook_store/features/auth/presentation/widgets/register_verification_dialog.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

class _MockAdapter implements HttpClientAdapter {
  final Future<ResponseBody> Function(RequestOptions options) handler;

  _MockAdapter(this.handler);

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) => handler(options);

  @override
  void close({bool force = false}) {}
}

ResponseBody _json(Map<String, dynamic> body, int status) {
  return ResponseBody.fromString(
    jsonEncode(body),
    status,
    headers: const <String, List<String>>{
      Headers.contentTypeHeader: <String>['application/json'],
    },
  );
}

class _VerificationRequiredAuthRemoteDataSource
    implements AuthRemoteDataSource {
  int resendCount = 0;
  String? lastResentEmail;

  @override
  Future<UserModel> login({
    required String email,
    required String password,
  }) async => throw AuthFailure.invalidCredentials();

  @override
  Future<UserModel> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    throw EmailVerificationRequiredException(
      email: email.trim().toLowerCase(),
      message:
          'Akun berhasil didaftarkan. Buka tautan konfirmasi di Gmail Anda lalu masuk kembali.',
    );
  }

  @override
  Future<void> resendSignupVerification({required String email}) async {
    resendCount++;
    lastResentEmail = email;
  }
}

void main() {
  group('AuthRemoteDataSourceImpl — Email Verification & Duplicate Email', () {
    test(
      '1. register() melempar EmailVerificationRequiredException saat Supabase belum mengembalikan session',
      () async {
        final dio = Dio(BaseOptions(baseUrl: 'http://127.0.0.1:3000/api/v1'));
        dio.httpClientAdapter = _MockAdapter((options) async {
          if (options.uri.path.endsWith('/auth/v1/signup')) {
            return _json(<String, dynamic>{
              'id': 'supa-user-new',
              'email': 'baru@gmail.com',
              'identities': <Map<String, dynamic>>[
                <String, dynamic>{'id': 'id-1', 'provider': 'email'},
              ],
            }, 200);
          }
          return _json(<String, dynamic>{}, 404);
        });

        final ds = AuthRemoteDataSourceImpl(
          dio: dio,
          supabaseUrl: 'https://demo.supabase.co',
          supabaseAnonKey: 'anon-key-123',
        );

        await expectLater(
          () => ds.register(
            fullName: 'Pengguna Baru',
            email: 'Baru@Gmail.com',
            password: 'password123',
          ),
          throwsA(
            isA<EmailVerificationRequiredException>().having(
              (e) => e.email,
              'email',
              'baru@gmail.com',
            ),
          ),
        );
      },
    );

    test(
      '2. register() mendeteksi email duplikat (identities kosong) dari Supabase',
      () async {
        final dio = Dio(BaseOptions(baseUrl: 'http://127.0.0.1:3000/api/v1'));
        dio.httpClientAdapter = _MockAdapter((options) async {
          return _json(<String, dynamic>{
            'id': 'supa-user-dup',
            'email': 'sudah@gmail.com',
            'identities': <dynamic>[],
          }, 200);
        });

        final ds = AuthRemoteDataSourceImpl(
          dio: dio,
          supabaseUrl: 'https://demo.supabase.co',
          supabaseAnonKey: 'anon-key-123',
        );

        await expectLater(
          () => ds.register(
            fullName: 'Sudah Ada',
            email: 'sudah@gmail.com',
            password: 'password123',
          ),
          throwsA(
            isA<AuthFailure>().having(
              (f) => f.title,
              'title',
              'EMAIL SUDAH TERDAFTAR',
            ),
          ),
        );
      },
    );

    test(
      '3. login() memetakan error email_not_confirmed menjadi pesan Email Belum Diverifikasi',
      () async {
        final dio = Dio(BaseOptions(baseUrl: 'http://127.0.0.1:3000/api/v1'));
        dio.httpClientAdapter = _MockAdapter((options) async {
          return _json(<String, dynamic>{
            'error_code': 'email_not_confirmed',
            'msg': 'Email not confirmed',
          }, 400);
        });

        final ds = AuthRemoteDataSourceImpl(
          dio: dio,
          supabaseUrl: 'https://demo.supabase.co',
          supabaseAnonKey: 'anon-key-123',
        );

        await expectLater(
          () => ds.login(email: 'baru@gmail.com', password: 'password123'),
          throwsA(
            isA<AuthFailure>()
                .having((f) => f.code, 'code', 'EMAIL_NOT_CONFIRMED')
                .having((f) => f.title, 'title', 'Email Belum Diverifikasi'),
          ),
        );
      },
    );

    test(
      '3b. login() menyinkronkan profil via /auth/sync dengan skipAuth=true dan memetakan 409 sebagai ERR-409 non-password',
      () async {
        bool? syncSkipAuth;
        String? syncAuthHeader;

        final dio = Dio(BaseOptions(baseUrl: 'http://127.0.0.1:3000/api/v1'));
        dio.httpClientAdapter = _MockAdapter((options) async {
          if (options.uri.path.endsWith('/auth/v1/token')) {
            return _json(<String, dynamic>{
              'access_token': 'fresh-login-jwt',
              'refresh_token': 'fresh-refresh-jwt',
            }, 200);
          }
          if (options.uri.path.endsWith('/auth/sync')) {
            syncSkipAuth = options.extra['skipAuth'] as bool?;
            syncAuthHeader = options.headers['Authorization']?.toString();
            return _json(<String, dynamic>{
              'success': false,
              'error': <String, dynamic>{
                'code': 'CONFLICT',
                'message':
                    'Email sudah terdaftar. Verifikasi email Anda terlebih dahulu sebelum masuk.',
              },
            }, 409);
          }
          return _json(<String, dynamic>{}, 404);
        });

        final ds = AuthRemoteDataSourceImpl(
          dio: dio,
          supabaseUrl: 'https://demo.supabase.co',
          supabaseAnonKey: 'anon-key-123',
        );

        await expectLater(
          () => ds.login(email: 'user@gmail.com', password: 'password123'),
          throwsA(
            isA<AuthFailure>()
                .having((f) => f.code, 'code', 'ERR-409')
                .having((f) => f.title, 'title', 'Sinkronisasi Akun Gagal')
                .having((f) => f.field, 'field', isNull),
          ),
        );

        expect(syncSkipAuth, isTrue);
        expect(syncAuthHeader, 'Bearer fresh-login-jwt');
      },
    );
  });

  group('RegisterScreen — Modal Verifikasi Email & Pre-fill LoginScreen', () {
    testWidgets(
      '4. Menampilkan RegisterVerificationDialog (bukan banner error), kirim ulang email, lalu membuka LoginScreen dengan email terisi',
      (tester) async {
        await tester.binding.setSurfaceSize(const Size(390, 884));
        final fakeAuthRemote = _VerificationRequiredAuthRemoteDataSource();

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              ...buildTestProviderOverrides(authRemoteDs: fakeAuthRemote),
              authLocalDataSourceProvider.overrideWithValue(
                InMemoryAuthLocalDataSource(),
              ),
            ],
            child: const MaterialApp(home: RegisterScreen()),
          ),
        );
        await tester.pumpAndSettle();

        final textFields = find.byType(TextField);
        await tester.enterText(textFields.at(0), 'Faiq Pelanggan');
        await tester.enterText(textFields.at(1), 'faiq.baru@gmail.com');
        await tester.enterText(textFields.at(2), 'password123');
        await tester.enterText(textFields.at(3), 'password123');

        final agreeText = find.text(
          'Saya menyetujui Syarat Lisensi E-Book & Kebijakan Privasi',
          findRichText: true,
        );
        await tester.ensureVisible(agreeText);
        await tester.tap(agreeText);
        await tester.pump();

        final submitBtn = find.text('BUAT AKUN SEKARANG');
        await tester.ensureVisible(submitBtn);
        await tester.tap(submitBtn);
        await tester.pumpAndSettle();

        expect(find.byType(LoginErrorBanner), findsNothing);
        expect(find.byType(RegisterVerificationDialog), findsOneWidget);
        expect(find.text('CEK KOTAK MASUK EMAIL!'), findsOneWidget);
        expect(find.text('faiq.baru@gmail.com'), findsWidgets);

        await tester.tap(find.byKey(const Key('verification_resend_button')));
        await tester.pumpAndSettle();

        expect(fakeAuthRemote.resendCount, 1);
        expect(fakeAuthRemote.lastResentEmail, 'faiq.baru@gmail.com');
        expect(
          find.byKey(const Key('verification_resend_feedback')),
          findsOneWidget,
        );

        await tester.tap(
          find.byKey(const Key('verification_go_to_login_button')),
        );
        await tester.pumpAndSettle();

        expect(find.byType(LoginScreen), findsOneWidget);
        expect(find.text('faiq.baru@gmail.com'), findsOneWidget);
      },
    );
  });
}
