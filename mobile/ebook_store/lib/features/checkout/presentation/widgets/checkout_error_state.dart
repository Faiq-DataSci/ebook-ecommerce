import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import 'nb_checkout_button.dart';

/// Error state Checkout (Zona C) sesuai `design.md` §5.8 & §12:
/// header strip `nb-pink` (atau `nb-green` saat konflik kepemilikan 409)
/// + ikon + penyebab & tombol aksi minimal 48dp.
class CheckoutErrorState extends StatelessWidget {
  final String errorMessage;
  final bool isConflictError;
  final VoidCallback onRetry;
  final VoidCallback? onBackToCart;
  final VoidCallback? onOpenLibrary;

  const CheckoutErrorState({
    super.key,
    required this.errorMessage,
    this.isConflictError = false,
    required this.onRetry,
    this.onBackToCart,
    this.onOpenLibrary,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('checkout_error_state'),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: isConflictError ? AppColors.nbGreen : AppColors.nbPink,
              border: const Border(
                bottom: BorderSide(
                  color: AppColors.nbBlack,
                  width: AppTheme.borderDefault,
                ),
              ),
            ),
            child: Row(
              children: <Widget>[
                Icon(
                  isConflictError
                      ? Icons.verified_outlined
                      : Icons.error_outline,
                  size: 20,
                  color: AppColors.nbBlack,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    isConflictError
                        ? 'E-BOOK SUDAH DIBELI'
                        : 'KENDALA TRANSAKSI',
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
                  errorMessage,
                  key: const Key('checkout_error_message_text'),
                  style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 13.5),
                ),
                const SizedBox(height: 16),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: isConflictError
                          ? NbCheckoutButton(
                              key: const Key(
                                'checkout_error_open_library_button',
                              ),
                              color: AppColors.nbGreen,
                              height: 48,
                              shadowOffset: 3,
                              semanticLabel: 'Buka perpustakaan digital',
                              onPressed: onOpenLibrary ?? onBackToCart,
                              child: Text(
                                'BUKA PUSTAKA',
                                style: AppTheme.labelMd(AppColors.nbBlack),
                              ),
                            )
                          : NbCheckoutButton(
                              key: const Key('checkout_error_retry_button'),
                              color: AppColors.nbYellow,
                              height: 48,
                              shadowOffset: 3,
                              semanticLabel: 'Coba lagi transaksi',
                              onPressed: onRetry,
                              child: Text(
                                'COBA LAGI',
                                style: AppTheme.labelMd(AppColors.nbBlack),
                              ),
                            ),
                    ),
                    if (onBackToCart != null) ...[
                      const SizedBox(width: 10),
                      Expanded(
                        child: NbCheckoutButton(
                          key: const Key('checkout_error_back_button'),
                          color: AppColors.nbPaper,
                          height: 48,
                          shadowOffset: 3,
                          semanticLabel: 'Kembali ke keranjang',
                          onPressed: onBackToCart,
                          child: Text(
                            'KEMBALI',
                            style: AppTheme.labelMd(AppColors.nbBlack),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
