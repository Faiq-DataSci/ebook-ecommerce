import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/date_formatter.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../data/datasources/demo_qris_remote_datasource.dart';
import '../../domain/entities/order_entity.dart';
import 'nb_checkout_button.dart';

/// Bottom sheet pembayaran QRIS Demo (Xendit Test Mode) yang selaras dengan
/// `DemoQrisScannerPage.tsx` pada `pengunjung-web`.
/// Hanya muncul saat backend berjalan di Xendit Test Mode (`demoEnabled == true`).
Future<DemoQrisPayResult?> showDemoQrisPaySheet({
  required BuildContext context,
  required OrderEntity order,
}) {
  return showModalBottomSheet<DemoQrisPayResult>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _DemoQrisPaySheet(order: order),
  );
}

class _DemoQrisPaySheet extends ConsumerStatefulWidget {
  final OrderEntity order;

  const _DemoQrisPaySheet({required this.order});

  @override
  ConsumerState<_DemoQrisPaySheet> createState() => _DemoQrisPaySheetState();
}

class _DemoQrisPaySheetState extends ConsumerState<_DemoQrisPaySheet> {
  DemoWalletSource _selectedWallet = DemoWalletSource.gopayDemo;
  bool _isPaying = false;
  String? _errorMessage;

  Color _walletAccent(DemoWalletSource wallet) {
    switch (wallet) {
      case DemoWalletSource.gopayDemo:
        return AppColors.nbBlue;
      case DemoWalletSource.danaDemo:
        return AppColors.nbYellow;
      case DemoWalletSource.ovoDemo:
        return AppColors.nbLavender;
      case DemoWalletSource.shopeePayDemo:
        return AppColors.nbOrange;
    }
  }

  Future<void> _handlePay() async {
    if (_isPaying) return;
    setState(() {
      _isPaying = true;
      _errorMessage = null;
    });

    final payment = widget.order.latestPayment;
    final code =
        (payment?.externalRef != null && payment!.externalRef!.trim().isNotEmpty)
        ? payment.externalRef!.trim()
        : (payment?.qrString != null && payment!.qrString!.trim().isNotEmpty)
        ? payment.qrString!.trim()
        : widget.order.orderNumber;

    try {
      final result = await ref
          .read(demoQrisRemoteDataSourceProvider)
          .payWithDemoWallet(code: code, walletSource: _selectedWallet);
      if (!mounted) return;
      Navigator.of(context).pop(result);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isPaying = false;
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final order = widget.order;
    final externalRef = order.latestPayment?.externalRef ?? order.orderNumber;

    return SafeArea(
      top: false,
      child: Container(
        key: const Key('demo_qris_pay_sheet'),
        margin: const EdgeInsets.fromLTRB(12, 24, 12, 12),
        padding: const EdgeInsets.all(16),
        decoration: AppTheme.brutalBox(
          color: AppColors.nbWhite,
          borderColor: AppColors.nbBlack,
          borderWidth: AppTheme.borderMedium,
          shadowOffset: 5,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              // Header Badge + Close
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: <Widget>[
                  Flexible(
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.nbOrange,
                        border: Border.all(
                          color: AppColors.nbBlack,
                          width: 1.5,
                        ),
                      ),
                      child: Text(
                        'MODE DEMO — XENDIT TEST MODE',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.dataMono(
                          AppColors.nbBlack,
                          fontSize: 9.5,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  InkWell(
                    key: const Key('demo_qris_close_button'),
                    onTap: _isPaying ? null : () => Navigator.of(context).pop(),
                    child: Container(
                      width: 34,
                      height: 34,
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbPaper,
                        borderColor: AppColors.nbBlack,
                        borderWidth: 1.5,
                        shadowOffset: 1,
                      ),
                      child: const Icon(
                        Icons.close,
                        size: 18,
                        color: AppColors.nbBlack,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                'Pembayaran QRIS Demo (Uang Demo)',
                style: AppTheme.headlineSmMobile(AppColors.nbBlack),
              ),
              const SizedBox(height: 4),
              Text(
                'Merchant: Buku Kita Digital (Xendit Test Mode). Pelunasan tercatat di omzet Admin Web dan membuka akses baca PDF.',
                style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 12),
              ),
              const SizedBox(height: 12),

              // Hero Total Tagihan
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: AppTheme.brutalBox(
                  color: AppColors.nbPaper,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 2,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'TOTAL TAGIHAN QRIS (${order.orderNumber})',
                      style: AppTheme.dataMono(
                        AppColors.nbTextMuted,
                        fontSize: 10,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      order.formattedTotalAmount,
                      style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 22),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Ref: $externalRef • Berlaku s/d ${formatDateTimeId(order.expiresAt)}',
                      style: AppTheme.dataMono(
                        AppColors.nbTextMuted,
                        fontSize: 10,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Pilihan Dompet Demo
              Text(
                'Pilih Sumber Uang Demo:',
                style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12.5),
              ),
              const SizedBox(height: 8),
              for (final wallet in DemoWalletSource.values) ...<Widget>[
                InkWell(
                  key: Key('demo_wallet_${wallet.apiValue}'),
                  onTap: _isPaying
                      ? null
                      : () => setState(() => _selectedWallet = wallet),
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    decoration: AppTheme.brutalBox(
                      color: _selectedWallet == wallet
                          ? AppColors.nbPaper
                          : AppColors.nbWhite,
                      borderColor: AppColors.nbBlack,
                      borderWidth: AppTheme.borderDefault,
                      shadowOffset: _selectedWallet == wallet ? 2 : 0,
                    ),
                    child: Row(
                      children: <Widget>[
                        Container(
                          width: 22,
                          height: 22,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: _selectedWallet == wallet
                                ? _walletAccent(wallet)
                                : AppColors.nbWhite,
                            border: Border.all(
                              color: AppColors.nbBlack,
                              width: 1.5,
                            ),
                          ),
                          child: _selectedWallet == wallet
                              ? const Icon(
                                  Icons.check,
                                  size: 14,
                                  color: AppColors.nbBlack,
                                )
                              : null,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              Text(
                                wallet.label,
                                style: AppTheme.labelSm(
                                  AppColors.nbBlack,
                                  fontSize: 12.5,
                                ),
                              ),
                              Text(
                                wallet.subtitle,
                                style: AppTheme.dataMono(
                                  AppColors.nbTextMuted,
                                  fontSize: 9.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],

              if (_errorMessage != null) ...<Widget>[
                const SizedBox(height: 6),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.nbPink,
                    border: Border.all(color: AppColors.nbBlack, width: 1.5),
                  ),
                  child: Text(
                    _errorMessage!,
                    style: AppTheme.bodySm(
                      AppColors.nbBlack,
                      fontSize: 12,
                    ).copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
                const SizedBox(height: 10),
              ],

              const SizedBox(height: 6),
              NbCheckoutButton(
                key: const Key('demo_qris_confirm_pay_button'),
                color: AppColors.nbYellow,
                height: 50,
                shadowOffset: 3,
                semanticLabel:
                    'Bayar ${order.formattedTotalAmount} menggunakan ${_selectedWallet.label}',
                onPressed: _isPaying ? null : _handlePay,
                child: _isPaying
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
                              'MEMPROSES KE XENDIT TEST MODE...',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: AppTheme.labelSm(
                                AppColors.nbBlack,
                                fontSize: 11.5,
                              ),
                            ),
                          ),
                        ],
                      )
                    : Text(
                        'BAYAR ${order.formattedTotalAmount} (${_selectedWallet.label.toUpperCase()})',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.labelSm(
                          AppColors.nbBlack,
                          fontSize: 12,
                        ),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
