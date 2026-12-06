import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/utils/date_formatter.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../domain/entities/order_entity.dart';
import 'nb_checkout_button.dart';
import 'order_status_badge.dart';
import 'qris_qr_code_widget.dart';

/// Kartu pembayaran QRIS Dinamis menunggu verifikasi webhook payment gateway,
/// selaras 1:1 dengan `PaymentStatus.tsx` pada `pengunjung-web`.
class PaymentGatewayPendingCard extends StatefulWidget {
  final OrderEntity order;
  final bool isCheckingStatus;
  final VoidCallback onCheckStatus;
  final VoidCallback? onCancelOrder;
  final bool showDemoQrisButton;
  final VoidCallback? onOpenDemoQris;

  const PaymentGatewayPendingCard({
    super.key,
    required this.order,
    required this.isCheckingStatus,
    required this.onCheckStatus,
    this.onCancelOrder,
    this.showDemoQrisButton = false,
    this.onOpenDemoQris,
  });

  @override
  State<PaymentGatewayPendingCard> createState() =>
      _PaymentGatewayPendingCardState();
}

class _PaymentGatewayPendingCardState extends State<PaymentGatewayPendingCard> {
  Timer? _countdownTimer;
  DateTime _now = DateTime.now();
  bool _copied = false;

  @override
  void initState() {
    super.initState();
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) {
        setState(() => _now = DateTime.now());
      }
    });
  }

  @override
  void dispose() {
    _countdownTimer?.cancel();
    super.dispose();
  }

  String _formatRemainingTime(DateTime expiresAt) {
    final diffSec = expiresAt.difference(_now).inSeconds;
    if (diffSec <= 0) return 'Batas waktu habis';
    final hours = diffSec ~/ 3600;
    final minutes = (diffSec % 3600) ~/ 60;
    final seconds = diffSec % 60;
    final h = hours.toString().padLeft(2, '0');
    final m = minutes.toString().padLeft(2, '0');
    final s = seconds.toString().padLeft(2, '0');
    return '${h}j ${m}m ${s}d';
  }

  Future<void> _copyQrString(String qrString) async {
    await Clipboard.setData(ClipboardData(text: qrString));
    if (!mounted) return;
    setState(() => _copied = true);
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        content: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: AppTheme.brutalBox(
            color: AppColors.nbYellow,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: 3,
          ),
          child: Row(
            children: <Widget>[
              const Icon(Icons.check, size: 18, color: AppColors.nbBlack),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Kode QRIS berhasil disalin!',
                  style: AppTheme.labelSm(AppColors.nbBlack),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    Future<void>.delayed(const Duration(seconds: 2), () {
      if (mounted) setState(() => _copied = false);
    });
  }

  @override
  Widget build(BuildContext context) {
    final order = widget.order;
    final payment = order.latestPayment;
    final qrString = payment?.qrString?.trim() ?? '';
    final hasQrisString = qrString.isNotEmpty;
    final providerLabel = (payment?.provider ?? 'XENDIT').toUpperCase();
    final methodLabel = (payment?.isQris ?? true)
        ? 'QRIS'
        : (payment?.paymentMethod ?? 'QRIS').toUpperCase();
    final externalRef = payment?.externalRef ?? order.orderNumber;
    final effectiveExpiresAt = payment?.expiresAt ?? order.expiresAt;
    final remainingText = _formatRemainingTime(effectiveExpiresAt);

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
          // Header strip provider & status
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: const BoxDecoration(
              color: AppColors.nbYellow,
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
                Flexible(
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.nbWhite,
                      border: Border.all(color: AppColors.nbBlack, width: 1.5),
                    ),
                    child: Text(
                      '$providerLabel \u2022 $methodLabel',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 10.5),
                    ),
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
                // Banner Status Utama (selaras PaymentStatus.tsx)
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.nbYellow,
                    border: Border.all(
                      color: AppColors.nbBlack,
                      width: AppTheme.borderDefault,
                    ),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      const Padding(
                        padding: EdgeInsets.only(top: 2),
                        child: Icon(
                          Icons.qr_code_2,
                          size: 22,
                          color: AppColors.nbBlack,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(
                              hasQrisString
                                  ? 'Scan Kode QRIS untuk Membayar'
                                  : 'Menunggu Verifikasi Pembayaran',
                              style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              'Menunggu Verifikasi: Hak akses e-book masih terkunci hingga pembayaran terkonfirmasi.',
                              style: AppTheme.bodySm(
                                AppColors.nbBlack,
                                fontSize: 12,
                              ).copyWith(fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),

                // Panel QRIS Dinamis (Total Tagihan + Sisa Waktu + QR Lokal)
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
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: <Widget>[
                      // Bar Total Tagihan + Countdown Sisa Waktu
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: AppColors.nbWhite,
                          border: Border.all(
                            color: AppColors.nbBlack,
                            width: 1.5,
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: <Widget>[
                                  Text(
                                    'TOTAL TAGIHAN QRIS',
                                    style: AppTheme.dataMono(
                                      AppColors.nbTextMuted,
                                      fontSize: 9.5,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    order.formattedTotalAmount,
                                    key: const Key('pending_total_amount_text'),
                                    style: AppTheme.dataMono(
                                      AppColors.nbBlack,
                                      fontSize: 17,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 8),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: <Widget>[
                                Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: <Widget>[
                                    const Icon(
                                      Icons.schedule,
                                      size: 12,
                                      color: AppColors.nbTextMuted,
                                    ),
                                    const SizedBox(width: 3),
                                    Text(
                                      'SISA WAKTU',
                                      style: AppTheme.dataMono(
                                        AppColors.nbTextMuted,
                                        fontSize: 9.5,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  remainingText,
                                  key: const Key('qris_countdown_text'),
                                  style: AppTheme.dataMono(
                                    AppColors.nbBlack,
                                    fontSize: 12.5,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),

                      // Header QRIS + ID QR
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: <Widget>[
                          Flexible(
                            child: Text(
                              'QRIS Dinamis ($providerLabel)',
                              style: AppTheme.labelSm(
                                AppColors.nbBlack,
                                fontSize: 12,
                              ),
                            ),
                          ),
                          if (payment?.qrId != null &&
                              payment!.qrId!.isNotEmpty)
                            Text(
                              'ID: ${payment.qrId!.length > 14 ? payment.qrId!.substring(0, 14) : payment.qrId!}',
                              style: AppTheme.dataMono(
                                AppColors.nbTextMuted,
                                fontSize: 9.5,
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 12),

                      // Render QR Code Lokal (Zero Network Dependency)
                      if (hasQrisString) ...<Widget>[
                        QrisQrCodeWidget(
                          key: const Key('pending_qris_image_box'),
                          value: qrString,
                          size: 204,
                          semanticLabel: 'Kode QRIS Pembayaran $providerLabel',
                        ),
                        const SizedBox(height: 10),
                      ],

                      Text(
                        'Berlaku hingga ${formatDateTimeId(effectiveExpiresAt)}',
                        textAlign: TextAlign.center,
                        style: AppTheme.dataMono(
                          AppColors.nbTextMuted,
                          fontSize: 10.5,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Ref: $externalRef',
                        textAlign: TextAlign.center,
                        style: AppTheme.dataMono(
                          AppColors.nbTextMuted,
                          fontSize: 10.5,
                        ),
                      ),

                      if (hasQrisString) ...<Widget>[
                        const SizedBox(height: 10),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: AppColors.nbWhite,
                            border: Border.all(
                              color: AppColors.nbBlack,
                              width: 1.2,
                            ),
                          ),
                          child: SelectableText(
                            qrString,
                            key: const Key('pending_va_number_text'),
                            maxLines: 2,
                            style: AppTheme.dataMono(
                              AppColors.nbTextMuted,
                              fontSize: 9.5,
                            ),
                          ),
                        ),
                      ],

                      const SizedBox(height: 14),

                      // 3 Langkah Cepat Membayar dengan QRIS (selaras PaymentStatus.tsx)
                      _buildQrisStepItem(
                        1,
                        'Buka aplikasi e-wallet (GoPay, OVO, DANA, ShopeePay) atau mobile banking berlogo QRIS.',
                      ),
                      const SizedBox(height: 6),
                      _buildQrisStepItem(
                        2,
                        'Pindai kode QRIS di atas. Nominal tagihan akan terisi otomatis.',
                      ),
                      const SizedBox(height: 6),
                      _buildQrisStepItem(
                        3,
                        'Setelah bayar, tekan Periksa Status Pembayaran atau tunggu verifikasi otomatis server.',
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),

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
                          'Pemeriksaan status otomatis berjalan setiap 5 detik selama halaman ini terbuka.',
                          style: AppTheme.dataMono(
                            AppColors.nbBlack,
                            fontSize: 10.5,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),

                // Tombol 1: Periksa Status Pembayaran
                NbCheckoutButton(
                  key: const Key('check_payment_status_button'),
                  color: AppColors.nbYellow,
                  height: 50,
                  shadowOffset: 4,
                  semanticLabel: 'Periksa status pembayaran ke server',
                  onPressed: widget.isCheckingStatus
                      ? null
                      : widget.onCheckStatus,
                  child: widget.isCheckingStatus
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
                                'MEMERIKSA STATUS...',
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
                                'PERIKSA STATUS PEMBAYARAN',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: AppTheme.labelMd(AppColors.nbBlack),
                              ),
                            ),
                          ],
                        ),
                ),

                // Tombol 2: Salin Kode QRIS
                if (hasQrisString) ...<Widget>[
                  const SizedBox(height: 10),
                  NbCheckoutButton(
                    key: const Key('copy_va_number_button'),
                    color: AppColors.nbWhite,
                    height: 46,
                    shadowOffset: 3,
                    semanticLabel: 'Salin kode QRIS',
                    onPressed: () => _copyQrString(qrString),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        Icon(
                          _copied ? Icons.check : Icons.copy,
                          size: 16,
                          color: AppColors.nbBlack,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          _copied ? 'KODE QRIS TERSALIN' : 'SALIN KODE QRIS',
                          style: AppTheme.labelSm(
                            AppColors.nbBlack,
                            fontSize: 12.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                // Tombol 3: Bayar QRIS Demo (Xendit Test Mode) — hanya aktif jika backend di Test Mode
                if (widget.showDemoQrisButton &&
                    widget.onOpenDemoQris != null) ...<Widget>[
                  const SizedBox(height: 10),
                  NbCheckoutButton(
                    key: const Key('open_demo_qris_button'),
                    color: AppColors.nbBlue,
                    height: 48,
                    shadowOffset: 3,
                    semanticLabel:
                        'Bayar QRIS Demo menggunakan Xendit Test Mode',
                    onPressed: widget.isCheckingStatus
                        ? null
                        : widget.onOpenDemoQris,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        const Icon(
                          Icons.smartphone,
                          size: 17,
                          color: AppColors.nbBlack,
                        ),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            'BAYAR QRIS DEMO (XENDIT TEST MODE)',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppTheme.labelSm(
                              AppColors.nbBlack,
                              fontSize: 11.5,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                // Tombol 4: Batalkan Pesanan
                if (widget.onCancelOrder != null) ...<Widget>[
                  const SizedBox(height: 10),
                  NbCheckoutButton(
                    key: const Key('cancel_pending_order_button'),
                    color: AppColors.nbPink,
                    height: 46,
                    shadowOffset: 3,
                    semanticLabel: 'Batalkan pesanan yang menunggu pembayaran',
                    onPressed: widget.isCheckingStatus
                        ? null
                        : widget.onCancelOrder,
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

  Widget _buildQrisStepItem(int number, String text) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Container(
          width: 20,
          height: 20,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.nbYellow,
            border: Border.all(color: AppColors.nbBlack, width: 1.5),
          ),
          child: Text(
            '$number',
            style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 10),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 11.5),
          ),
        ),
      ],
    );
  }
}
