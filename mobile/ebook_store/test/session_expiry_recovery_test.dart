import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:ebook_store/core/network/dio_client.dart';
import 'package:ebook_store/features/auth/data/datasources/auth_local_datasource.dart';
import 'package:ebook_store/features/auth/domain/entities/user_entity.dart';
import 'package:ebook_store/features/auth/domain/repositories/auth_repository.dart';
import 'package:ebook_store/features/auth/presentation/pages/login_screen.dart';
import 'package:ebook_store/features/checkout/domain/entities/checkout_failure.dart';
import 'package:ebook_store/features/checkout/domain/entities/order_entity.dart';
import 'package:ebook_store/features/checkout/domain/repositories/checkout_repository.dart';
import 'package:ebook_store/features/library/data/datasources/library_remote_datasource.dart';
import 'package:ebook_store/features/library/data/models/ebook_access_model.dart';
import 'package:ebook_store/features/library/data/models/signed_url_model.dart';
import 'package:ebook_store/features/library/presentation/pages/library_screen.dart';
import 'package:ebook_store/features/profile_transactions/domain/entities/profile_failure.dart';
import 'package:ebook_store/features/profile_transactions/domain/entities/user_profile_entity.dart';
import 'package:ebook_store/features/profile_transactions/domain/repositories/profile_repository.dart';
import 'package:ebook_store/features/profile_transactions/presentation/pages/profile_transactions_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

class _FakeHttpClientAdapter implements HttpClientAdapter {
  final Future<ResponseBody> Function(RequestOptions options) onFetch;

  _FakeHttpClientAdapter(this.onFetch);

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) {
    return onFetch(options);
  }

  @override
  void close({bool force = false}) {}
}

ResponseBody _jsonBody(Map<String, dynamic> data, int statusCode) {
  return ResponseBody.fromString(
    jsonEncode(data),
    statusCode,
    headers: const <String, List<String>>{
      Headers.contentTypeHeader: <String>['application/json'],
    },
  );
}

class _UnauthLibraryRemoteDataSource implements LibraryRemoteDataSource {
  @override
  Future<List<EbookAccessModel>> getMyLibrary() async {
    throw UnauthenticatedException('Sesi tidak valid atau kedaluwarsa');
  }

  @override
  Future<SignedUrlModel> getSignedAccessUrl(String ebookId) async {
    throw UnauthenticatedException('Sesi tidak valid atau kedaluwarsa');
  }

  @override
  Future<bool> checkOwnership(String ebookId) async => false;
}

class _FailingProfileRepository implements ProfileRepository {
  final ProfileFailure failure;

  _FailingProfileRepository(this.failure);

  @override
  Future<UserProfileEntity> getProfile() async => throw failure;

  @override
  Future<UserProfileEntity> updateProfile({
    String? fullName,
    String? phone,
  }) async => throw failure;
}

class _UnauthCheckoutRepository implements CheckoutRepository {
  @override
  Future<OrderEntity> createOrder(List<String> ebookIds) async =>
      throw CheckoutFailure.unauthenticated('Sesi tidak valid atau kedaluwarsa');

  @override
  Future<OrderEntity> getOrderById(String orderId) async =>
      throw CheckoutFailure.unauthenticated('Sesi tidak valid atau kedaluwarsa');

  @override
  Future<List<OrderEntity>> getMyOrders({int page = 1, int limit = 10}) async =>
      throw CheckoutFailure.unauthenticated('Sesi tidak valid atau kedaluwarsa');

  @override
  Future<OrderEntity> cancelOrder(String orderId) async =>
      throw CheckoutFailure.unauthenticated('Sesi tidak valid atau kedaluwarsa');
}

class _SpyAuthRepository implements AuthRepository {
  bool logoutCalled = false;

  @override
  Future<UserEntity?> getCurrentUser() async => null;

  @override
  Future<UserEntity> login({
    required String email,
    required String password,
    bool rememberMe = false,
  }) async => throw UnimplementedError();

  @override
  Future<void> logout() async {
    logoutCalled = true;
  }

  @override
  Future<UserEntity> register({
    required String fullName,
    required String email,
    required String password,
  }) async => throw UnimplementedError();

  @override
  Future<void> updateCachedUser(UserEntity user) async {}

  @override
  Future<void> resendSignupVerification({required String email}) async {}
}

void main() {
  group('Dio 401 auto-refresh & token persistence', () {
    test(
      '1. Menyegarkan token JWT kedaluwarsa sekali untuk request 401 konkuren dan me-retry',
      () async {
        final local = InMemoryAuthLocalDataSource();
        await local.saveToken('expired-jwt-token');
        await local.saveRefreshToken('valid-refresh-token-1');

        var refreshCalls = 0;
        var publicConfigCalls = 0;

        final dio = createAuthorizedDio(
          authLocalDataSource: local,
          baseUrl: 'http://127.0.0.1:3000/api/v1',
          supabaseUrl: '',
          supabaseAnonKey: '',
        );

        dio.httpClientAdapter = _FakeHttpClientAdapter((options) async {
          final uri = options.uri.toString();

          if (uri.endsWith('/auth/public-config')) {
            publicConfigCalls++;
            return _jsonBody(<String, dynamic>{
              'success': true,
              'data': <String, dynamic>{
                'supabaseUrl': 'https://demo-project.supabase.co',
                'supabaseAnonKey': 'anon-public-key-123',
              },
            }, 200);
          }

          if (uri.startsWith(
            'https://demo-project.supabase.co/auth/v1/token',
          )) {
            refreshCalls++;
            expect(options.queryParameters['grant_type'], 'refresh_token');
            expect(options.headers['apikey'], 'anon-public-key-123');
            expect(options.headers['Authorization'], isNull);
            await Future<void>.delayed(const Duration(milliseconds: 20));
            return _jsonBody(<String, dynamic>{
              'access_token': 'fresh-jwt-token',
              'refresh_token': 'rotated-refresh-token-2',
            }, 200);
          }

          final authHeader = options.headers['Authorization']?.toString();
          if (authHeader != 'Bearer fresh-jwt-token') {
            return _jsonBody(<String, dynamic>{
              'success': false,
              'error': <String, dynamic>{
                'code': 'UNAUTHENTICATED',
                'message': 'Sesi tidak valid atau kedaluwarsa',
              },
            }, 401);
          }

          if (uri.endsWith('/users/me')) {
            return _jsonBody(<String, dynamic>{
              'success': true,
              'data': <String, dynamic>{'id': 'u-1', 'fullName': 'Faiq'},
            }, 200);
          }

          if (uri.contains('/orders/me')) {
            return _jsonBody(<String, dynamic>{
              'success': true,
              'data': <dynamic>[],
            }, 200);
          }

          return _jsonBody(<String, dynamic>{'success': false}, 404);
        });

        final responses = await Future.wait<Response<Map<String, dynamic>>>([
          dio.get<Map<String, dynamic>>('/users/me'),
          dio.get<Map<String, dynamic>>('/orders/me'),
        ]);

        expect(responses[0].statusCode, 200);
        expect(responses[1].statusCode, 200);
        expect(publicConfigCalls, 1);
        expect(refreshCalls, 1);
        expect(await local.getToken(), 'fresh-jwt-token');
        expect(await local.getRefreshToken(), 'rotated-refresh-token-2');
      },
    );

    test(
      '2. Mengembalikan 401 bersih tanpa loop ketika refresh_token belum tersimpan',
      () async {
        final local = InMemoryAuthLocalDataSource();
        await local.saveToken('expired-legacy-token');

        var requestCount = 0;
        final dio = createAuthorizedDio(
          authLocalDataSource: local,
          baseUrl: 'http://127.0.0.1:3000/api/v1',
          supabaseUrl: 'https://demo-project.supabase.co',
          supabaseAnonKey: 'anon-public-key-123',
        );

        dio.httpClientAdapter = _FakeHttpClientAdapter((options) async {
          requestCount++;
          return _jsonBody(<String, dynamic>{
            'success': false,
            'error': <String, dynamic>{
              'code': 'UNAUTHENTICATED',
              'message': 'Sesi tidak valid atau kedaluwarsa',
            },
          }, 401);
        });

        await expectLater(
          () => dio.get<Map<String, dynamic>>('/users/me'),
          throwsA(
            isA<DioException>().having(
              (e) => e.response?.statusCode,
              'statusCode',
              401,
            ),
          ),
        );
        expect(requestCount, 1);
      },
    );
  });

  group('Pemulihan UI saat sesi kedaluwarsa di Pustaka & Akun', () {
    testWidgets(
      '3. LibraryScreen menampilkan tombol MASUK ULANG pada 401 dan membuka LoginScreen',
      (tester) async {
        final spyAuth = _SpyAuthRepository();

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              libraryDs: _UnauthLibraryRemoteDataSource(),
              authRepo: spyAuth,
              authenticatedUser: testAuthenticatedCustomer,
            ),
            child: const MaterialApp(
              home: Scaffold(body: LibraryScreen(isEmbedded: true)),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('[ SESI BERAKHIR ]'), findsOneWidget);
        expect(find.text('Sesi Masuk Kedaluwarsa'), findsOneWidget);
        expect(find.byKey(const Key('library_relogin_button')), findsOneWidget);
        expect(find.byKey(const Key('library_retry_button')), findsOneWidget);

        await tester.tap(find.byKey(const Key('library_relogin_button')));
        await tester.pumpAndSettle();

        expect(spyAuth.logoutCalled, isTrue);
        expect(find.byType(LoginScreen), findsOneWidget);
      },
    );

    testWidgets(
      '4. ProfileTransactionsScreen menampilkan tombol Masuk Ulang pada 401 dan membuka LoginScreen',
      (tester) async {
        final spyAuth = _SpyAuthRepository();

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              profileRepo: _FailingProfileRepository(
                ProfileFailure.unauthenticated(),
              ),
              checkoutRepo: _UnauthCheckoutRepository(),
              authRepo: spyAuth,
              authenticatedUser: testAuthenticatedCustomer,
            ),
            child: const MaterialApp(
              home: Scaffold(body: ProfileTransactionsScreen(isEmbedded: true)),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('profile_relogin_button')), findsOneWidget);
        expect(find.byKey(const Key('orders_relogin_button')), findsOneWidget);

        await tester.tap(find.byKey(const Key('profile_relogin_button')));
        await tester.pumpAndSettle();

        expect(spyAuth.logoutCalled, isTrue);
        expect(find.byType(LoginScreen), findsOneWidget);
      },
    );

    testWidgets(
      '5. ProfileTransactionsScreen tetap menyediakan Keluar Akun saat error profil non-401',
      (tester) async {
        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              profileRepo: _FailingProfileRepository(
                ProfileFailure.server('Server sedang sibuk'),
              ),
              authenticatedUser: testAuthenticatedCustomer,
            ),
            child: const MaterialApp(
              home: Scaffold(body: ProfileTransactionsScreen(isEmbedded: true)),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(
          find.byKey(const Key('profile_error_logout_button')),
          findsOneWidget,
        );
        expect(find.text('Keluar Akun'), findsOneWidget);
      },
    );
  });
}
