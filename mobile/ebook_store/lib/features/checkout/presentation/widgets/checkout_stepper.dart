import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../providers/checkout_state.dart';

/// Stepper 3 tahap Checkout (Zona C) sesuai `design.md` §5.9 & `10-checkout-screen.png`:
/// wadah putih berborder 2dp + bayangan keras 4dp berisi 3 blok tahap:
/// selesai (`nb-green` + centang), aktif (`nb-yellow`), berikutnya (`nb-muted`).
class CheckoutStepper extends StatelessWidget {
  final CheckoutStep currentStep;

  const CheckoutStepper({super.key, required this.currentStep});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Container(
        key: const Key('checkout_stepper'),
        padding: const EdgeInsets.all(10),
        decoration: AppTheme.brutalBox(
          color: AppColors.nbWhite,
          borderColor: AppColors.nbBlack,
          borderWidth: AppTheme.borderDefault,
          shadowOffset: 4,
        ),
        child: Row(
          children: <Widget>[
            Expanded(
              child: _buildStepTile(
                stepNumber: 1,
                title: 'Tinjau',
                isActive: currentStep == CheckoutStep.review,
                isCompleted:
                    currentStep == CheckoutStep.payment ||
                    currentStep == CheckoutStep.completed,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _buildStepTile(
                stepNumber: 2,
                title: 'Bayar',
                isActive: currentStep == CheckoutStep.payment,
                isCompleted: currentStep == CheckoutStep.completed,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _buildStepTile(
                stepNumber: 3,
                title: 'Selesai',
                isActive: currentStep == CheckoutStep.completed,
                isCompleted: false,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStepTile({
    required int stepNumber,
    required String title,
    required bool isActive,
    required bool isCompleted,
  }) {
    final Color bg;
    final Color textColor;

    if (isCompleted) {
      bg = AppColors.nbGreen;
      textColor = AppColors.nbBlack;
    } else if (isActive) {
      bg = AppColors.nbYellow;
      textColor = AppColors.nbBlack;
    } else {
      bg = AppColors.nbMuted;
      textColor = AppColors.nbDisabledText;
    }

    return Semantics(
      label:
          'Langkah $stepNumber: $title${isCompleted ? ", selesai" : isActive ? ", aktif" : ""}',
      child: Container(
        constraints: const BoxConstraints(minHeight: 38),
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
        alignment: Alignment.center,
        decoration: AppTheme.brutalBox(
          color: bg,
          borderColor: AppColors.nbBlack,
          borderWidth: AppTheme.borderDefault,
          shadowOffset: isActive ? 2 : 0,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            if (isCompleted) ...[
              const Icon(Icons.check, size: 14, color: AppColors.nbBlack),
              const SizedBox(width: 4),
            ] else ...[
              Text(
                '$stepNumber.',
                style: AppTheme.dataMono(textColor, fontSize: 12),
              ),
              const SizedBox(width: 4),
            ],
            Flexible(
              child: Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTheme.labelSm(textColor, fontSize: 12),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
