import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/dio_client.dart';
import '../../../cart/domain/entities/cart_item.dart';
import '../../data/datasources/checkout_remote_datasource.dart';
import '../../data/repositories/checkout_repository_impl.dart';
import '../../domain/entities/checkout_failure.dart';
import '../../domain/entities/order_entity.dart';
import '../../domain/repositories/checkout_repository.dart';
import 'checkout_state.dart';

final checkoutRemoteDataSourceProvider = Provider<CheckoutRemoteDataSource>((
  ref,
) {
  final dio = ref.watch(dioClientProvider);
  return CheckoutRemoteDataSourceImpl(dio: dio);
});

final checkoutRepositoryProvider = Provider<CheckoutRepository>((ref) {
  final remote = ref.watch(checkoutRemoteDataSourceProvider);
  return CheckoutRepositoryImpl(remoteDataSource: remote);
});

class CheckoutNotifier extends StateNotifier<CheckoutState> {
  final CheckoutRepository repository;
  Timer? _statusPollingTimer;

  CheckoutNotifier({required this.repository}) : super(const CheckoutState());

  @override
  void dispose() {
    _statusPollingTimer?.cancel();
    super.dispose();
  }

  /// Memulai polling berkala status pesanan (default interval 5 detik selaras pengunjung-web)
  void startPollingOrderStatus({
    Duration interval = const Duration(seconds: 5),
  }) {
    _statusPollingTimer?.cancel();
    _statusPollingTimer = Timer.periodic(interval, (_) async {
      final order = state.currentOrder;
      if (order == null ||
          order.isPaid ||
          order.status == OrderStatusEnum.failed ||
          order.status == OrderStatusEnum.cancelled ||
          order.status == OrderStatusEnum.expired) {
        stopPollingOrderStatus();
        return;
      }
      try {
        final updated = await repository.getOrderById(order.id);
        if (!mounted) return;
        if (updated.isPaid) {
          stopPollingOrderStatus();
          state = state.copyWith(
            currentOrder: updated,
            currentStep: CheckoutStep.completed,
            status: CheckoutStatus.completed,
            isSubmitting: false,
          );
        } else if (updated.status == OrderStatusEnum.failed ||
            updated.status == OrderStatusEnum.expired ||
            updated.status == OrderStatusEnum.cancelled) {
          stopPollingOrderStatus();
          state = state.copyWith(
            currentOrder: updated,
            currentStep: CheckoutStep.completed,
            status: CheckoutStatus.completed,
            isSubmitting: false,
          );
        } else {
          state = state.copyWith(currentOrder: updated);
        }
      } catch (_) {
        // Retry polling silently
      }
    });
  }

  /// Menghentikan polling status pesanan
  void stopPollingOrderStatus() {
    _statusPollingTimer?.cancel();
    _statusPollingTimer = null;
  }

  void initialize(List<CartItem> items) {
    stopPollingOrderStatus();
    state = state.copyWith(
      items: items,
      currentStep: CheckoutStep.review,
      status: CheckoutStatus.initial,
      isSubmitting: false,
      clearErrorMessage: true,
      clearCurrentOrder: true,
    );
  }

  void resumeOrder(OrderEntity order) {
    state = state.copyWith(
      items: const <CartItem>[],
      currentOrder: order,
      currentStep: order.isPending
          ? CheckoutStep.payment
          : CheckoutStep.completed,
      status: order.isPending
          ? CheckoutStatus.orderCreated
          : CheckoutStatus.completed,
      isSubmitting: false,
      clearErrorMessage: true,
    );
    if (order.isPending) {
      startPollingOrderStatus();
    }
  }

  void selectPaymentMethod(String method) {
    state = state.copyWith(selectedPaymentMethod: method);
  }

  void goToStep(CheckoutStep step) {
    if (step != CheckoutStep.payment) {
      stopPollingOrderStatus();
    }
    state = state.copyWith(currentStep: step, clearErrorMessage: true);
  }

  /// Membuat pesanan baru di backend (`POST /api/v1/orders`).
  /// Dilindungi guard `isSubmitting` agar tombol berulang tidak membuat pesanan ganda.
  Future<void> proceedToPaymentStep() async {
    if (state.isSubmitting) return;

    if (state.items.isEmpty) {
      state = state.copyWith(
        errorMessage: 'Tidak ada e-book yang dipilih untuk di-checkout.',
      );
      return;
    }

    state = state.copyWith(
      isSubmitting: true,
      status: CheckoutStatus.loading,
      clearErrorMessage: true,
    );

    try {
      final ebookIds = state.items.map((e) => e.id).toSet().toList();
      final order = await repository.createOrder(ebookIds);

      if (!mounted) return;
      final isFinal =
          order.isPaid ||
          order.status == OrderStatusEnum.failed ||
          order.status == OrderStatusEnum.expired ||
          order.status == OrderStatusEnum.cancelled;

      state = state.copyWith(
        currentOrder: order,
        currentStep: isFinal ? CheckoutStep.completed : CheckoutStep.payment,
        status: isFinal
            ? CheckoutStatus.completed
            : CheckoutStatus.orderCreated,
        isSubmitting: false,
        clearErrorMessage: true,
      );
      if (order.isPending) {
        startPollingOrderStatus();
      } else {
        stopPollingOrderStatus();
      }
    } on CheckoutFailure catch (f) {
      if (!mounted) return;
      final isConflict = f.code == 'CONFLICT' || f.statusCode == 409;
      state = state.copyWith(
        status: CheckoutStatus.error,
        errorMessage: f.message,
        isConflictError: isConflict,
        isSubmitting: false,
      );
    } catch (e) {
      if (!mounted) return;
      state = state.copyWith(
        status: CheckoutStatus.error,
        errorMessage: 'Gagal membuat pesanan: $e',
        isSubmitting: false,
      );
    }
  }

  /// Memeriksa status verifikasi pembayaran ke backend (`GET /api/v1/orders/:id`).
  /// Klien tidak pernah menentukan status lunas secara lokal.
  Future<void> confirmPayment() async {
    if (state.isSubmitting) return;

    final order = state.currentOrder;
    if (order == null) {
      state = state.copyWith(errorMessage: 'Data pesanan belum tersedia.');
      return;
    }

    state = state.copyWith(
      isSubmitting: true,
      status: CheckoutStatus.processing,
      clearErrorMessage: true,
    );

    try {
      final latestOrder = await repository.getOrderById(order.id);
      if (!mounted) return;
      if (latestOrder.isPaid ||
          latestOrder.status == OrderStatusEnum.failed ||
          latestOrder.status == OrderStatusEnum.expired ||
          latestOrder.status == OrderStatusEnum.cancelled) {
        stopPollingOrderStatus();
        state = state.copyWith(
          currentOrder: latestOrder,
          currentStep: CheckoutStep.completed,
          status: CheckoutStatus.completed,
          isSubmitting: false,
        );
      } else {
        // Tetap di langkah Bayar (Step 2) selama status masih PENDING
        // agar selaras dengan CheckoutPage di pengunjung-web.
        state = state.copyWith(
          currentOrder: latestOrder,
          currentStep: CheckoutStep.payment,
          status: CheckoutStatus.orderCreated,
          isSubmitting: false,
        );
        startPollingOrderStatus();
      }
    } on CheckoutFailure catch (f) {
      if (!mounted) return;
      state = state.copyWith(
        status: CheckoutStatus.error,
        errorMessage: f.message,
        isSubmitting: false,
      );
    } catch (e) {
      if (!mounted) return;
      state = state.copyWith(
        status: CheckoutStatus.error,
        errorMessage: 'Gagal memeriksa status pembayaran: $e',
        isSubmitting: false,
      );
    }
  }

  Future<void> refreshOrderStatus() async {
    if (state.isSubmitting) return;
    final order = state.currentOrder;
    if (order == null) return;

    state = state.copyWith(isSubmitting: true, clearErrorMessage: true);

    try {
      final updated = await repository.getOrderById(order.id);
      if (!mounted) return;
      if (updated.isPaid ||
          updated.status == OrderStatusEnum.failed ||
          updated.status == OrderStatusEnum.expired ||
          updated.status == OrderStatusEnum.cancelled) {
        stopPollingOrderStatus();
        state = state.copyWith(
          currentOrder: updated,
          currentStep: CheckoutStep.completed,
          status: CheckoutStatus.completed,
          isSubmitting: false,
        );
      } else {
        state = state.copyWith(currentOrder: updated, isSubmitting: false);
      }
    } on CheckoutFailure catch (f) {
      if (!mounted) return;
      state = state.copyWith(errorMessage: f.message, isSubmitting: false);
    } catch (e) {
      if (!mounted) return;
      state = state.copyWith(
        errorMessage: 'Gagal memeriksa status pesanan: $e',
        isSubmitting: false,
      );
    }
  }

  /// Membatalkan pesanan yang masih berstatus `PENDING` ke backend (`POST /api/v1/orders/:id/cancel`).
  Future<bool> cancelCurrentOrder() async {
    if (state.isSubmitting) return false;
    final order = state.currentOrder;
    if (order == null || !order.isPending) return false;

    state = state.copyWith(isSubmitting: true, clearErrorMessage: true);

    try {
      final cancelled = await repository.cancelOrder(order.id);
      if (!mounted) return false;
      stopPollingOrderStatus();
      state = state.copyWith(
        currentOrder: cancelled,
        currentStep: CheckoutStep.completed,
        status: CheckoutStatus.completed,
        isSubmitting: false,
        clearErrorMessage: true,
      );
      return true;
    } on CheckoutFailure catch (f) {
      if (!mounted) return false;
      state = state.copyWith(errorMessage: f.message, isSubmitting: false);
      return false;
    } catch (e) {
      if (!mounted) return false;
      state = state.copyWith(
        errorMessage: 'Gagal membatalkan pesanan: $e',
        isSubmitting: false,
      );
      return false;
    }
  }
}

final checkoutProvider = StateNotifierProvider<CheckoutNotifier, CheckoutState>(
  (ref) {
    final repository = ref.watch(checkoutRepositoryProvider);
    return CheckoutNotifier(repository: repository);
  },
);
