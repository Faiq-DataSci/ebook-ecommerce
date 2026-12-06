import 'package:ebook_store/features/cart/presentation/pages/cart_screen.dart';
import 'package:ebook_store/features/checkout/data/models/order_model.dart';
import 'package:ebook_store/features/checkout/domain/entities/order_entity.dart';
import 'package:ebook_store/features/checkout/domain/entities/payment_entity.dart';
import 'package:ebook_store/features/checkout/domain/utils/qr_matrix_encoder.dart';
import 'package:ebook_store/features/checkout/presentation/pages/checkout_screen.dart';
import 'package:ebook_store/features/checkout/presentation/providers/checkout_state.dart';
import 'package:ebook_store/features/checkout/presentation/widgets/checkout_stepper.dart';
import 'package:ebook_store/features/checkout/presentation/widgets/order_status_badge.dart';
import 'package:ebook_store/features/checkout/presentation/widgets/order_summary_card.dart';
import 'package:ebook_store/features/checkout/presentation/widgets/payment_gateway_card.dart';
import 'package:ebook_store/features/checkout/presentation/widgets/payment_gateway_pending_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

Future<void> _pumpCheckoutWidget(
  WidgetTester tester, {
  required Widget child,
  List<Override>? overrides,
  Size size = const Size(390, 884),
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1.0;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
  });

  await tester.pumpWidget(
    ProviderScope(
      overrides: overrides ?? buildTestProviderOverrides(),
      child: MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: size),
          child: child,
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Checkout & Payment (Zona C) - Unit Tests', () {
    test(
      '1. Model OrderModel & PaymentModel serialization/deserialization',
      () {
        final json = <String, dynamic>{
          'id': 'ord-test-01',
          'userId': 'usr-01',
          'orderNumber': 'ORD-TEST-001',
          'totalAmount': '133000.00',
          'status': 'PENDING',
          'expiresAt': '2026-11-23T12:00:00.000Z',
          'createdAt': '2026-11-22T12:00:00.000Z',
          'items': <Map<String, dynamic>>[
            {
              'id': 'item-01',
              'ebookId': 'eb-001',
              'unitPrice': '65000.00',
              'title': 'Arsitektur Cloud',
              'author': 'Hendra',
              'categoryName': 'Teknologi',
            },
          ],
          'payments': <Map<String, dynamic>>[
            {
              'id': 'pay-01',
              'orderId': 'ord-test-01',
              'provider': 'xendit',
              'paymentMethod': 'QRIS',
              'amount': '133000.00',
              'status': 'PENDING',
              'externalRef': 'PAY-ORD-TEST-001',
            },
          ],
        };

        final order = OrderModel.fromJson(json);
        expect(order.id, 'ord-test-01');
        expect(order.orderNumber, 'ORD-TEST-001');
        expect(order.totalAmount, 133000);
        expect(order.status, OrderStatusEnum.pending);
        expect(order.items.length, 1);
        expect(order.payments.first.provider, 'xendit');
      },
    );

    test('2. CheckoutState computed getters and copyWith', () {
      const state = CheckoutState(items: testCartItems);
      expect(state.totalItemsCount, 2);
      expect(state.calculatedSubtotal, 133000);
      expect(state.canProceedToPay, isTrue);

      final updated = state.copyWith(
        currentStep: CheckoutStep.payment,
        isSubmitting: true,
      );
      expect(updated.currentStep, CheckoutStep.payment);
      expect(updated.canProceedToPay, isFalse);
    });
    test('2b. QrMatrixEncoder menghasilkan matriks QRIS valid untuk payload EMVCo', () {
      const sampleQris =
          '00020101021226580016ID.CO.XENDIT.WWW01189360050300000898240214000000000000010303UMI51440014ID.CO.QRIS.WWW0215ID10200211817450303UMI5204581253033605405650005802ID5917BUKUKITA DIGITAL6013JAKARTA PUSAT61051011062070703A016304ABCD';
      final matrix = QrMatrixEncoder.encode(sampleQris);
      expect(matrix, isNotNull);
      expect(matrix!.size, greaterThanOrEqualTo(57));
      // Verifikasi 3 finder patterns sudut kiri-atas, kanan-atas, kiri-bawah
      expect(matrix.isDark(0, 0), isTrue);
      expect(matrix.isDark(3, 3), isTrue);
      expect(matrix.isDark(0, matrix.size - 1), isTrue);
      expect(matrix.isDark(matrix.size - 1, 0), isTrue);
      expect(QrMatrixEncoder.encode('   '), isNull);
    });
  });

  group('Checkout & Payment - Component & Flow Widget Tests', () {
    testWidgets('3. CheckoutStepper merender 3 tahapan', (tester) async {
      await _pumpCheckoutWidget(
        tester,
        child: const Scaffold(
          body: CheckoutStepper(currentStep: CheckoutStep.review),
        ),
      );

      expect(find.byKey(const Key('checkout_stepper')), findsOneWidget);
      expect(find.text('Tinjau'), findsOneWidget);
      expect(find.text('Bayar'), findsOneWidget);
      expect(find.text('Selesai'), findsOneWidget);
    });

    testWidgets('4. OrderSummaryCard menampilkan rincian buku dan total', (
      tester,
    ) async {
      await _pumpCheckoutWidget(
        tester,
        child: const Scaffold(body: OrderSummaryCard(cartItems: testCartItems)),
      );

      expect(find.byKey(const Key('order_summary_card')), findsOneWidget);
      expect(find.text('2 E-BOOK'), findsOneWidget);
      expect(find.text('Rp 133.000'), findsNWidgets(2));
    });

    testWidgets('5. PaymentGatewayCard menampilkan metode QRIS Dinamis Xendit selaras web', (tester) async {
      String selected = '';
      await _pumpCheckoutWidget(
        tester,
        child: StatefulBuilder(
          builder: (context, setState) {
            return Scaffold(
              body: PaymentGatewayCard(
                selectedMethod: selected,
                onSelectMethod: (val) => setState(() => selected = val),
              ),
            );
          },
        ),
      );

      expect(find.byKey(const Key('payment_gateway_card')), findsOneWidget);
      expect(
        find.text('QRIS Dinamis (Xendit Payment Gateway)'),
        findsOneWidget,
      );
      expect(find.text('DIPILIH'), findsOneWidget);
      await tester.tap(find.byKey(const Key('payment_method_qris_xendit')));
      await tester.pumpAndSettle();
      expect(selected, PaymentGatewayCard.qrisMethodName);
    });

    testWidgets('6. OrderStatusBadge merender 4 status', (tester) async {
      await _pumpCheckoutWidget(
        tester,
        child: const Scaffold(
          body: Column(
            children: <Widget>[
              OrderStatusBadge(orderStatus: OrderStatusEnum.paid),
              OrderStatusBadge(orderStatus: OrderStatusEnum.pending),
              OrderStatusBadge(orderStatus: OrderStatusEnum.failed),
              OrderStatusBadge(orderStatus: OrderStatusEnum.expired),
            ],
          ),
        ),
      );

      expect(find.text('LUNAS'), findsOneWidget);
      expect(find.text('MENUNGGU PEMBAYARAN'), findsOneWidget);
      expect(find.text('PESANAN GAGAL'), findsOneWidget);
      expect(find.text('KEDALUWARSA'), findsOneWidget);
    });

    testWidgets(
      '7. PaymentGatewayPendingCard menampilkan QRIS dan tombol Cek Status',
      (tester) async {
        final now = DateTime.now();
        final pendingOrder = OrderEntity(
          id: 'ord-01',
          userId: 'usr-01',
          orderNumber: 'ORD-1234',
          totalAmount: 133000,
          status: OrderStatusEnum.pending,
          expiresAt: now.add(const Duration(hours: 24)),
          createdAt: now,
          items: const <OrderItemEntity>[],
          payments: const <PaymentEntity>[
            PaymentEntity(
              id: 'pay-01',
              orderId: 'ord-01',
              provider: 'xendit',
              paymentMethod: 'QRIS',
              amount: 133000,
              status: PaymentStatusEnum.pending,
              externalRef: 'PAY-ORD-1234',
              qrString: '00020101021226580016ID.CO.XENDIT.WWW',
            ),
          ],
        );

        bool checked = false;
        await _pumpCheckoutWidget(
          tester,
          child: Scaffold(
            body: SingleChildScrollView(
              child: PaymentGatewayPendingCard(
                order: pendingOrder,
                isCheckingStatus: false,
                onCheckStatus: () => checked = true,
              ),
            ),
          ),
        );

        expect(find.byKey(const Key('pending_qris_image_box')), findsOneWidget);
        expect(find.byKey(const Key('pending_va_number_text')), findsOneWidget);
        expect(find.byKey(const Key('qris_countdown_text')), findsOneWidget);
        expect(find.text('Rp 133.000'), findsOneWidget);
        final checkBtn = find.byKey(const Key('check_payment_status_button'));
        await tester.ensureVisible(checkBtn);
        await tester.tap(checkBtn);
        expect(checked, isTrue);
      },
    );

    testWidgets(
      '8. CheckoutScreen Alur Lengkap selaras pengunjung-web (Tinjau -> Bayar QRIS -> Selesai PAID)',
      (tester) async {
        final checkoutRepo = TestCheckoutRepository(
          nextOrderStatus: OrderStatusEnum.pending,
        );

        await _pumpCheckoutWidget(
          tester,
          overrides: buildTestProviderOverrides(
            checkoutRepo: checkoutRepo,
            authenticatedUser: testAuthenticatedCustomer,
          ),
          child: const CheckoutScreen(checkoutItems: testCartItems),
        );

        expect(find.text('CHECKOUT & PEMBAYARAN'), findsOneWidget);
        expect(find.text('TRANSAKSI DIGITAL'), findsOneWidget);
        expect(find.textContaining('ZONA'), findsNothing);
        expect(
          find.byKey(const Key('checkout_customer_identity_card')),
          findsOneWidget,
        );
        expect(find.byKey(const Key('payment_gateway_card')), findsOneWidget);
        expect(find.text('DATA SIMULASI'), findsNothing);

        await tester.tap(
          find.byKey(const Key('checkout_proceed_to_pay_button')),
        );
        await tester.pumpAndSettle();

        // Step 2 langsung menampilkan panel QRIS Dinamis + rincian pesanan
        expect(
          find.byKey(const Key('payment_gateway_pending_card')),
          findsOneWidget,
        );
        expect(find.byKey(const Key('pending_qris_image_box')), findsOneWidget);

        // Backend webhook mengubah status menjadi PAID
        checkoutRepo.orders[0] = checkoutRepo.orders[0].copyWith(
          status: OrderStatusEnum.paid,
        );

        final checkBtn = find.byKey(const Key('check_payment_status_button'));
        await tester.ensureVisible(checkBtn);
        await tester.tap(checkBtn);
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('checkout_success_card')), findsOneWidget);
        expect(find.text('PEMBAYARAN TERVERIFIKASI!'), findsOneWidget);
      },
    );

    testWidgets(
      '8b. CheckoutScreen mendukung Bayar QRIS Demo saat Xendit Test Mode aktif',
      (tester) async {
        final checkoutRepo = TestCheckoutRepository(
          nextOrderStatus: OrderStatusEnum.pending,
        );
        final demoDs = TestDemoQrisRemoteDataSource(
          demoEnabled: true,
          checkoutRepo: checkoutRepo,
        );

        await _pumpCheckoutWidget(
          tester,
          overrides: buildTestProviderOverrides(
            checkoutRepo: checkoutRepo,
            demoQrisDs: demoDs,
            authenticatedUser: testAuthenticatedCustomer,
          ),
          child: const CheckoutScreen(checkoutItems: testCartItems),
        );

        await tester.tap(
          find.byKey(const Key('checkout_proceed_to_pay_button')),
        );
        await tester.pumpAndSettle();

        final demoBtn = find.byKey(const Key('open_demo_qris_button'));
        expect(demoBtn, findsOneWidget);
        await tester.ensureVisible(demoBtn);
        await tester.tap(demoBtn);
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('demo_qris_pay_sheet')), findsOneWidget);
        await tester.tap(find.byKey(const Key('demo_wallet_DANA_DEMO')));
        await tester.pumpAndSettle();

        await tester.tap(
          find.byKey(const Key('demo_qris_confirm_pay_button')),
        );
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('checkout_success_card')), findsOneWidget);
        expect(find.text('PEMBAYARAN TERVERIFIKASI!'), findsOneWidget);
      },
    );

    testWidgets('9. Navigasi langsung dari CartScreen menuju CheckoutScreen', (
      tester,
    ) async {
      await _pumpCheckoutWidget(
        tester,
        overrides: buildTestProviderOverrides(
          authenticatedUser: testAuthenticatedCustomer,
        ),
        child: const CartScreen(),
      );

      await tester.tap(find.byKey(const Key('cart_checkout_button')));
      await tester.pumpAndSettle();

      expect(find.byType(CheckoutScreen), findsOneWidget);
      expect(find.text('CHECKOUT & PEMBAYARAN'), findsOneWidget);
    });

    testWidgets(
      '10. Pesanan PENDING dapat dibatalkan dengan konfirmasi di CheckoutScreen',
      (tester) async {
        final checkoutRepo = TestCheckoutRepository(
          nextOrderStatus: OrderStatusEnum.pending,
        );

        await _pumpCheckoutWidget(
          tester,
          overrides: buildTestProviderOverrides(checkoutRepo: checkoutRepo),
          child: const CheckoutScreen(checkoutItems: testCartItems),
        );

        await tester.tap(
          find.byKey(const Key('checkout_proceed_to_pay_button')),
        );
        await tester.pumpAndSettle();

        final cancelBtn = find.byKey(const Key('cancel_pending_order_button'));
        await tester.ensureVisible(cancelBtn);
        await tester.tap(cancelBtn);
        await tester.pumpAndSettle();

        expect(
          find.byKey(const Key('cancel_order_confirm_dialog')),
          findsOneWidget,
        );

        await tester.tap(find.byKey(const Key('confirm_cancel_order_button')));
        await tester.pumpAndSettle();

        expect(find.text('PESANAN DIBATALKAN'), findsOneWidget);
        expect(checkoutRepo.orders.first.status, OrderStatusEnum.cancelled);
      },
    );
  });
}
