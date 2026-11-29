import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/rupiah_formatter.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../cart/domain/entities/cart_item.dart';
import '../../../cart/presentation/providers/cart_provider.dart';
import '../../../library/presentation/pages/library_screen.dart';
import '../../domain/entities/order_entity.dart';
import '../providers/checkout_provider.dart';
import '../providers/checkout_state.dart';
import '../widgets/cancel_order_confirm_dialog.dart';
import '../widgets/checkout_error_state.dart';
import '../widgets/checkout_loading_state.dart';
import '../widgets/checkout_stepper.dart';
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
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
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

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(checkoutProvider);
    final notifier = ref.read(checkoutProvider.notifier);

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
                  // Target sentuh 48×48dp (design.md §2.3 & §12)
                  Semantics(
                    button: true,
                    label: 'Kembali',
                    child: InkWell(
                      key: const Key('checkout_back_button'),
                      onTap: () {
                        if (state.currentStep == CheckoutStep.payment) {
                          notifier.goToStep(CheckoutStep.review);
                        } else {
                          Navigator.of(context).pop();
                        }
                      },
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
                          'ZONA C \u2022 TRANSAKSI DIGITAL',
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
          // Stepper: Tinjau -> Bayar -> Selesai (kartu putih Zona C)
          CheckoutStepper(currentStep: state.currentStep),

          // Konten Utama
          Expanded(
            child: SingleChildScrollView(
              key: const Key('checkout_scroll_view'),
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
              child: _buildStepContent(state, notifier),
            ),
          ),

          // Bottom Bar Aksi
          if (state.currentStep != CheckoutStep.completed)
            _buildBottomActionBar(state, notifier),
        ],
      ),
    );
  }

  Widget _buildStepContent(CheckoutState state, CheckoutNotifier notifier) {
    if (state.status == CheckoutStatus.loading && state.items.isEmpty) {
      return const CheckoutLoadingState(
        message: 'Menyiapkan transaksi pesanan Anda...',
      );
    }

    if (state.errorMessage != null && state.status == CheckoutStatus.error) {
      return CheckoutErrorState(
        errorMessage: state.errorMessage!,
        onRetry: () {
          if (state.currentStep == CheckoutStep.review) {
            notifier.proceedToPaymentStep();
          } else {
            notifier.confirmPayment();
          }
        },
        onBackToCart: () => Navigator.of(context).pop(),
      );
    }

    switch (state.currentStep) {
      case CheckoutStep.review:
        return _buildReviewStep(state);
      case CheckoutStep.payment:
        return _buildPaymentStep(state, notifier);
      case CheckoutStep.completed:
        return _buildCompletedStep(state, notifier);
    }
  }

  Widget _buildReviewStep(CheckoutState state) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        // Ringkasan Pesanan Utama
        OrderSummaryCard(cartItems: state.items),
        const SizedBox(height: 16),

        // Banner Produk Digital (Zona C: info status dengan ikon + teks)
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

        // Ketentuan Transaksi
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
                '\u2022 Batas waktu penyelesaian pembayaran adalah 24 jam setelah pesanan dibuat.',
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

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        // Kartu Ringkasan Tagihan + Nomor Pesanan + Badge Status (sesuai 10-checkout-screen.png)
        OrderSummaryCard(order: order, cartItems: state.items),
        const SizedBox(height: 16),

        // Pemilih Metode Pembayaran (header kuning + opsi kotak centang kiri + catatan server-side)
        PaymentGatewayCard(
          selectedMethod: state.selectedPaymentMethod,
          onSelectMethod: notifier.selectPaymentMethod,
        ),

        if (order != null && order.isPending) ...[
          const SizedBox(height: 16),
          NbCheckoutButton(
            key: const Key('checkout_cancel_order_button'),
            color: AppColors.nbPink,
            height: 48,
            shadowOffset: 3,
            semanticLabel: 'Batalkan pesanan ini',
            onPressed: state.isSubmitting
                ? null
                : () => _handleCancelOrder(notifier, order),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: <Widget>[
                const Icon(
                  Icons.cancel_outlined,
                  size: 18,
                  color: AppColors.nbBlack,
                ),
                const SizedBox(width: 8),
                Flexible(
                  child: Text(
                    'BATALKAN PESANAN',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTheme.labelMd(AppColors.nbBlack),
                  ),
                ),
              ],
            ),
          ),
        ],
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
              ref.read(cartProvider.notifier).clearCart();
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
              ref.read(cartProvider.notifier).clearCart();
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

    if (order.isPending) {
      return PaymentGatewayPendingCard(
        order: order,
        isCheckingStatus: state.isSubmitting,
        onCheckStatus: () => notifier.refreshOrderStatus(),
        onCancelOrder: () => _handleCancelOrder(notifier, order),
      );
    }

    final isCancelled = order.status == OrderStatusEnum.cancelled;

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

  Widget _buildBottomActionBar(CheckoutState state, CheckoutNotifier notifier) {
    final isReview = state.currentStep == CheckoutStep.review;
    final isSubmitting = state.isSubmitting;
    final canProceed = isReview ? state.canProceedToPay : (!isSubmitting);
    final formattedTotal =
        state.currentOrder?.formattedTotalAmount ??
        formatRupiah(state.calculatedSubtotal);

    final String buttonText = isReview
        ? 'LANJUT KE PEMBAYARAN'
        : 'BAYAR SEKARANG — $formattedTotal';

    final VoidCallback? onTapAction = isSubmitting
        ? null
        : (isReview
              ? () => notifier.proceedToPaymentStep()
              : () => notifier.confirmPayment());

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
              key: isReview
                  ? const Key('checkout_proceed_to_pay_button')
                  : const Key('checkout_pay_button'),
              color: AppColors.nbYellow,
              height: 52,
              shadowOffset: 4,
              semanticLabel: buttonText,
              onPressed: canProceed ? onTapAction : null,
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
                          'MEMPROSES...',
                          style: AppTheme.labelMd(AppColors.nbBlack),
                        ),
                      ],
                    )
                  : Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        Flexible(
                          child: Text(
                            buttonText,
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
                          Icons.arrow_forward,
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
