import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// Kartu Pemilih Metode Pembayaran (Zona C) sesuai `design.md` §4, §5.2 & `10-checkout-screen.png`:
/// - Header kuning (`nb-yellow`) dengan border bawah 2dp.
/// - Opsi pembayaran dengan kotak radio/centang siku 24×24 di sebelah kiri (tanpa emoji).
/// - Catatan Verifikasi Pembayaran Server-Side di bagian bawah kartu.
class PaymentGatewayCard extends StatelessWidget {
  final String selectedMethod;
  final ValueChanged<String> onSelectMethod;

  const PaymentGatewayCard({
    super.key,
    required this.selectedMethod,
    required this.onSelectMethod,
  });

  static const List<Map<String, dynamic>> _methods = <Map<String, dynamic>>[
    {
      'name': 'QRIS (Gopay / ShopeePay / Dana)',
      'desc': 'Verifikasi otomatis instan via QRIS Xendit',
      'icon': Icons.qr_code_2,
    },
    {
      'name': 'BCA Virtual Account',
      'desc': 'Nomor VA unik berlaku 24 jam via Xendit',
      'icon': Icons.account_balance_outlined,
    },
    {
      'name': 'Mandiri Virtual Account',
      'desc': 'Nomor VA unik berlaku 24 jam via Xendit',
      'icon': Icons.account_balance_outlined,
    },
    {
      'name': 'BNI Virtual Account',
      'desc': 'Nomor VA unik berlaku 24 jam via Xendit',
      'icon': Icons.account_balance_outlined,
    },
  ];

  String get _resolvedSelection {
    final exists = _methods.any((m) => m['name'] == selectedMethod);
    if (exists) return selectedMethod;
    return 'QRIS (Gopay / ShopeePay / Dana)';
  }

  @override
  Widget build(BuildContext context) {
    final activeMethod = _resolvedSelection;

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
          // Header Kuning Penuh (seperti 10-checkout-screen.png)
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
              children: <Widget>[
                Expanded(
                  child: Text(
                    'METODE PEMBAYARAN (XENDIT)',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTheme.labelMd(AppColors.nbBlack),
                  ),
                ),
                const SizedBox(width: 8),
                const Icon(
                  Icons.lock_outline,
                  size: 16,
                  color: AppColors.nbBlack,
                ),
              ],
            ),
          ),

          // Daftar Opsi Kanal Pembayaran
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                for (int i = 0; i < _methods.length; i++) ...[
                  _buildMethodTile(
                    name: _methods[i]['name'] as String,
                    desc: _methods[i]['desc'] as String,
                    icon: _methods[i]['icon'] as IconData,
                    isSelected: activeMethod == _methods[i]['name'],
                    onTap: () => onSelectMethod(_methods[i]['name'] as String),
                  ),
                  const SizedBox(height: 10),
                ],
                const SizedBox(height: 4),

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
                              'Hak akses e-book hanya terbuka setelah webhook payment gateway mengonfirmasi status Lunas.',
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

  Widget _buildMethodTile({
    required String name,
    required String desc,
    required IconData icon,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return Semantics(
      button: true,
      selected: isSelected,
      label: '$name. $desc',
      child: InkWell(
        key: Key('payment_method_$name'),
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 58),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          decoration: AppTheme.brutalBox(
            color: isSelected ? AppColors.nbPaper : AppColors.nbWhite,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: isSelected ? 3 : 0,
          ),
          child: Row(
            children: <Widget>[
              // Kotak pilihan siku 24×24 di sebelah kiri (design.md §5.2 & 10-checkout-screen.png)
              Container(
                width: 24,
                height: 24,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: isSelected ? AppColors.nbGreen : AppColors.nbWhite,
                  border: Border.all(
                    color: AppColors.nbBlack,
                    width: AppTheme.borderDefault,
                  ),
                ),
                child: isSelected
                    ? const Icon(
                        Icons.check,
                        size: 16,
                        color: AppColors.nbBlack,
                      )
                    : null,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      name,
                      style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 13),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      desc,
                      style: AppTheme.bodySm(
                        AppColors.nbTextMuted,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Icon(icon, size: 20, color: AppColors.nbBlack),
            ],
          ),
        ),
      ),
    );
  }
}
