import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import 'nb_checkout_button.dart';

/// Dialog konfirmasi tindakan berisiko untuk membatalkan pesanan `PENDING`
/// sesuai `design.md` §5.1 & §5.7 (tombol destruktif `nb-pink` selalu lewat konfirmasi).
Future<bool> showCancelOrderConfirmDialog(
  BuildContext context, {
  required String orderNumber,
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (dialogContext) {
      return Dialog(
        backgroundColor: Colors.transparent,
        insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
        child: Container(
          key: const Key('cancel_order_confirm_dialog'),
          decoration: AppTheme.brutalBox(
            color: AppColors.nbWhite,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderMedium,
            shadowOffset: 6,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 12,
                ),
                decoration: const BoxDecoration(
                  color: AppColors.nbPink,
                  border: Border(
                    bottom: BorderSide(
                      color: AppColors.nbBlack,
                      width: AppTheme.borderDefault,
                    ),
                  ),
                ),
                child: Row(
                  children: <Widget>[
                    const Icon(
                      Icons.warning_amber_outlined,
                      size: 20,
                      color: AppColors.nbBlack,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'KONFIRMASI PEMBATALAN',
                        style: AppTheme.labelMd(AppColors.nbBlack),
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'Batalkan pesanan $orderNumber?',
                      style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Pesanan yang dibatalkan tidak dapat dilanjutkan pembayarannya. Anda tetap dapat membeli e-book kembali melalui katalog.',
                      style: AppTheme.bodySm(
                        AppColors.nbTextMuted,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(height: 18),
                    Row(
                      children: <Widget>[
                        Expanded(
                          child: NbCheckoutButton(
                            key: const Key('cancel_order_dialog_dismiss'),
                            color: AppColors.nbWhite,
                            height: 48,
                            shadowOffset: 3,
                            semanticLabel: 'Batal membatalkan pesanan',
                            onPressed: () =>
                                Navigator.of(dialogContext).pop(false),
                            child: Text(
                              'KEMBALI',
                              style: AppTheme.labelMd(AppColors.nbBlack),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: NbCheckoutButton(
                            key: const Key('confirm_cancel_order_button'),
                            color: AppColors.nbPink,
                            height: 48,
                            shadowOffset: 3,
                            semanticLabel: 'Ya, batalkan pesanan',
                            onPressed: () =>
                                Navigator.of(dialogContext).pop(true),
                            child: Text(
                              'BATALKAN',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: AppTheme.labelMd(AppColors.nbBlack),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      );
    },
  );
  return result == true;
}
