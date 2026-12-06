import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ebook_store/core/config/api_config.dart';
import 'package:ebook_store/features/cart/domain/entities/cart_item.dart';
import 'package:ebook_store/features/checkout/data/models/order_model.dart';
import 'package:ebook_store/features/checkout/domain/entities/order_entity.dart';
import 'package:ebook_store/features/checkout/presentation/pages/checkout_screen.dart';
import 'package:ebook_store/features/checkout/presentation/providers/checkout_provider.dart';
import 'package:ebook_store/features/home/presentation/pages/home_screen.dart';
import 'helpers/test_fakes.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Pengujian Integrasi End-to-End Backend Flow', () {
    test('1. ApiConfig mengonfigurasi baseUrl sesuai platform', () {
      expect(ApiConfig.baseUrl, isNotEmpty);
      expect(ApiConfig.baseUrl, contains('/api/v1'));
      expect(ApiConfig.defaultPort, 3000);
    });

    test(
      '2. OrderModel mengurai envelope respons pesanan backend Express secara presisi',
      () {
        final backendResponsePayload = <String, dynamic>{
          'success': true,
          'message': 'Pesanan berhasil dibuat',
          'data': {
            'order': {
              'id': '00000000-0000-4000-8000-000000000099',
              'orderNumber': 'ORD-2026-TEST-001',
              'userId': '00000000-0000-4000-8000-000000000001',
              'totalAmount': '85000.00',
              'status': 'PENDING',
              'expiresAt': '2026-11-24T12:00:00.000Z',
              'createdAt': '2026-11-23T12:00:00.000Z',
              'items': [
                {
                  'id': 'item-01',
                  'orderId': '00000000-0000-4000-8000-000000000099',
                  'ebookId': '00000000-0000-4000-8000-000000000003',
                  'unitPrice': '85000.00',
                  'ebook': {
                    'title': 'Pemrograman Cloud & Microservices Modern',
                    'coverUrl': 'https://example.com/cover3.png',
                  },
                },
              ],
            },
          },
        };

        final dataMap = backendResponsePayload['data'] as Map<String, dynamic>;
        final orderMap = dataMap['order'] as Map<String, dynamic>;
        final orderModel = OrderModel.fromJson(orderMap);

        expect(orderModel.id, '00000000-0000-4000-8000-000000000099');
        expect(orderModel.orderNumber, 'ORD-2026-TEST-001');
        expect(orderModel.totalAmount, 85000);
        expect(orderModel.status, OrderStatusEnum.pending);
        expect(orderModel.isPending, isTrue);
        expect(orderModel.isPaid, isFalse);
      },
    );

    testWidgets(
      '3. Alur E2E: Beranda Rilisan Terbaru -> Detail -> Keranjang -> Checkout Screen',
      (WidgetTester tester) async {
        await tester.binding.setSurfaceSize(const Size(390, 884));

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              authenticatedUser: testAuthenticatedCustomer,
            ),
            child: const MaterialApp(home: HomeScreen()),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Desain Sistem Modern'), findsWidgets);

        final detailBtn = find.byKey(const Key('book_card_detail_eb-007'));
        await tester.ensureVisible(detailBtn);
        await tester.tap(detailBtn);
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const Key('detail_add_to_cart_button')));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        expect(
          find.textContaining('berhasil dimasukkan ke keranjang'),
          findsOneWidget,
        );

        await tester.tap(find.byKey(const Key('detail_back_button')));
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const Key('cart_button')));
        await tester.pumpAndSettle();
        expect(find.text('KERANJANG BELANJA'), findsOneWidget);

        await tester.pump(const Duration(seconds: 3));
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const Key('cart_checkout_button')));
        await tester.pumpAndSettle();

        expect(find.byType(CheckoutScreen), findsOneWidget);
        expect(find.text('CHECKOUT & PEMBAYARAN'), findsOneWidget);
      },
    );

    testWidgets(
      '4. Alur E2E Checkout: Pembuatan Pesanan -> Menunggu -> Auto-Polling Selesai',
      (WidgetTester tester) async {
        await tester.binding.setSurfaceSize(const Size(390, 884));

        final checkoutRepo = TestCheckoutRepository();
        const testCartItem = CartItem(
          id: 'eb-007',
          title: 'Desain Sistem Modern',
          author: 'Ahmad Fauzi',
          pageCount: 380,
          category: 'Teknologi & AI',
          price: 68000,
          isSelected: true,
        );

        final container = ProviderContainer(
          overrides: buildTestProviderOverrides(checkoutRepo: checkoutRepo),
        );
        addTearDown(container.dispose);

        final checkoutNotifier = container.read(checkoutProvider.notifier);
        checkoutNotifier.initialize([testCartItem]);

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: CheckoutScreen(checkoutItems: [testCartItem]),
            ),
          ),
        );
        await tester.pumpAndSettle();

        await tester.tap(
          find.byKey(const Key('checkout_proceed_to_pay_button')),
        );
        await tester.pumpAndSettle();

        expect(
          find.byKey(const Key('payment_gateway_pending_card')),
          findsOneWidget,
        );
        expect(checkoutRepo.orders.length, 1);
        expect(checkoutRepo.orders.first.status, OrderStatusEnum.pending);

        checkoutRepo.orders[0] = checkoutRepo.orders[0].copyWith(
          status: OrderStatusEnum.paid,
        );
        checkoutNotifier.startPollingOrderStatus(
          interval: const Duration(milliseconds: 50),
        );
        await tester.pump(const Duration(milliseconds: 100));
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('checkout_success_card')), findsOneWidget);
        expect(find.text('PEMBAYARAN TERVERIFIKASI!'), findsOneWidget);
      },
    );
  });
}
