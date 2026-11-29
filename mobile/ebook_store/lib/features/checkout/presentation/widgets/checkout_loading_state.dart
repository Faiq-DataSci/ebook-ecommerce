import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// State memuat (Zona C) sesuai `design.md` §5.8:
/// blok skeleton `nb-muted` berborder 2dp tanpa shimmer lembut + kartu status memuat.
class CheckoutLoadingState extends StatelessWidget {
  final String message;

  const CheckoutLoadingState({
    super.key,
    this.message = 'Memproses permintaan checkout...',
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      key: const Key('checkout_loading_state'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        Container(
          padding: const EdgeInsets.all(20),
          decoration: AppTheme.brutalBox(
            color: AppColors.nbWhite,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: 4,
          ),
          child: Row(
            children: <Widget>[
              Container(
                width: 44,
                height: 44,
                alignment: Alignment.center,
                decoration: AppTheme.brutalBox(
                  color: AppColors.nbYellow,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 2,
                ),
                child: const SizedBox(
                  width: 22,
                  height: 22,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.5,
                    color: AppColors.nbBlack,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'MENGHUBUNGI SERVER',
                      style: AppTheme.labelMd(AppColors.nbBlack),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      message,
                      style: AppTheme.bodySm(
                        AppColors.nbTextMuted,
                        fontSize: 13,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        // Skeleton blok neubrutalism (design.md §5.8)
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppColors.nbWhite,
            border: Border.all(
              color: AppColors.nbBlack,
              width: AppTheme.borderDefault,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              _skeletonBar(width: 160, height: 18),
              const SizedBox(height: 14),
              Container(height: 2, color: AppColors.nbBlack),
              const SizedBox(height: 14),
              _skeletonBar(width: double.infinity, height: 42),
              const SizedBox(height: 10),
              _skeletonBar(width: double.infinity, height: 42),
              const SizedBox(height: 14),
              _skeletonBar(width: 200, height: 22),
            ],
          ),
        ),
      ],
    );
  }

  Widget _skeletonBar({required double width, required double height}) {
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: AppColors.nbMuted,
        border: Border.all(
          color: AppColors.nbBlack,
          width: AppTheme.borderDefault,
        ),
      ),
    );
  }
}
