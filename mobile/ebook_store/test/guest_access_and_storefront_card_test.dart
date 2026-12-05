import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:ebook_store/core/widgets/storefront_book_cover.dart';
import 'package:ebook_store/core/widgets/storefront_category_badge.dart';
import 'package:ebook_store/core/widgets/storefront_ebook_card.dart';
import 'package:ebook_store/features/auth/data/datasources/auth_local_datasource.dart';
import 'package:ebook_store/features/auth/data/datasources/auth_remote_datasource.dart';
import 'package:ebook_store/features/auth/domain/entities/user_entity.dart';
import 'package:ebook_store/features/auth/presentation/providers/auth_provider.dart';
import 'package:ebook_store/features/cart/presentation/pages/cart_screen.dart';
import 'package:ebook_store/features/catalog/presentation/pages/catalog_screen.dart';
import 'package:ebook_store/features/catalog/presentation/pages/ebook_detail_screen.dart';
import 'package:ebook_store/features/checkout/presentation/pages/checkout_screen.dart';
import 'package:ebook_store/features/home/presentation/pages/home_screen.dart';
import 'package:ebook_store/features/library/presentation/pages/library_screen.dart';
import 'package:ebook_store/features/profile_transactions/presentation/pages/profile_transactions_screen.dart';
import 'package:ebook_store/theme/app_colors.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'helpers/test_fakes.dart';

class _MockAuthFlowAdapter implements HttpClientAdapter {
  int publicConfigCalls = 0;
  int supabaseLoginCalls = 0;
  int backendSyncCalls = 0;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final uri = options.uri.toString();

    if (uri.endsWith('/auth/public-config')) {
      publicConfigCalls++;
      return ResponseBody.fromString(
        jsonEncode(<String, dynamic>{
          'success': true,
          'message': 'Konfigurasi publik autentikasi berhasil diambil',
          'data': <String, dynamic>{
            'supabaseUrl': 'https://demo-project.supabase.co',
            'supabaseAnonKey': 'sb_publishable_demo_anon_key',
            'isConfigured': true,
          },
        }),
        200,
        headers: <String, List<String>>{
          Headers.contentTypeHeader: <String>[Headers.jsonContentType],
        },
      );
    }

    if (uri.contains('demo-project.supabase.co/auth/v1/token')) {
      supabaseLoginCalls++;
      return ResponseBody.fromString(
        jsonEncode(<String, dynamic>{
          'access_token': 'jwt-web-customer-token',
          'user': <String, dynamic>{
            'id': 'web-user-001',
            'email': 'pengunjung.web@bukukita.id',
            'user_metadata': <String, dynamic>{'full_name': 'Sinta Pengunjung'},
          },
        }),
        200,
        headers: <String, List<String>>{
          Headers.contentTypeHeader: <String>[Headers.jsonContentType],
        },
      );
    }

    if (uri.endsWith('/auth/sync')) {
      backendSyncCalls++;
      return ResponseBody.fromString(
        jsonEncode(<String, dynamic>{
          'success': true,
          'message': 'Profil pengguna berhasil disinkronkan',
          'data': <String, dynamic>{
            'id': 'web-user-001',
            'email': 'pengunjung.web@bukukita.id',
            'fullName': 'Sinta Pengunjung Web',
            'role': 'CUSTOMER',
            'isActive': true,
          },
        }),
        200,
        headers: <String, List<String>>{
          Headers.contentTypeHeader: <String>[Headers.jsonContentType],
        },
      );
    }

    return ResponseBody.fromString(
      jsonEncode(<String, dynamic>{'success': false, 'message': 'Not Found'}),
      404,
      headers: <String, List<String>>{
        Headers.contentTypeHeader: <String>[Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Navigasi Guest-First, Pembatasan Akses & Keselarasan Kartu E-Book', () {
    testWidgets(
      '1. Pengunjung bebas menjelajahi Beranda, Katalog, dan Detail E-Book, tetapi Pustaka/Akun/Keranjang/Beli terkunci',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              ...buildTestProviderOverrides(),
              authLocalDataSourceProvider.overrideWithValue(
                InMemoryAuthLocalDataSource(),
              ),
            ],
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        // Beranda tampil untuk pengunjung dengan indikator terkunci
        expect(find.text('Halo, Pengunjung'), findsOneWidget);
        expect(find.byKey(const Key('header_login_button')), findsOneWidget);
        expect(find.byKey(const Key('cart_locked_badge')), findsOneWidget);
        expect(find.byKey(const Key('bottom_nav_lock_pustaka')), findsOneWidget);
        expect(find.byKey(const Key('bottom_nav_lock_akun')), findsOneWidget);

        // Tap Pustaka -> diblokir & memunculkan bottom sheet (tidak pindah ke LibraryScreen)
        await tester.tap(find.byKey(const Key('bottom_nav_pustaka')));
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('guest_auth_required_sheet')), findsOneWidget);
        expect(find.text('Masuk untuk Membuka Pustaka E-Book'), findsOneWidget);
        expect(find.byType(LibraryScreen), findsNothing);
        await tester.tap(find.byKey(const Key('guest_prompt_close_button')));
        await tester.pumpAndSettle();

        // Tap Akun -> diblokir & memunculkan bottom sheet (tidak pindah ke ProfileTransactionsScreen)
        await tester.tap(find.byKey(const Key('bottom_nav_akun')));
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('guest_auth_required_sheet')), findsOneWidget);
        expect(find.text('Masuk untuk Membuka Akun Pelanggan'), findsOneWidget);
        expect(find.byType(ProfileTransactionsScreen), findsNothing);
        await tester.tap(find.byKey(const Key('guest_prompt_close_button')));
        await tester.pumpAndSettle();

        // Tap Keranjang -> diblokir & tidak membuka CartScreen
        await tester.tap(find.byKey(const Key('cart_button')));
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('guest_auth_required_sheet')), findsOneWidget);
        expect(
          find.text('Masuk untuk Membuka Keranjang Belanja'),
          findsOneWidget,
        );
        expect(find.byType(CartScreen), findsNothing);
        await tester.tap(find.byKey(const Key('guest_prompt_close_button')));
        await tester.pumpAndSettle();

        // Tap tombol BELI pada kartu e-book -> diblokir & tidak membuka CheckoutScreen
        final buyBtn = find.byKey(const Key('book_card_buy_eb-007'));
        await tester.ensureVisible(buyBtn);
        await tester.pumpAndSettle();
        await tester.tap(buyBtn);
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('guest_auth_required_sheet')), findsOneWidget);
        expect(find.byType(CheckoutScreen), findsNothing);
        await tester.tap(find.byKey(const Key('guest_prompt_close_button')));
        await tester.pumpAndSettle();

        // Pengunjung bebas membuka tab Katalog
        await tester.tap(find.byKey(const Key('bottom_nav_katalog')));
        await tester.pumpAndSettle();
        expect(find.byType(CatalogScreen), findsOneWidget);
        expect(find.text('Desain Sistem Modern'), findsOneWidget);

        // Pengunjung bebas membuka halaman Detail E-Book dari Katalog
        final cardDetail = find.byKey(const Key('ebook_card_eb-007'));
        await tester.ensureVisible(cardDetail);
        await tester.tap(cardDetail);
        await tester.pumpAndSettle();
        expect(find.byType(EbookDetailScreen), findsOneWidget);
        expect(find.text('Detail E-Book'), findsOneWidget);

        // Namun tombol + KERANJANG di halaman detail tetap diblokir untuk pengunjung
        await tester.tap(find.byKey(const Key('detail_add_to_cart_button')));
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('guest_auth_required_sheet')), findsOneWidget);
      },
    );

    testWidgets(
      '2. Akses langsung ke CartScreen, LibraryScreen, dan ProfileTransactionsScreen saat guest menampilkan ProtectedAreaGate',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        for (final protectedScreen in const <Widget>[
          CartScreen(),
          LibraryScreen(),
          ProfileTransactionsScreen(),
        ]) {
          await tester.pumpWidget(
            ProviderScope(
              overrides: buildTestProviderOverrides(),
              child: MaterialApp(home: protectedScreen),
            ),
          );
          await tester.pumpAndSettle();

          expect(find.byKey(const Key('protected_area_gate')), findsOneWidget);
          expect(find.text('AREA KHUSUS PELANGGAN'), findsOneWidget);
          expect(
            find.byKey(const Key('protected_gate_login_button')),
            findsOneWidget,
          );
        }
      },
    );

    testWidgets(
      '3. Login dari lembar peringatan pengunjung membuka akses Pustaka, Akun, dan Keranjang',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              ...buildTestProviderOverrides(),
              authLocalDataSourceProvider.overrideWithValue(
                InMemoryAuthLocalDataSource(),
              ),
            ],
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        // Tap tab Pustaka saat guest -> buka sheet -> pilih MASUK AKUN
        await tester.tap(find.byKey(const Key('bottom_nav_pustaka')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('guest_prompt_login_button')));
        await tester.pumpAndSettle();

        // Isi kredensial pelanggan dan masuk
        await tester.enterText(
          find.widgetWithText(TextField, 'nama@email.com'),
          'pelanggan@ebookstore.com',
        );
        await tester.enterText(
          find.widgetWithText(TextField, '••••••••'),
          'password123',
        );
        await tester.tap(find.text('MASUK SEKARANG'));
        await tester.pump(const Duration(milliseconds: 200));
        await tester.pumpAndSettle();

        // Otomatis masuk ke tab Pustaka dan kunci terbuka
        expect(find.byType(LibraryScreen), findsOneWidget);
        expect(find.text('PERPUSTAKAAN DIGITAL'), findsOneWidget);
        expect(find.byKey(const Key('bottom_nav_lock_pustaka')), findsNothing);
        expect(find.byKey(const Key('bottom_nav_lock_akun')), findsNothing);
        expect(find.byKey(const Key('cart_locked_badge')), findsNothing);
        expect(find.byKey(const Key('profile_avatar_button')), findsOneWidget);
      },
    );

    test(
      '4. AuthRemoteDataSourceImpl mengambil konfigurasi Supabase dari /auth/public-config agar akun pengunjung-web bisa login tanpa dart-define',
      () async {
        final adapter = _MockAuthFlowAdapter();
        final dio = Dio(BaseOptions(baseUrl: 'http://localhost:3000/api/v1'));
        dio.httpClientAdapter = adapter;

        final remoteDs = AuthRemoteDataSourceImpl(
          dio: dio,
          supabaseUrl: '',
          supabaseAnonKey: '',
        );

        final user = await remoteDs.login(
          email: 'pengunjung.web@bukukita.id',
          password: 'password123',
        );

        expect(adapter.publicConfigCalls, 1);
        expect(adapter.supabaseLoginCalls, 1);
        expect(adapter.backendSyncCalls, 1);
        expect(user.id, 'web-user-001');
        expect(user.email, 'pengunjung.web@bukukita.id');
        expect(user.fullName, 'Sinta Pengunjung Web');
        expect(user.role, UserRole.customer);
        expect(user.token, 'jwt-web-customer-token');
      },
    );

    testWidgets(
      '5. StorefrontEbookCard selaras pengunjung-web (Grid & List, cover artwork fallback, badge kategori, status Di Troli) tanpa overflow di 320-430px',
      (WidgetTester tester) async {
        final techStyle = resolveStorefrontCategoryStyle(
          categoryId: 'cat-technology',
          categoryName: 'Teknologi',
        );
        expect(techStyle.backgroundColor, AppColors.nbBlue);
        final aiStyle = resolveStorefrontCategoryStyle(
          categoryName: 'Sains Data & AI',
        );
        expect(aiStyle.backgroundColor, AppColors.nbLavender);
        final designStyle = resolveStorefrontCategoryStyle(
          categoryName: 'Desain UI/UX',
        );
        expect(designStyle.backgroundColor, AppColors.nbYellow);

        final viewports = <Size>[
          const Size(320, 640),
          const Size(360, 800),
          const Size(390, 884),
          const Size(412, 915),
          const Size(430, 932),
        ];

        for (final size in viewports) {
          tester.view.physicalSize = size;
          tester.view.devicePixelRatio = 1.0;

          await tester.pumpWidget(
            MaterialApp(
              home: Scaffold(
                body: SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: <Widget>[
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Expanded(
                            child: StorefrontEbookCard(
                              id: 'eb-grid-1',
                              title: 'Arsitektur Sistem Informasi Modern',
                              author: 'Hendra Wijaya',
                              price: 68000,
                              categoryId: 'cat-technology',
                              categoryName: 'Teknologi & Software',
                              ratingAvg: 4.9,
                              salesCount: 150,
                              rank: 1,
                              isInCart: false,
                              mode: StorefrontEbookCardMode.grid,
                              onCardTap: () {},
                              onAddToCartTap: () {},
                              onBuyTap: () {},
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: StorefrontEbookCard(
                              id: 'eb-grid-2',
                              title: 'Desain Produk Digital & UI/UX',
                              author: 'Maya Salsabila',
                              price: 55000,
                              categoryName: 'Desain UI/UX',
                              ratingAvg: 0,
                              isInCart: true,
                              mode: StorefrontEbookCardMode.grid,
                              onCardTap: () {},
                              onAddToCartTap: () {},
                              onBuyTap: () {},
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      StorefrontEbookCard(
                        id: 'eb-list-1',
                        title: 'Machine Learning Terapan untuk Bisnis',
                        author: 'Rian Adriansyah',
                        price: 79000,
                        categoryName: 'Data & AI',
                        publishedYear: 2026,
                        ratingAvg: 4.8,
                        salesCount: 88,
                        isInCart: true,
                        mode: StorefrontEbookCardMode.list,
                        onCardTap: () {},
                        onAddToCartTap: () {},
                        onBuyTap: () {},
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
          await tester.pumpAndSettle();

          expect(find.byType(StorefrontBookCover), findsNWidgets(3));
          expect(find.byType(StorefrontCategoryBadge), findsNWidgets(3));
          expect(find.text('TOP #1'), findsOneWidget);
          expect(find.text('PDF'), findsNWidgets(3));
          expect(find.text('Oleh Hendra Wijaya'), findsOneWidget);
          expect(find.text('DI TROLI'), findsOneWidget);
          expect(find.text('BELI'), findsNWidgets(3));
          expect(tester.takeException(), isNull);
        }

        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      },
    );

    testWidgets(
      '6. Logout dari tab Akun di HomeScreen mengembalikan ke Beranda mode pengunjung dan mengunci kembali Pustaka/Akun/Keranjang',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              ...buildTestProviderOverrides(
                authenticatedUser: testAuthenticatedCustomer,
              ),
              authLocalDataSourceProvider.overrideWithValue(
                InMemoryAuthLocalDataSource(),
              ),
            ],
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        // Pelanggan membuka tab Akun
        await tester.tap(find.byKey(const Key('bottom_nav_akun')));
        await tester.pumpAndSettle();
        expect(find.byType(ProfileTransactionsScreen), findsOneWidget);

        // Tekan tombol logout dan konfirmasi
        await tester.tap(find.byKey(const Key('profile_logout_icon_button')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('dialog_confirm_logout_button')));
        await tester.pumpAndSettle();

        // Kembali ke Beranda sebagai Pengunjung dengan akses terkunci kembali
        expect(find.byKey(const Key('home_scroll_view')), findsOneWidget);
        expect(find.text('Halo, Pengunjung'), findsOneWidget);
        expect(find.byKey(const Key('header_login_button')), findsOneWidget);
        expect(find.byKey(const Key('cart_locked_badge')), findsOneWidget);
        expect(find.byKey(const Key('bottom_nav_lock_pustaka')), findsOneWidget);
        expect(find.byKey(const Key('bottom_nav_lock_akun')), findsOneWidget);
      },
    );
  });
}
