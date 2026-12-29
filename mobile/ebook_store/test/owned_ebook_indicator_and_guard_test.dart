import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:ebook_store/features/cart/domain/entities/cart_item.dart';
import 'package:ebook_store/features/cart/presentation/pages/cart_screen.dart';
import 'package:ebook_store/features/catalog/presentation/pages/catalog_screen.dart';
import 'package:ebook_store/features/catalog/presentation/pages/ebook_detail_screen.dart';
import 'package:ebook_store/features/checkout/domain/entities/checkout_failure.dart';
import 'package:ebook_store/features/checkout/domain/entities/order_entity.dart';
import 'package:ebook_store/features/checkout/domain/repositories/checkout_repository.dart';
import 'package:ebook_store/features/checkout/presentation/pages/checkout_screen.dart';
import 'package:ebook_store/features/home/presentation/pages/home_screen.dart';
import 'package:ebook_store/features/library/data/datasources/library_remote_datasource.dart';
import 'package:ebook_store/features/library/data/models/ebook_access_model.dart';
import 'package:ebook_store/features/library/presentation/pages/in_app_pdf_reader_screen.dart';
import 'package:ebook_store/features/library/presentation/pages/library_screen.dart';
import 'package:ebook_store/features/library/presentation/widgets/pdf_document_view.dart';
import 'package:ebook_store/features/recommendations/presentation/pages/best_recommendations_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'helpers/test_fakes.dart';

class _ConflictCheckoutRepository implements CheckoutRepository {
  int createOrderCalls = 0;

  @override
  Future<OrderEntity> createOrder(List<String> ebookIds) async {
    createOrderCalls++;
    throw CheckoutFailure.conflict(
      'Anda sudah memiliki hak akses ke e-book: Desain Sistem Modern',
    );
  }

  @override
  Future<OrderEntity> getOrderById(String orderId) =>
      throw UnimplementedError();

  @override
  Future<List<OrderEntity>> getMyOrders({int page = 1, int limit = 10}) async =>
      const <OrderEntity>[];

  @override
  Future<OrderEntity> cancelOrder(String orderId) => throw UnimplementedError();
}

class _PaginatedOrdersAdapter implements HttpClientAdapter {
  final List<int> requestedPages = <int>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final path = options.path;
    if (path == '/orders/me') {
      final page = (options.queryParameters['page'] as num?)?.toInt() ?? 1;
      requestedPages.add(page);
      final orderPayload = page == 1
          ? <Map<String, dynamic>>[
              <String, dynamic>{
                'id': 'ord-page-1',
                'createdAt': '2026-12-01T10:00:00.000Z',
                'items': <Map<String, dynamic>>[
                  <String, dynamic>{
                    'id': 'oi-1',
                    'ebookId': 'eb-page-1',
                    'ebook': <String, dynamic>{
                      'id': 'eb-page-1',
                      'title': 'Buku Halaman 1',
                      'author': 'Penulis 1',
                      'coverUrl': 'https://example.com/c1.jpg',
                      'pageCount': 120,
                    },
                  },
                ],
              },
            ]
          : <Map<String, dynamic>>[
              <String, dynamic>{
                'id': 'ord-page-2',
                'createdAt': '2026-11-15T10:00:00.000Z',
                'items': <Map<String, dynamic>>[
                  <String, dynamic>{
                    'id': 'oi-2',
                    'ebookId': 'eb-page-2',
                    'ebook': <String, dynamic>{
                      'id': 'eb-page-2',
                      'title': 'Buku Halaman 2',
                      'author': 'Penulis 2',
                      'coverUrl': 'https://example.com/c2.jpg',
                      'pageCount': 200,
                    },
                  },
                ],
              },
            ];

      return ResponseBody.fromString(
        jsonEncode(<String, dynamic>{
          'success': true,
          'data': orderPayload,
          'meta': <String, dynamic>{'page': page, 'limit': 50, 'totalPages': 2},
        }),
        200,
        headers: <String, List<String>>{
          Headers.contentTypeHeader: <String>[Headers.jsonContentType],
        },
      );
    }

    return ResponseBody.fromString(
      jsonEncode(<String, dynamic>{'success': false}),
      404,
      headers: <String, List<String>>{
        Headers.contentTypeHeader: <String>[Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

List<EbookAccessModel> _ownedEb007Library() {
  return <EbookAccessModel>[
    EbookAccessModel(
      id: 'acc-owned-007',
      ebookId: 'eb-007',
      title: 'Desain Sistem Modern',
      author: 'Ahmad Fauzi',
      grantedAt: DateTime(2026, 12, 1),
      isRevoked: false,
      totalPages: 380,
      currentPage: 15,
    ),
  ];
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Indikator SUDAH DIBELI & Pencegahan Pembelian Ulang E-Book', () {
    testWidgets(
      '1. Beranda menampilkan tanda SUDAH DIBELI dan tombol BACA (tanpa BELI/Troli) untuk e-book yang sudah dibeli',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: <Override>[
              ...buildTestProviderOverrides(
                authenticatedUser: testAuthenticatedCustomer,
                libraryDs: TestLibraryRemoteDataSource(
                  customItems: _ownedEb007Library(),
                ),
              ),
              pdfDocumentViewBuilderProvider.overrideWithValue(
                (context, props) =>
                    const SizedBox.shrink(key: Key('pdf_document_view')),
              ),
            ],
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        // Featured recommendation (eb-007) sudah dibeli -> ada badge SUDAH DIBELI & tombol BACA
        expect(find.byKey(const Key('featured_book_owned_badge')), findsOneWidget);
        expect(find.byKey(const Key('featured_book_read_button')), findsOneWidget);
        expect(
          find.byKey(const Key('featured_book_add_cart_button')),
          findsNothing,
        );

        // Rilisan Terbaru: eb-007 sudah dibeli -> badge & tombol BACA; eb-001 belum dibeli -> + Troli & BELI
        final ownedCardBadge = find.byKey(const Key('book_card_owned_eb-007'));
        await tester.ensureVisible(ownedCardBadge);
        await tester.pumpAndSettle();

        expect(ownedCardBadge, findsOneWidget);
        expect(find.byKey(const Key('book_card_read_eb-007')), findsOneWidget);
        expect(find.byKey(const Key('book_card_add_eb-007')), findsNothing);
        expect(find.byKey(const Key('book_card_buy_eb-007')), findsNothing);

        expect(find.byKey(const Key('book_card_owned_eb-001')), findsNothing);
        expect(find.byKey(const Key('book_card_add_eb-001')), findsOneWidget);
        expect(find.byKey(const Key('book_card_buy_eb-001')), findsOneWidget);

        // Menekan tombol BACA membuka InAppPdfReaderScreen, bukan CheckoutScreen
        await tester.tap(find.byKey(const Key('book_card_read_eb-007')));
        await tester.pumpAndSettle();
        expect(find.byType(InAppPdfReaderScreen), findsOneWidget);
        expect(find.byType(CheckoutScreen), findsNothing);
      },
    );

    testWidgets(
      '2. Katalog (mode Grid & List) menandai e-book sudah dibeli dan aman dari overflow di 320-430px',
      (WidgetTester tester) async {
        for (final size in const <Size>[
          Size(320, 640),
          Size(360, 800),
          Size(390, 884),
          Size(430, 932),
        ]) {
          tester.view.physicalSize = size;
          tester.view.devicePixelRatio = 1.0;

          await tester.pumpWidget(
            ProviderScope(
              overrides: buildTestProviderOverrides(
                authenticatedUser: testAuthenticatedCustomer,
                libraryDs: TestLibraryRemoteDataSource(
                  customItems: _ownedEb007Library(),
                ),
              ),
              child: const MaterialApp(home: CatalogScreen()),
            ),
          );
          await tester.pumpAndSettle();

          // Mode Grid
          expect(
            find.byKey(const Key('ebook_card_owned_eb-007')),
            findsOneWidget,
          );
          expect(
            find.byKey(const Key('ebook_card_read_eb-007')),
            findsOneWidget,
          );
          expect(find.byKey(const Key('ebook_card_buy_eb-007')), findsNothing);
          expect(find.byKey(const Key('ebook_card_add_eb-007')), findsNothing);
          expect(find.byKey(const Key('ebook_card_buy_eb-001')), findsOneWidget);
          expect(tester.takeException(), isNull);

          // Switch ke Mode List
          await tester.tap(find.byKey(const Key('catalog_view_mode_list')));
          await tester.pumpAndSettle();

          expect(
            find.byKey(const Key('ebook_card_list_owned_eb-007')),
            findsOneWidget,
          );
          expect(
            find.byKey(const Key('ebook_card_list_read_eb-007')),
            findsOneWidget,
          );
          expect(
            find.byKey(const Key('ebook_card_list_buy_eb-007')),
            findsNothing,
          );
          expect(
            find.byKey(const Key('ebook_card_list_add_eb-007')),
            findsNothing,
          );
          expect(
            find.byKey(const Key('ebook_card_list_buy_eb-001')),
            findsOneWidget,
          );
          expect(tester.takeException(), isNull);
        }

        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      },
    );

    testWidgets(
      '3. Halaman Detail E-Book menampilkan badge SUDAH DIBELI, notice kepemilikan, dan tombol BACA SEKARANG',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: <Override>[
              ...buildTestProviderOverrides(
                authenticatedUser: testAuthenticatedCustomer,
                libraryDs: TestLibraryRemoteDataSource(
                  customItems: _ownedEb007Library(),
                ),
              ),
              pdfDocumentViewBuilderProvider.overrideWithValue(
                (context, props) =>
                    const SizedBox.shrink(key: Key('pdf_document_view')),
              ),
            ],
            child: const MaterialApp(
              home: EbookDetailScreen(ebookId: 'eb-007'),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('detail_owned_badge')), findsOneWidget);
        expect(find.byKey(const Key('detail_owned_notice')), findsOneWidget);
        expect(find.text('STATUS AKSES'), findsOneWidget);
        expect(find.byKey(const Key('detail_read_now_button')), findsOneWidget);
        expect(
          find.byKey(const Key('detail_open_in_library_button')),
          findsOneWidget,
        );
        expect(
          find.byKey(const Key('detail_add_to_cart_button')),
          findsNothing,
        );

        await tester.tap(find.byKey(const Key('detail_read_now_button')));
        await tester.pumpAndSettle();
        expect(find.byType(InAppPdfReaderScreen), findsOneWidget);
      },
    );

    testWidgets(
      '4. Halaman Rekomendasi E-Book Terbaik menandai e-book sudah dibeli dan mengganti tombol + BELI dengan BACA',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              authenticatedUser: testAuthenticatedCustomer,
              libraryDs: TestLibraryRemoteDataSource(
                customItems: _ownedEb007Library(),
              ),
            ),
            child: const MaterialApp(home: BestRecommendationsScreen()),
          ),
        );
        await tester.pumpAndSettle();

        // Rank #1 adalah eb-007 (sudah dibeli)
        expect(
          find.byKey(const Key('recommended_owned_badge_1')),
          findsOneWidget,
        );
        expect(find.byKey(const Key('recommended_read_btn_1')), findsOneWidget);
        expect(
          find.byKey(const Key('recommended_add_cart_btn_1')),
          findsNothing,
        );

        // Rank #2 adalah eb-001 (belum dibeli)
        expect(
          find.byKey(const Key('recommended_owned_badge_2')),
          findsNothing,
        );
        expect(
          find.byKey(const Key('recommended_add_cart_btn_2')),
          findsOneWidget,
        );
      },
    );

    testWidgets(
      '5. Keranjang menandai e-book sudah dibeli, mengeluarkannya dari total checkout, dan menyediakan tombol hapus cepat',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              authenticatedUser: testAuthenticatedCustomer,
              libraryDs: TestLibraryRemoteDataSource(
                customItems: _ownedEb007Library(),
              ),
              cartLocalDs: TestCartLocalDataSource(initialItems: testCartItems),
            ),
            child: const MaterialApp(home: CartScreen()),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('cart_owned_items_notice')), findsOneWidget);
        expect(
          find.byKey(const Key('cart_item_owned_badge_eb-007')),
          findsOneWidget,
        );
        expect(find.byKey(const Key('cart_item_read_eb-007')), findsOneWidget);
        expect(
          find.byKey(const Key('cart_item_owned_badge_eb-001')),
          findsNothing,
        );

        // Total yang ditagihkan hanya eb-001 (Rp 65.000), bukan 133.000
        final bottomTotal = tester.widget<Text>(
          find.byKey(const Key('cart_bottom_total_payable')),
        );
        expect(bottomTotal.data, 'Rp 65.000');

        // Hapus otomatis item yang sudah dibeli
        await tester.tap(find.byKey(const Key('cart_remove_owned_button')));
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('cart_item_card_eb-007')), findsNothing);
        expect(find.byKey(const Key('cart_item_card_eb-001')), findsOneWidget);
        expect(find.byKey(const Key('cart_owned_items_notice')), findsNothing);
      },
    );

    testWidgets(
      '6. Keranjang yang seluruh itemnya sudah dibeli memblokir checkout ke CheckoutScreen',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        const ownedOnlyItem = CartItem(
          id: 'eb-007',
          title: 'Desain Sistem Modern',
          author: 'Ahmad Fauzi',
          pageCount: 380,
          category: 'Teknologi & AI',
          price: 68000,
          ratingAvg: 4.9,
        );

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              authenticatedUser: testAuthenticatedCustomer,
              libraryDs: TestLibraryRemoteDataSource(
                customItems: _ownedEb007Library(),
              ),
              cartLocalDs: TestCartLocalDataSource(
                initialItems: const <CartItem>[ownedOnlyItem],
              ),
            ),
            child: const MaterialApp(home: CartScreen()),
          ),
        );
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const Key('cart_checkout_button')));
        await tester.pumpAndSettle();

        expect(find.byType(CheckoutScreen), findsNothing);
        expect(find.textContaining('sudah Anda beli'), findsWidgets);
      },
    );

    testWidgets(
      '7. CheckoutScreen memblokir pembelian e-book yang sudah dimiliki pada langkah Tinjau dan menangani konflik 409 dengan tombol Buka Pustaka',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        const ownedCartItem = CartItem(
          id: 'eb-007',
          title: 'Desain Sistem Modern',
          author: 'Ahmad Fauzi',
          pageCount: 380,
          category: 'Teknologi & AI',
          price: 68000,
          ratingAvg: 4.9,
        );

        // 7a. Sudah terdeteksi di libraryProvider -> langkah Tinjau menampilkan banner & tombol nonaktif
        final conflictRepo = _ConflictCheckoutRepository();
        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              authenticatedUser: testAuthenticatedCustomer,
              libraryDs: TestLibraryRemoteDataSource(
                customItems: _ownedEb007Library(),
              ),
              checkoutRepo: conflictRepo,
            ),
            child: const MaterialApp(
              home: CheckoutScreen(checkoutItems: <CartItem>[ownedCartItem]),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(
          find.byKey(const Key('checkout_owned_conflict_banner')),
          findsOneWidget,
        );
        expect(find.text('E-BOOK SUDAH DIBELI'), findsWidgets);

        await tester.tap(
          find.byKey(const Key('checkout_proceed_to_pay_button')),
        );
        await tester.pumpAndSettle();
        expect(conflictRepo.createOrderCalls, 0);

        // 7b. Race condition (belum di cache lokal, namun server mengembalikan 409 CONFLICT)
        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              authenticatedUser: testAuthenticatedCustomer,
              libraryDs: TestLibraryRemoteDataSource(customItems: const []),
              checkoutRepo: conflictRepo,
            ),
            child: const MaterialApp(
              home: CheckoutScreen(checkoutItems: <CartItem>[ownedCartItem]),
            ),
          ),
        );
        await tester.pumpAndSettle();

        await tester.tap(
          find.byKey(const Key('checkout_proceed_to_pay_button')),
        );
        await tester.pumpAndSettle();

        expect(conflictRepo.createOrderCalls, 1);
        expect(find.text('E-BOOK SUDAH DIBELI'), findsOneWidget);
        expect(
          find.byKey(const Key('checkout_error_open_library_button')),
          findsOneWidget,
        );
        expect(find.byKey(const Key('checkout_error_retry_button')), findsNothing);

        await tester.tap(
          find.byKey(const Key('checkout_error_open_library_button')),
        );
        await tester.pumpAndSettle();
        expect(find.byType(LibraryScreen), findsOneWidget);
      },
    );

    testWidgets(
      '8. Pengunjung (guest) tidak pernah melihat badge SUDAH DIBELI',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              libraryDs: TestLibraryRemoteDataSource(
                customItems: _ownedEb007Library(),
              ),
            ),
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('SUDAH DIBELI'), findsNothing);
        expect(find.byKey(const Key('featured_book_owned_badge')), findsNothing);
        expect(find.byKey(const Key('book_card_owned_eb-007')), findsNothing);
      },
    );

    test(
      '9. LibraryRemoteDataSourceImpl.getMyLibrary mengambil semua halaman pesanan PAID agar tidak ada e-book terlewat',
      () async {
        final adapter = _PaginatedOrdersAdapter();
        final dio = Dio(BaseOptions(baseUrl: 'http://localhost:3000/api/v1'));
        dio.httpClientAdapter = adapter;

        final ds = LibraryRemoteDataSourceImpl(dio: dio);
        final items = await ds.getMyLibrary();

        expect(adapter.requestedPages, <int>[1, 2]);
        expect(items.map((e) => e.ebookId).toList(), <String>[
          'eb-page-1',
          'eb-page-2',
        ]);
      },
    );
  });
}
