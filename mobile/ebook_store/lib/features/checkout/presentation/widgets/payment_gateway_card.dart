import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// Kartu Metode Pembayaran yang selaras 1:1 dengan `CheckoutReviewStep.tsx`
/// pada `pengunjung-web`: menampilkan satu metode resmi backend yaitu
/// QRIS Dinamis (Xendit Payment Gateway) dengan verifikasi webhook otomatis.
class PaymentGatewayCard extends StatelessWidget {
  final String selectedMethod;
  final ValueChanged<String>? onSelectMethod;

  const PaymentGatewayCard({
    super.key,
    this.selectedMethod = 'QRIS Dinamis (Xendit Payment Gateway)',
    this.onSelectMethod,
  });

  static const String qrisMethodName = 'QRIS Dinamis (Xendit Payment Gateway)';

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('payment_gateway_card'),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          // Header Kuning Penuh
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
                Expanded(
                  child: Row(
                    children: <Widget>[
                      const Icon(
                        Icons.qr_code_2,
                        size: 18,
                        color: AppColors.nbBlack,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'METODE PEMBAYARAN',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTheme.labelMd(AppColors.nbBlack),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.nbBlue,
                    border: Border.all(color: AppColors.nbBlack, width: 1.5),
                  ),
                  child: Text(
                    'WEBHOOK OTOMATIS',
                    style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 9),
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
                // Metode Tunggal Resmi: QRIS Dinamis (Xendit Payment Gateway)
                InkWell(
                  key: const Key('payment_method_qris_xendit'),
                  onTap: () => onSelectMethod?.call(qrisMethodName),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: AppTheme.brutalBox(
                      color: AppColors.nbYellow,
                      borderColor: AppColors.nbBlack,
                      borderWidth: AppTheme.borderDefault,
                      shadowOffset: 3,
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Container(
                          width: 40,
                          height: 40,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: AppColors.nbWhite,
                            border: Border.all(
                              color: AppColors.nbBlack,
                              width: AppTheme.borderDefault,
                            ),
                          ),
                          child: const Icon(
                            Icons.qr_code_2,
                            size: 22,
                            color: AppColors.nbBlack,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              Wrap(
                                spacing: 6,
                                runSpacing: 4,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: <Widget>[
                                  Text(
                                    qrisMethodName,
                                    style: AppTheme.labelSm(
                                      AppColors.nbBlack,
                                      fontSize: 13.5,
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 6,
                                      vertical: 1.5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: AppColors.nbWhite,
                                      border: Border.all(
                                        color: AppColors.nbBlack,
                                        width: 1.5,
                                      ),
                                    ),
                                    child: Text(
                                      'DIPILIH',
                                      style: AppTheme.dataMono(
                                        AppColors.nbBlack,
                                        fontSize: 9.5,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'Kode QRIS dibuat otomatis sesuai total tagihan resmi dari server dan berlaku selama 24 jam. Mendukung e-wallet dan mobile banking berlogo QRIS.',
                                style: AppTheme.bodySm(
                                  AppColors.nbBlack,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),

                // Catatan Verifikasi Pembayaran Server-Side
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.nbPaper,
                    border: Border.all(
                      color: AppColors.nbBlack,
                      width: AppTheme.borderDefault,
                    ),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      const Padding(
                        padding: EdgeInsets.only(top: 1),
                        child: Icon(
                          Icons.verified_user_outlined,
                          size: 18,
                          color: AppColors.nbBlack,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(
                              'Verifikasi Pembayaran Server-Side',
                              style: AppTheme.labelSm(
                                AppColors.nbBlack,
                                fontSize: 12.5,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Total harga dihitung ulang di server dari database katalog. Hak baca PDF privat diterbitkan hanya setelah webhook mengonfirmasi pembayaran lunas.',
                              style: AppTheme.bodySm(
                                AppColors.nbTextMuted,
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
