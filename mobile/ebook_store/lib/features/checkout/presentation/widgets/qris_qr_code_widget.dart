import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../domain/utils/qr_matrix_encoder.dart';

/// Widget render QR Code QRIS secara lokal (zero network dependency),
/// selaras dengan `QrisQrCode.tsx` pada `pengunjung-web`.
class QrisQrCodeWidget extends StatelessWidget {
  final String value;
  final double size;
  final int quietZoneModules;
  final String semanticLabel;

  const QrisQrCodeWidget({
    super.key,
    required this.value,
    this.size = 212,
    this.quietZoneModules = 4,
    this.semanticLabel = 'Kode QRIS Pembayaran',
  });

  @override
  Widget build(BuildContext context) {
    final matrix = QrMatrixEncoder.encode(value);

    if (matrix == null) {
      return Container(
        width: size,
        height: size,
        padding: const EdgeInsets.all(16),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: AppColors.nbPaper,
          border: Border.all(
            color: AppColors.nbBlack,
            width: AppTheme.borderDefault,
          ),
        ),
        child: Text(
          'Kode QRIS belum tersedia',
          textAlign: TextAlign.center,
          style: AppTheme.dataMono(AppColors.nbTextMuted, fontSize: 11),
        ),
      );
    }

    return Semantics(
      image: true,
      label: semanticLabel,
      child: Container(
        padding: const EdgeInsets.all(10),
        decoration: AppTheme.brutalBox(
          color: AppColors.nbWhite,
          borderColor: AppColors.nbBlack,
          borderWidth: AppTheme.borderDefault,
          shadowOffset: 3,
        ),
        child: SizedBox(
          width: size,
          height: size,
          child: CustomPaint(
            painter: _QrCodePainter(
              matrix: matrix,
              quietZone: quietZoneModules,
            ),
          ),
        ),
      ),
    );
  }
}

class _QrCodePainter extends CustomPainter {
  final QrMatrix matrix;
  final int quietZone;

  const _QrCodePainter({required this.matrix, required this.quietZone});

  @override
  void paint(Canvas canvas, Size size) {
    final bgPaint = Paint()..color = AppColors.nbWhite;
    canvas.drawRect(Offset.zero & size, bgPaint);

    final totalModules = matrix.size + quietZone * 2;
    final moduleSize = size.width / totalModules;
    final fgPaint = Paint()
      ..color = AppColors.nbBlack
      ..style = PaintingStyle.fill
      ..isAntiAlias = false;

    for (var row = 0; row < matrix.size; row++) {
      for (var col = 0; col < matrix.size; col++) {
        if (!matrix.isDark(row, col)) continue;
        final left = (col + quietZone) * moduleSize;
        final top = (row + quietZone) * moduleSize;
        // Tambahkan sedikit overlap 0.15px untuk mencegah garis putih tipis sub-pixel
        canvas.drawRect(
          Rect.fromLTWH(left, top, moduleSize + 0.15, moduleSize + 0.15),
          fgPaint,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant _QrCodePainter oldDelegate) {
    return oldDelegate.matrix != matrix || oldDelegate.quietZone != quietZone;
  }
}
