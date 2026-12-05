import 'package:ebook_store/features/catalog/presentation/pages/ebook_detail_screen.dart';
import 'package:ebook_store/features/home/presentation/pages/home_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Detail Buku pada Beranda (Integrasi EbookDetailScreen)', () {
    testWidgets(
      '1. Menekan kartu buku pertama pada Rilisan Terbaru membuka EbookDetailScreen',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(),
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        final detailBtn = find.byKey(const Key('book_card_detail_eb-007'));
        expect(detailBtn, findsOneWidget);

        await tester.ensureVisible(detailBtn);
        await tester.pumpAndSettle();
        await tester.tap(detailBtn);
        await tester.pumpAndSettle();

        expect(find.byType(EbookDetailScreen), findsOneWidget);
        expect(find.text('Detail E-Book'), findsOneWidget);
        expect(find.text('Penulis: Ahmad Fauzi'), findsOneWidget);
        expect(find.text('Sinopsis E-Book'), findsOneWidget);
        expect(
          find.byKey(const Key('detail_add_to_cart_button')),
          findsOneWidget,
        );

        await tester.tap(find.byKey(const Key('detail_back_button')));
        await tester.pumpAndSettle();
        expect(find.byType(HomeScreen), findsOneWidget);
      },
    );

    testWidgets(
      '2. Menekan kartu buku pada Rilisan Terbaru membuka EbookDetailScreen',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(390, 884);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(),
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        final bookCard = find.byKey(const Key('book_card_detail_eb-008'));
        await tester.ensureVisible(bookCard);
        await tester.pumpAndSettle();
        await tester.tap(bookCard);
        await tester.pumpAndSettle();

        expect(find.byType(EbookDetailScreen), findsOneWidget);
        expect(find.text('Psikologi Produk Digital'), findsWidgets);
        expect(find.text('Penulis: Sarah Utami'), findsOneWidget);
      },
    );

    testWidgets(
      '3. Menambah buku ke keranjang dari EbookDetailScreen memperbarui badge keranjang di Beranda',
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
              cartLocalDs: TestCartLocalDataSource(initialItems: const []),
            ),
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        final detailBtn = find.byKey(const Key('book_card_detail_eb-007'));
        await tester.ensureVisible(detailBtn);
        await tester.tap(detailBtn);
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const Key('detail_add_to_cart_button')));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        expect(find.textContaining('dimasukkan ke keranjang'), findsOneWidget);

        await tester.tap(find.byKey(const Key('detail_back_button')));
        await tester.pumpAndSettle();
        expect(find.text('1'), findsOneWidget);
      },
    );
  });
}
