import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

class CartSummarySection extends StatelessWidget {
  final int selectedCount;
  final String formattedSubtotal;
  final String formattedTotalPayable;

  const CartSummarySection({
    super.key,
    required this.selectedCount,
    required this.formattedSubtotal,
    required this.formattedTotalPayable,
  });

  static const Color _stitchTotalHighlight = Color(0xFFFFF6D6);

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('cart_summary_section'),
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Text(
            'RINGKASAN TRANSAKSI',
            style: AppTheme.headlineSmMobile(AppColors.nbBlack),
          ),
          const SizedBox(height: 12),

          // Row 1: Total Harga (N E-book)
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Expanded(
                child: Text(
                  'Total Harga ($selectedCount E-book)',
                  style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 14),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                formattedSubtotal,
                key: const Key('cart_summary_subtotal'),
                style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 14),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            'Total final akan diverifikasi ulang oleh server saat pesanan dibuat.',
            style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 11.5),
          ),
          const SizedBox(height: 12),

          // Dashed Divider
          SizedBox(
            width: double.infinity,
            height: 2,
            child: CustomPaint(
              painter: _DashedLinePainter(color: AppColors.nbBlack),
            ),
          ),
          const SizedBox(height: 12),

          // Total Tagihan Highlight Box
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
            decoration: BoxDecoration(
              color: _stitchTotalHighlight,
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
                    'ESTIMASI TOTAL',
                    style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  formattedTotalPayable,
                  key: const Key('cart_summary_total_payable'),
                  style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 18),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DashedLinePainter extends CustomPainter {
  final Color color;

  const _DashedLinePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    if (!size.width.isFinite || size.width <= 0) return;
    final paint = Paint()
      ..color = color
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;

    const dashWidth = 6.0;
    const dashSpace = 4.0;
    double startX = 0;
    final y = size.height / 2;

    while (startX < size.width) {
      final endX = (startX + dashWidth).clamp(0.0, size.width);
      canvas.drawLine(Offset(startX, y), Offset(endX, y), paint);
      startX += dashWidth + dashSpace;
    }
  }

  @override
  bool shouldRepaint(covariant _DashedLinePainter oldDelegate) {
    return oldDelegate.color != color;
  }
}
