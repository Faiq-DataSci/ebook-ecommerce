import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/rupiah_formatter.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../cart/domain/entities/cart_item.dart';
import '../../../cart/presentation/providers/cart_provider.dart';
import '../../../library/presentation/pages/library_screen.dart';
import '../../../library/presentation/providers/library_provider.dart';
import '../../../profile_transactions/presentation/providers/profile_transactions_providers.dart';
import '../../data/datasources/demo_qris_remote_datasource.dart';
import '../../domain/entities/order_entity.dart';
import '../providers/checkout_provider.dart';
import '../providers/checkout_state.dart';
import '../widgets/cancel_order_confirm_dialog.dart';
import '../widgets/checkout_error_state.dart';
import '../widgets/checkout_loading_state.dart';
import '../widgets/checkout_stepper.dart';
import '../widgets/demo_qris_pay_sheet.dart';
import '../widgets/nb_checkout_button.dart';
import '../widgets/order_summary_card.dart';
import '../widgets/payment_gateway_card.dart';
import '../widgets/payment_gateway_pending_card.dart';
import 'order_history_screen.dart';

class CheckoutScreen extends ConsumerStatefulWidget {
  final List<CartItem> checkoutItems;

  /// Bila diisi, layar melanjutkan pembayaran pesanan `PENDING` yang sudah ada
  /// (langkah Bayar) dan tidak membuat pesanan baru dari keranjang.
  final OrderEntity? resumeOrder;

  const CheckoutScreen({
    super.key,
    required this.checkoutItems,
    this.resumeOrder,
  });

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final notifier = ref.read(checkoutProvider.notifier);
      final resume = widget.resumeOrder;
      if (resume != null) {
        notifier.resumeOrder(resume);
      } else {
        notifier.initialize(widget.checkoutItems);
      }
    });
  }

  void _showFeedbackSnackBar(
    String message, {
    Color color = AppColors.nbYellow,
    IconData icon = Icons.info_outline,
  }) {
    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      SnackBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        content: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: AppTheme.brutalBox(
            color: color,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: 3,
          ),
          child: Row(
            children: <Widget>[
              Icon(icon, size: 18, color: AppColors.nbBlack),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  message,
                  style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _handleCreateOrder(CheckoutNotifier notifier) async {
    final orderedIds = ref
        .read(checkoutProvider)
        .items
        .map((item) => item.id)
        .toList();
    await notifier.proceedToPaymentStep();
    if (!mounted) return;
    final createdOrder = ref.read(checkoutProvider).currentOrder;
    if (createdOrder != null) {
      ref.read(cartProvider.notifier).removeItemsByIds(orderedIds);
      _showFeedbackSnackBar(
        'Pesanan ${createdOrder.orderNumber} berhasil dibuat.',
        color: AppColors.nbGreen,
        icon: Icons.check_circle_outline,
      );
    }
  }

  Future<void> _handleManualRefreshStatus(CheckoutNotifier notifier) async {
    await notifier.refreshOrderStatus();
    if (!mounted) return;
    final latest = ref.read(checkoutProvider);
    if (latest.errorMessage != null) {
      _showFeedbackSnackBar(
        latest.errorMessage!,
        color: AppColors.nbPink,
        icon: Icons.error_outline,
      );
      return;
    }
    if (latest.currentOrder != null && latest.currentOrder!.isPending) {
      _showFeedbackSnackBar(
        'Status masih menunggu pembayaran. Selesaikan pembayaran QRIS lalu cek ulang.',
        color: AppColors.nbYellow,
        icon: Icons.schedule,
      );
    }
  }

  Future<void> _handleDemoQrisPayment(
    CheckoutNotifier notifier,
    OrderEntity order,
  ) async {
    final result = await showDemoQrisPaySheet(context: context, order: order);
    if (!mounted || result == null) return;
    await notifier.refreshOrderStatus();
    if (!mounted) return;
    _showFeedbackSnackBar(
      result.message,
      color: AppColors.nbGreen,
      icon: Icons.check_circle_outline,
    );
  }

  void _syncAfterOrderPaid(OrderEntity paidOrder) {
    final authState = ref.read(authNotifierProvider);
    if (authState.isAuthenticated && authState.user != null) {
      ref.read(libraryProvider.notifier).refresh();
      ref.read(ordersProvider.notifier).load();
    }
    ref
        .read(cartProvider.notifier)
        .removeItemsByIds(paidOrder.items.map((item) => item.ebookId));
    for (final item in paidOrder.items) {
      ref.invalidate(userOwnershipProvider(item.ebookId));
    }
  }

  void _syncAfterOwnershipConflict(List<CartItem> conflictedItems) {
    final authState = ref.read(authNotifierProvider);
    if (authState.isAuthenticated && authState.user != null) {
      ref.read(libraryProvider.notifier).refresh();
    }
    for (final item in conflictedItems) {
      ref.invalidate(userOwnershipProvider(item.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.listen<CheckoutState>(checkoutProvider, (prev, next) {
      final wasPaid = prev?.currentOrder?.isPaid ?? false;
      final isNowPaid = next.currentOrder?.isPaid ?? false;
      if (!wasPaid && isNowPaid && next.currentOrder != null) {
        _syncAfterOrderPaid(next.currentOrder!);
      }
      final wasConflict = prev?.isConflictError ?? false;
      if (!wasConflict && next.isConflictError) {
        _syncAfterOwnershipConflict(next.items);
      }
    });

    final state = ref.watch(checkoutProvider);
    final notifier = ref.read(checkoutProvider.notifier);
    final ownedBookIds = ref.watch(ownedEbookIdsProvider);
    final ownedReviewItems = state.items
        .where((item) => ownedBookIds.contains(item.id))
        .toList();

    return Scaffold(
      backgroundColor: AppColors.nbPaper,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(64),
        child: Container(
          decoration: const BoxDecoration(
            color: AppColors.nbPaper,
            border: Border(
              bottom: BorderSide(
                color: AppColors.nbBlack,
                width: AppTheme.borderDefault,
              ),
            ),
          ),
          child: SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(
                children: <Widget>[
                  Semantics(
                    button: true,
                    label: 'Kembali',
                    child: InkWell(
                      key: const Key('checkout_back_button'),
                      onTap: () => Navigator.of(context).pop(),
                      child: SizedBox(
                        width: 48,
                        height: 48,
                        child: Center(
                          child: Container(
                            width: 40,
                            height: 40,
                            alignment: Alignment.center,
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbWhite,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderDefault,
                              shadowOffset: 2,
                            ),
                            child: const Icon(
                              Icons.arrow_back,
                              size: 20,
                              color: AppColors.nbBlack,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          'CHECKOUT & PEMBAYARAN',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTheme.labelMd(AppColors.nbBlack),
                        ),
                        const SizedBox(height: 1),
                        Text(
                          'TRANSAKSI DIGITAL',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTheme.dataMono(
                            AppColors.nbTextMuted,
                            fontSize: 10,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
      body: Column(
        children: <Widget>[
          // Stepper: Tinjau -> Bayar -> Selesai
          CheckoutStepper(currentStep: state.currentStep),

          // Konten Utama
          Expanded(
            child: SingleChildScrollView(
              key: const Key('checkout_scroll_view'),
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
              child: _buildStepContent(
                state,
                notifier,
                ownedReviewItems: ownedReviewItems,
              ),
            ),
          ),

          // Bottom Bar Aksi hanya pada Step 1 (Tinjau) — selaras pengunjung-web
          if (state.currentStep == CheckoutStep.review)
            _buildBottomActionBar(
              state,
              notifier,
              hasOwnedReviewItems: ownedReviewItems.isNotEmpty,
            ),
        ],
      ),
    );
  }

  Widget _buildStepContent(
    CheckoutState state,
    CheckoutNotifier notifier, {
    required List<CartItem> ownedReviewItems,
  }) {
    if (state.status == CheckoutStatus.loading && state.items.isEmpty) {
      return const CheckoutLoadingState(
        message: 'Menyiapkan transaksi pesanan Anda...',
      );
    }

    if (state.errorMessage != null && state.status == CheckoutStatus.error) {
      return CheckoutErrorState(
        errorMessage: state.errorMessage!,
        isConflictError: state.isConflictError,
        onRetry: () {
          if (state.currentStep == CheckoutStep.review) {
            _handleCreateOrder(notifier);
          } else {
            _handleManualRefreshStatus(notifier);
          }
        },
        onBackToCart: () => Navigator.of(context).pop(),
        onOpenLibrary: () {
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const LibraryScreen()),
          );
        },
      );
    }

    switch (state.currentStep) {
      case CheckoutStep.review:
        return _buildReviewStep(
          state,
          notifier,
          ownedReviewItems: ownedReviewItems,
        );
      case CheckoutStep.payment:
        return _buildPaymentStep(state, notifier);
      case CheckoutStep.completed:
        return _buildCompletedStep(state, notifier);
    }
  }

  Widget _buildReviewStep(
    CheckoutState state,
    CheckoutNotifier notifier, {
    required List<CartItem> ownedReviewItems,
  }) {
    final user = ref.watch(authNotifierProvider).user;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (ownedReviewItems.isNotEmpty) ...<Widget>[
          Container(
            key: const Key('checkout_owned_conflict_banner'),
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbGreen,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderDefault,
              shadowOffset: 3,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    const Icon(
                      Icons.verified_outlined,
                      size: 20,
                      color: AppColors.nbBlack,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'E-BOOK SUDAH DIBELI',
                        style: AppTheme.labelMd(AppColors.nbBlack),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  'Anda sudah memiliki e-book: ${ownedReviewItems.map((e) => e.title).join(', ')}. Tidak perlu melakukan pembelian ulang.',
                  style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 12.5),
                ),
                const SizedBox(height: 12),
                NbCheckoutButton(
                  key: const Key('checkout_review_open_library_button'),
                  color: AppColors.nbWhite,
                  height: 44,
                  shadowOffset: 2,
                  semanticLabel: 'Buka perpustakaan digital',
                  onPressed: () {
                    ref
                        .read(cartProvider.notifier)
                        .removeItemsByIds(
                          ownedReviewItems.map((item) => item.id),
                        );
                    Navigator.of(context).pushReplacement(
                      MaterialPageRoute(builder: (_) => const LibraryScreen()),
                    );
                  },
                  child: Text(
                    'BUKA PERPUSTAKAAN DIGITAL',
                    style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
        ],

        // 1. Identitas Pemesan (selaras CheckoutReviewStep.tsx pada pengunjung-web)
        if (user != null) ...<Widget>[
          Container(
            key: const Key('checkout_customer_identity_card'),
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbWhite,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderDefault,
              shadowOffset: 3,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    const Icon(
                      Icons.person_outline,
                      size: 18,
                      color: AppColors.nbBlack,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'IDENTITAS PEMESAN',
                      style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12.5),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.nbPaper,
                    border: Border.all(color: AppColors.nbBlack, width: 1.5),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        'Nama Pelanggan',
                        style: AppTheme.labelSm(
                          AppColors.nbTextMuted,
                          fontSize: 10.5,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        user.fullName,
                        style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 13),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Email Penerima Akses Pustaka',
                        style: AppTheme.labelSm(
                          AppColors.nbTextMuted,
                          fontSize: 10.5,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        user.email,
                        style: AppTheme.dataMono(
                          AppColors.nbBlack,
                          fontSize: 11.5,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
        ],

        // 2. Ringkasan Pesanan Utama
        OrderSummaryCard(cartItems: state.items),
        const SizedBox(height: 16),

        // 3. Metode Pembayaran (QRIS Dinamis Xendit — selaras pengunjung-web)
        PaymentGatewayCard(
          selectedMethod: state.selectedPaymentMethod,
          onSelectMethod: notifier.selectPaymentMethod,
        ),
        const SizedBox(height: 16),

        // 4. Banner Produk Digital
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: AppTheme.brutalBox(
            color: AppColors.nbBlue,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: 3,
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              const Padding(
                padding: EdgeInsets.only(top: 1),
                child: Icon(
                  Icons.info_outline,
                  size: 20,
                  color: AppColors.nbBlack,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'Informasi Produk Digital',
                      style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 13),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      'Seluruh e-book merupakan lisensi digital 1 pengguna. Akses file PDF aman melalui signed URL dan dapat langsung dibaca di dalam aplikasi.',
                      style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 12.5),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // 5. Ketentuan Transaksi
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppColors.nbWhite,
            border: Border.all(
              color: AppColors.nbBlack,
              width: AppTheme.borderDefault,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Text(
                'Ketentuan Transaksi',
                style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 13),
              ),
              const SizedBox(height: 6),
              Text(
                '\u2022 Harga dan total tagihan dikonfirmasi langsung oleh server backend.\n'
                '\u2022 Pembelian e-book yang sudah Anda miliki otomatis dicegah oleh server.\n'
                '\u2022 Batas waktu penyelesaian pembayaran QRIS adalah 24 jam setelah pesanan dibuat.',
                style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 12.5),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Future<void> _handleCancelOrder(
    CheckoutNotifier notifier,
    OrderEntity order,
  ) async {
    final confirmed = await showCancelOrderConfirmDialog(
      context,
      orderNumber: order.orderNumber,
    );
    if (!confirmed || !mounted) return;

    final success = await notifier.cancelCurrentOrder();
    if (!mounted) return;
    if (success) {
      _showFeedbackSnackBar(
        'Pesanan ${order.orderNumber} berhasil dibatalkan.',
        color: AppColors.nbOrange,
        icon: Icons.cancel_outlined,
      );
    } else {
      final err =
          ref.read(checkoutProvider).errorMessage ??
          'Gagal membatalkan pesanan.';
      _showFeedbackSnackBar(
        err,
        color: AppColors.nbPink,
        icon: Icons.error_outline,
      );
    }
  }

  Widget _buildPaymentStep(CheckoutState state, CheckoutNotifier notifier) {
    final order = state.currentOrder;
    if (order == null) {
      return const CheckoutLoadingState(
        message: 'Menyiapkan kode pembayaran QRIS Dinamis...',
      );
    }

    final demoQrisStatusAsync = ref.watch(demoQrisStatusProvider);
    final demoEnabled = demoQrisStatusAsync.valueOrNull?.demoEnabled ?? false;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        // Panel QRIS Dinamis & Verifikasi (selaras CheckoutPaymentStep + PaymentStatus di pengunjung-web)
        PaymentGatewayPendingCard(
          order: order,
          isCheckingStatus: state.isSubmitting,
          onCheckStatus: () => _handleManualRefreshStatus(notifier),
          onCancelOrder: order.isPending
              ? () => _handleCancelOrder(notifier, order)
              : null,
          showDemoQrisButton: demoEnabled && order.isPending,
          onOpenDemoQris: demoEnabled && order.isPending
              ? () => _handleDemoQrisPayment(notifier, order)
              : null,
        ),
        const SizedBox(height: 16),

        // Rincian Pesanan & Daftar E-Book
        OrderSummaryCard(order: order, cartItems: state.items),
      ],
    );
  }

  Widget _buildCompletedStep(CheckoutState state, CheckoutNotifier notifier) {
    final order = state.currentOrder;
    if (order == null) {
      return const Center(child: Text('Data pesanan tidak ditemukan.'));
    }

    if (order.isPaid) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          // Sukses Lunas Banner (`nb-green`)
          Container(
            key: const Key('checkout_success_card'),
            width: double.infinity,
            padding: const EdgeInsets.all(18),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbGreen,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderDefault,
              shadowOffset: 4,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    Container(
                      width: 36,
                      height: 36,
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbWhite,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 2,
                      ),
                      child: const Icon(
                        Icons.check,
                        size: 22,
                        color: AppColors.nbBlack,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'PEMBAYARAN TERVERIFIKASI!',
                        style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  'Pesanan #${order.orderNumber} telah lunas. Hak akses e-book Anda sudah aktif di perpustakaan digital.',
                  style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 13),
                ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.nbWhite,
                    border: Border.all(
                      color: AppColors.nbBlack,
                      width: AppTheme.borderDefault,
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: <Widget>[
                      Expanded(
                        child: Text(
                          'TOTAL DIBAYAR',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTheme.labelSm(
                            AppColors.nbBlack,
                            fontSize: 12,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        order.formattedTotalAmount,
                        style: AppTheme.dataMono(
                          AppColors.nbBlack,
                          fontSize: 16,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Detail E-book yang Diperoleh
          OrderSummaryCard(order: order),
          const SizedBox(height: 20),

          // Tombol Buka Pustaka (Primer)
          NbCheckoutButton(
            key: const Key('checkout_goto_library_button'),
            color: AppColors.nbYellow,
            height: 52,
            shadowOffset: 4,
            semanticLabel: 'Buka perpustakaan digital',
            onPressed: () {
              _showFeedbackSnackBar(
                'E-Book siap dibaca di Pustaka Digital Anda!',
                color: AppColors.nbGreen,
                icon: Icons.auto_stories,
              );
              Navigator.of(context).pushReplacement(
                MaterialPageRoute(builder: (_) => const LibraryScreen()),
              );
            },
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: <Widget>[
                const Icon(
                  Icons.auto_stories_outlined,
                  size: 18,
                  color: AppColors.nbBlack,
                ),
                const SizedBox(width: 8),
                Flexible(
                  child: Text(
                    'BUKA PERPUSTAKAAN DIGITAL',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTheme.labelMd(AppColors.nbBlack),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Tombol Lihat Riwayat Pesanan (Sekunder)
          NbCheckoutButton(
            key: const Key('checkout_goto_orders_button'),
            color: AppColors.nbWhite,
            height: 48,
            shadowOffset: 3,
            semanticLabel: 'Lihat riwayat pesanan',
            onPressed: () {
              Navigator.of(context).pushReplacement(
                MaterialPageRoute(builder: (_) => const OrderHistoryScreen()),
              );
            },
            child: Text(
              'LIHAT RIWAYAT PESANAN',
              style: AppTheme.labelMd(AppColors.nbBlack),
            ),
          ),
        ],
      );
    }

    final isCancelled = order.status == OrderStatusEnum.cancelled;
    final isExpired = order.status == OrderStatusEnum.expired;

    // Status Cancelled / Failed / Expired
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Container(
          key: const Key('checkout_terminated_card'),
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: AppTheme.brutalBox(
            color: isCancelled ? AppColors.nbMuted : AppColors.nbPink,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: 4,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                children: <Widget>[
                  const Icon(
                    Icons.cancel_outlined,
                    size: 24,
                    color: AppColors.nbBlack,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      isCancelled
                          ? 'PESANAN DIBATALKAN'
                          : isExpired
                          ? 'BATAS WAKTU PEMBAYARAN BERAKHIR'
                          : 'PESANAN TIDAK DAPAT DIPROSES',
                      style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                isCancelled
                    ? 'Pesanan #${order.orderNumber} telah dibatalkan. Anda dapat kembali ke keranjang atau katalog kapan saja.'
                    : 'Status pesanan saat ini adalah ${order.status.label}. Transaksi tidak dapat diselesaikan atau batas waktu telah berakhir.',
                style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 13),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        OrderSummaryCard(order: order),
        const SizedBox(height: 16),
        NbCheckoutButton(
          key: const Key('checkout_failed_back_button'),
          color: AppColors.nbYellow,
          height: 50,
          shadowOffset: 4,
          semanticLabel: 'Kembali ke keranjang',
          onPressed: () => Navigator.of(context).pop(),
          child: Text(
            'KEMBALI KE KERANJANG',
            style: AppTheme.labelMd(AppColors.nbBlack),
          ),
        ),
      ],
    );
  }

  Widget _buildBottomActionBar(
    CheckoutState state,
    CheckoutNotifier notifier, {
    required bool hasOwnedReviewItems,
  }) {
    final isSubmitting = state.isSubmitting;
    final canProceed = state.canProceedToPay && !hasOwnedReviewItems;
    final formattedTotal = formatRupiah(state.calculatedSubtotal);

    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      decoration: const BoxDecoration(
        color: AppColors.nbPaper,
        border: Border(
          top: BorderSide(
            color: AppColors.nbBlack,
            width: AppTheme.borderMedium,
          ),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                Text(
                  'TOTAL TAGIHAN',
                  style: AppTheme.labelSm(AppColors.nbTextMuted, fontSize: 11),
                ),
                Text(
                  formattedTotal,
                  key: const Key('checkout_bottom_total_text'),
                  style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 16),
                ),
              ],
            ),
            const SizedBox(height: 10),
            NbCheckoutButton(
              key: const Key('checkout_proceed_to_pay_button'),
              color: hasOwnedReviewItems ? AppColors.nbMuted : AppColors.nbYellow,
              height: 52,
              shadowOffset: hasOwnedReviewItems ? 0 : 4,
              semanticLabel: hasOwnedReviewItems
                  ? 'E-book sudah dibeli'
                  : 'Buat pesanan dan lanjut bayar',
              onPressed: canProceed ? () => _handleCreateOrder(notifier) : null,
              child: isSubmitting
                  ? Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: AppColors.nbBlack,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'MEMBUAT PESANAN...',
                          style: AppTheme.labelMd(AppColors.nbBlack),
                        ),
                      ],
                    )
                  : Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        Flexible(
                          child: Text(
                            hasOwnedReviewItems
                                ? 'E-BOOK SUDAH DIBELI'
                                : 'BUAT PESANAN & LANJUT BAYAR',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppTheme.labelMd(
                              canProceed
                                  ? AppColors.nbBlack
                                  : AppColors.nbDisabledText,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Icon(
                          hasOwnedReviewItems
                              ? Icons.check_circle_outline
                              : Icons.arrow_forward,
                          size: 18,
                          color: canProceed
                              ? AppColors.nbBlack
                              : AppColors.nbDisabledText,
                        ),
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
