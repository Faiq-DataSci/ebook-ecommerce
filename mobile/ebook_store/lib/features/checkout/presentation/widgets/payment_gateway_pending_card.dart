import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../domain/entities/order_entity.dart';
import 'nb_checkout_button.dart';
import 'order_status_badge.dart';

/// Kartu status menunggu verifikasi webhook payment gateway (Zona C)
/// sesuai `design.md` §5.9 & §8.7.
class PaymentGatewayPendingCard extends StatelessWidget {
  final OrderEntity order;
  final bool isCheckingStatus;
  final VoidCallback onCheckStatus;
  final VoidCallback? onCancelOrder;

  const PaymentGatewayPendingCard({
    super.key,
    required this.order,
    required this.isCheckingStatus,
    required this.onCheckStatus,
    this.onCancelOrder,
  });

  @override
  Widget build(BuildContext context) {
    final payment = order.latestPayment;
    final hasQrisString =
        payment?.qrString != null && payment!.qrString!.trim().isNotEmpty;
    final providerLabel = (payment?.provider ?? 'xendit').toUpperCase();
    final paymentMethod = (payment?.isQris ?? false)
        ? 'QRIS Dinamis ($providerLabel)'
        : (payment?.paymentMethod ?? 'Payment Gateway ($providerLabel)');
    final externalRef = payment?.externalRef ?? order.orderNumber;
    final qrImageUrl = hasQrisString
        ? 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${Uri.encodeComponent(payment.qrString!)}'
        : null;

    return Container(
      key: const Key('payment_gateway_pending_card'),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          // Header strip status tertunda (`nb-orange`)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: const BoxDecoration(
              color: AppColors.nbOrange,
              border: Border(
                bottom: BorderSide(
                  color: AppColors.nbBlack,
                  width: AppTheme.borderDefault,
                ),
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                Expanded(
                  child: Text(
                    order.orderNumber,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 13),
                  ),
                ),
                const SizedBox(width: 8),
                const OrderStatusBadge(orderStatus: OrderStatusEnum.pending),
              ],
            ),
          ),

          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'Menunggu Verifikasi Pembayaran',
                  style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                ),
                const SizedBox(height: 6),
                Text(
                  'Selesaikan pembayaran sebelum batas waktu berakhir. Sistem backend akan memverifikasi otomatis melalui webhook payment gateway.',
                  style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 13),
                ),
                const SizedBox(height: 16),

                // Box Informasi Pembayaran dari Backend
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.nbPaper,
                    border: Border.all(
                      color: AppColors.nbBlack,
                      width: AppTheme.borderDefault,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        'KANAL: $paymentMethod',
                        style: AppTheme.dataMono(
                          AppColors.nbTextMuted,
                          fontSize: 11.5,
                        ),
                      ),
                      if (qrImageUrl != null) ...[
                        const SizedBox(height: 14),
                        Center(
                          child: Container(
                            key: const Key('pending_qris_image_box'),
                            padding: const EdgeInsets.all(10),
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbWhite,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderDefault,
                              shadowOffset: 3,
                            ),
                            child: Image.network(
                              qrImageUrl,
                              width: 190,
                              height: 190,
                              fit: BoxFit.contain,
                              errorBuilder: (_, _, _) => SizedBox(
                                width: 190,
                                height: 190,
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: <Widget>[
                                    const Icon(
                                      Icons.qr_code_2,
                                      size: 64,
                                      color: AppColors.nbBlack,
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      'QRIS AKTIF',
                                      style: AppTheme.dataMono(
                                        AppColors.nbBlack,
                                        fontSize: 11,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 14),
                      ],
                      if (hasQrisString) ...[
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.center,
                          children: <Widget>[
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: <Widget>[
                                  Text(
                                    'STRING QRIS DINAMIS',
                                    style: AppTheme.labelSm(
                                      AppColors.nbTextMuted,
                                      fontSize: 10,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  SelectableText(
                                    payment.qrString!,
                                    key: const Key('pending_va_number_text'),
                                    maxLines: 2,
                                    style: AppTheme.dataMono(
                                      AppColors.nbBlack,
                                      fontSize: 11,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 10),
                            NbCheckoutButton(
                              key: const Key('copy_va_number_button'),
                              color: AppColors.nbWhite,
                              height: 40,
                              shadowOffset: 2,
                              semanticLabel: 'Salin string QRIS',
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                              ),
                              onPressed: () {
                                Clipboard.setData(
                                  ClipboardData(text: payment.qrString!),
                                );
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    backgroundColor: Colors.transparent,
                                    elevation: 0,
                                    content: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 12,
                                        vertical: 10,
                                      ),
                                      decoration: AppTheme.brutalBox(
                                        color: AppColors.nbYellow,
                                        borderColor: AppColors.nbBlack,
                                        borderWidth: AppTheme.borderDefault,
                                        shadowOffset: 3,
                                      ),
                                      child: Row(
                                        children: <Widget>[
                                          const Icon(
                                            Icons.check,
                                            size: 18,
                                            color: AppColors.nbBlack,
                                          ),
                                          const SizedBox(width: 8),
                                          Expanded(
                                            child: Text(
                                              'String QRIS berhasil disalin!',
                                              style: AppTheme.labelSm(
                                                AppColors.nbBlack,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                );
                              },
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: <Widget>[
                                  const Icon(
                                    Icons.copy,
                                    size: 14,
                                    color: AppColors.nbBlack,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    'SALIN',
                                    style: AppTheme.dataMono(
                                      AppColors.nbBlack,
                                      fontSize: 11,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ],
                      const SizedBox(height: 12),
                      Container(height: 2, color: AppColors.nbBlack),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: <Widget>[
                          Text(
                            'TOTAL TAGIHAN',
                            style: AppTheme.labelSm(
                              AppColors.nbBlack,
                              fontSize: 12,
                            ),
                          ),
                          Text(
                            order.formattedTotalAmount,
                            key: const Key('pending_total_amount_text'),
                            style: AppTheme.dataMono(
                              AppColors.nbBlack,
                              fontSize: 16,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: <Widget>[
                          Text(
                            'REF PEMBAYARAN',
                            style: AppTheme.bodySm(
                              AppColors.nbTextMuted,
                              fontSize: 11,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Flexible(
                            child: Text(
                              externalRef,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: AppTheme.dataMono(
                                AppColors.nbTextMuted,
                                fontSize: 11,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),

                // Indikator Auto-Polling Status Pembayaran
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.nbPaper,
                    border: Border.all(
                      color: AppColors.nbBlack,
                      width: AppTheme.borderDefault,
                    ),
                  ),
                  child: Row(
                    children: <Widget>[
                      Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(
                          color: AppColors.nbGreen,
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: AppColors.nbBlack,
                            width: 1.5,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'Auto-polling aktif: memantau konfirmasi pelunasan...',
                          style: AppTheme.dataMono(
                            AppColors.nbBlack,
                            fontSize: 11,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),

                // Tombol Cek Status Pembayaran (Manual Refresh)
                NbCheckoutButton(
                  key: const Key('check_payment_status_button'),
                  color: AppColors.nbYellow,
                  height: 50,
                  shadowOffset: 4,
                  semanticLabel: 'Cek status pembayaran ke server',
                  onPressed: isCheckingStatus ? null : onCheckStatus,
                  child: isCheckingStatus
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
                            Flexible(
                              child: Text(
                                'MEMERIKSA STATUS KE SERVER...',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: AppTheme.labelSm(AppColors.nbBlack),
                              ),
                            ),
                          ],
                        )
                      : Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: <Widget>[
                            const Icon(
                              Icons.refresh,
                              size: 18,
                              color: AppColors.nbBlack,
                            ),
                            const SizedBox(width: 8),
                            Flexible(
                              child: Text(
                                'CEK STATUS PEMBAYARAN',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: AppTheme.labelMd(AppColors.nbBlack),
                              ),
                            ),
                          ],
                        ),
                ),
                if (onCancelOrder != null) ...[
                  const SizedBox(height: 10),
                  NbCheckoutButton(
                    key: const Key('cancel_pending_order_button'),
                    color: AppColors.nbPink,
                    height: 48,
                    shadowOffset: 3,
                    semanticLabel: 'Batalkan pesanan yang menunggu pembayaran',
                    onPressed: isCheckingStatus ? null : onCancelOrder,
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
            ),
          ),
        ],
      ),
    );
  }
}
