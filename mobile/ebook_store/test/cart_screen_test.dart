import 'package:ebook_store/core/constants/app_assets.dart';
import 'package:ebook_store/features/cart/data/models/cart_item_model.dart';
import 'package:ebook_store/features/cart/domain/entities/cart_item.dart';
import 'package:ebook_store/features/cart/presentation/pages/cart_screen.dart';
import 'package:ebook_store/features/catalog/presentation/pages/ebook_detail_screen.dart';
import 'package:ebook_store/features/checkout/presentation/pages/checkout_screen.dart';
import 'package:ebook_store/features/home/presentation/pages/home_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

Future<void> _pumpCartScreen(
  WidgetTester tester, {
  Size size = const Size(390, 884),
  double textScale = 1.0,
  List<CartItem>? initialItems,
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1.0;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
  });

  await tester.pumpWidget(
    ProviderScope(
      overrides: buildTestProviderOverrides(
        authenticatedUser: testAuthenticatedCustomer,
        cartLocalDs: TestCartLocalDataSource(
          initialItems: initialItems ?? testCartItems,
        ),
      ),
      child: MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(
            size: size,
            textScaler: TextScaler.linear(textScale),
          ),
          child: const CartScreen(),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Keranjang Belanja Mobile (Zona C) Tests', () {
    testWidgets(
      '1. Merender komponen Keranjang Belanja tanpa promo/fee fiktif dan tanpa badge DATA SIMULASI',
      (WidgetTester tester) async {
        await _pumpCartScreen(tester);

        expect(find.text('KERANJANG BELANJA'), findsOneWidget);
        expect(find.byKey(const Key('cart_back_button')), findsOneWidget);
        expect(find.byKey(const Key('cart_clear_all_button')), findsOneWidget);
        expect(find.byKey(const Key('cart_state_menu_button')), findsNothing);

        expect(find.byKey(const Key('cart_digital_notice')), findsOneWidget);
        expect(find.text('INFORMASI PRODUK DIGITAL'), findsOneWidget);
        expect(find.text('DATA SIMULASI'), findsNothing);

        expect(find.text('PILIH SEMUA (2 E-BOOK)'), findsOneWidget);
        expect(find.byKey(const Key('cart_item_card_eb-001')), findsOneWidget);
        expect(find.byKey(const Key('cart_item_card_eb-007')), findsOneWidget);

        await tester.drag(
          find.byKey(const Key('cart_scroll_view')),
          const Offset(0, -350),
        );
        await tester.pumpAndSettle();

        expect(find.text('RINGKASAN TRANSAKSI'), findsOneWidget);
        expect(find.text('Total Harga (2 E-book)'), findsOneWidget);
        expect(find.text('Rp 133.000'), findsNWidgets(3));
        expect(find.text('KUPON & KODE PROMO'), findsNothing);
        expect(find.text('Biaya Sinkronisasi Cloud'), findsNothing);
        expect(find.text('CHECKOUT'), findsOneWidget);
      },
    );

    testWidgets('2. Responsif tanpa overflow pada ukuran layar mobile', (
      WidgetTester tester,
    ) async {
      final viewports = <Size>[
        const Size(320, 640),
        const Size(360, 800),
        const Size(390, 884),
        const Size(412, 915),
        const Size(430, 932),
      ];

      for (final size in viewports) {
        await _pumpCartScreen(tester, size: size);
        expect(find.byType(CartScreen), findsOneWidget);
        expect(tester.takeException(), isNull);
      }
    });

    testWidgets(
      '3. Checkbox Pilih Semua & per-item memperbarui kalkulasi subtotal secara dinamis',
      (WidgetTester tester) async {
        await _pumpCartScreen(tester);

        await tester.tap(find.byKey(const Key('cart_item_checkbox_eb-001')));
        await tester.pumpAndSettle();

        expect(find.text('Total Harga (1 E-book)'), findsOneWidget);
        expect(find.text('Rp 68.000'), findsWidgets);

        await tester.tap(find.byKey(const Key('cart_item_checkbox_eb-007')));
        await tester.pumpAndSettle();
        expect(find.text('Total Harga (0 E-book)'), findsOneWidget);

        await tester.tap(find.byKey(const Key('cart_select_all_checkbox')));
        await tester.pumpAndSettle();
        expect(find.text('Total Harga (2 E-book)'), findsOneWidget);
        expect(find.text('Rp 133.000'), findsWidgets);
      },
    );

    testWidgets(
      '4. Hapus item individual, konfirmasi hapus semua, dan empty state',
      (WidgetTester tester) async {
        await _pumpCartScreen(tester);

        await tester.tap(find.byKey(const Key('cart_item_delete_eb-001')));
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('cart_item_card_eb-001')), findsNothing);

        await tester.tap(find.byKey(const Key('cart_clear_all_button')));
        await tester.pumpAndSettle();
        expect(
          find.byKey(const Key('cart_clear_confirm_dialog')),
          findsOneWidget,
        );

        await tester.tap(find.byKey(const Key('cart_clear_confirm_button')));
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('cart_empty_state')), findsOneWidget);
        expect(find.text('KERANJANG ANDA MASIH KOSONG'), findsOneWidget);
      },
    );

    testWidgets(
      '5. Tombol Checkout langsung menavigasi ke CheckoutScreen tanpa modal simulasi',
      (WidgetTester tester) async {
        await _pumpCartScreen(tester);

        await tester.tap(find.byKey(const Key('cart_checkout_button')));
        await tester.pumpAndSettle();

        expect(find.byType(CheckoutScreen), findsOneWidget);
        expect(find.text('CHECKOUT & PEMBAYARAN'), findsOneWidget);
      },
    );

    testWidgets(
      '6. Navigasi dari HomeScreen ke CartScreen dan menuju EbookDetailScreen',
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
            ),
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const Key('cart_button')));
        await tester.pumpAndSettle();
        expect(find.byType(CartScreen), findsOneWidget);

        await tester.tap(find.byKey(const Key('cart_item_title_eb-001')));
        await tester.pumpAndSettle();
        expect(find.byType(EbookDetailScreen), findsOneWidget);
      },
    );

    test(
      '7. Unit test CartItemModel serialization & validasi byte cover AppAssets',
      () {
        const model = CartItemModel(
          id: 'eb-001',
          title: 'Arsitektur Cloud & DevOps',
          author: 'Hendra Wijaya',
          pageCount: 450,
          category: 'Teknologi',
          price: 65000,
        );

        final parsed = CartItemModel.fromJson(model.toJson());
        expect(parsed.id, 'eb-001');
        expect(parsed.title, 'Arsitektur Cloud & DevOps');
        expect(parsed.price, 65000);
        expect(parsed.formattedPrice, 'Rp 65.000');

        for (final assetPath in <String>[
          AppAssets.coverDesainSistemModern,
          AppAssets.coverAlgoritmaStrukturData,
          AppAssets.coverPsikologiProdukDigital,
          AppAssets.coverArsitekturCloudDevops,
        ]) {
          final bytes = AppAssets.getEmbeddedBytes(assetPath);
          expect(bytes, isNotNull);
          expect(bytes!.length, greaterThan(100));
        }
      },
    );
  });
}
