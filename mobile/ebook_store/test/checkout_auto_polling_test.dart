import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ebook_store/features/checkout/domain/entities/order_entity.dart';
import 'package:ebook_store/features/checkout/domain/repositories/checkout_repository.dart';
import 'package:ebook_store/features/checkout/presentation/providers/checkout_provider.dart';
import 'package:ebook_store/features/checkout/presentation/providers/checkout_state.dart';
import 'package:ebook_store/features/checkout/presentation/widgets/payment_gateway_pending_card.dart';

class FakeCheckoutRepositoryForPolling implements CheckoutRepository {
  OrderEntity currentOrder;

  FakeCheckoutRepositoryForPolling(this.currentOrder);

  @override
  Future<OrderEntity> createOrder(List<String> ebookIds) async => currentOrder;

  @override
  Future<OrderEntity> getOrderById(String orderId) async => currentOrder;

  @override
  Future<List<OrderEntity>> getMyOrders({int page = 1, int limit = 10}) async =>
      [currentOrder];

  @override
  Future<OrderEntity> cancelOrder(String orderId) async {
    currentOrder = currentOrder.copyWith(status: OrderStatusEnum.cancelled);
    return currentOrder;
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  final initialPendingOrder = OrderEntity(
    id: 'ord-test-poll-001',
    orderNumber: 'ORD-POLL-2026-001',
    userId: 'user-001',
    totalAmount: 120000,
    status: OrderStatusEnum.pending,
    expiresAt: DateTime.now().add(const Duration(hours: 24)),
    createdAt: DateTime.now(),
    items: const [],
  );

  group('Auto-Polling Status Pesanan (PENDING -> PAID)', () {
    test(
      'CheckoutNotifier secara otomatis polling dan bertransisi ke completed saat order lunas',
      () async {
        final fakeRepo = FakeCheckoutRepositoryForPolling(initialPendingOrder);
        final notifier = CheckoutNotifier(repository: fakeRepo);

        notifier.resumeOrder(initialPendingOrder);
        expect(notifier.state.currentStep, CheckoutStep.payment);
        expect(notifier.state.currentOrder?.status, OrderStatusEnum.pending);

        fakeRepo.currentOrder = initialPendingOrder.copyWith(
          status: OrderStatusEnum.paid,
        );

        notifier.startPollingOrderStatus(
          interval: const Duration(milliseconds: 50),
        );

        await Future<void>.delayed(const Duration(milliseconds: 120));

        expect(notifier.state.currentStep, CheckoutStep.completed);
        expect(notifier.state.status, CheckoutStatus.completed);
        expect(notifier.state.currentOrder?.status, OrderStatusEnum.paid);

        notifier.dispose();
      },
    );

    testWidgets(
      'PaymentGatewayPendingCard menampilkan badge auto-polling aktif tanpa tombol simulasi bayar',
      (WidgetTester tester) async {
        await tester.binding.setSurfaceSize(const Size(390, 884));

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: SingleChildScrollView(
                child: PaymentGatewayPendingCard(
                  order: initialPendingOrder,
                  isCheckingStatus: false,
                  onCheckStatus: () {},
                ),
              ),
            ),
          ),
        );

        await tester.pumpAndSettle();

        expect(
          find.text(
            'Pemeriksaan status otomatis berjalan setiap 5 detik selama halaman ini terbuka.',
          ),
          findsOneWidget,
        );
        expect(find.text('Menunggu Verifikasi Pembayaran'), findsOneWidget);
        expect(
          find.byKey(const Key('check_payment_status_button')),
          findsOneWidget,
        );
        expect(find.byKey(const Key('open_demo_qris_button')), findsNothing);
        expect(find.text('DATA SIMULASI'), findsNothing);
      },
    );
  });
}
