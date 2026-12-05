import 'package:flutter/material.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_theme.dart';

/// Gaya warna & ikon kategori yang identik dengan `CategoryBadge` pada `pengunjung-web`.
class StorefrontCategoryStyle {
  final Color backgroundColor;
  final IconData icon;

  const StorefrontCategoryStyle({
    required this.backgroundColor,
    required this.icon,
  });
}

/// Memetakan `categoryId` / `categoryName` ke warna dan ikon Neubrutalism yang sama
/// persis dengan `web/pengunjung-web/src/components/ui/Badge.tsx`.
StorefrontCategoryStyle resolveStorefrontCategoryStyle({
  String? categoryId,
  String? categoryName,
}) {
  final id = (categoryId ?? '').trim().toLowerCase();
  final name = (categoryName ?? '').trim().toLowerCase();

  if (id == 'cat-technology' ||
      name.contains('software') ||
      name.contains('backend') ||
      name.contains('teknologi') ||
      name.contains('pemrograman') ||
      name.contains('programming') ||
      name.contains('sistem informasi')) {
    return const StorefrontCategoryStyle(
      backgroundColor: AppColors.nbBlue,
      icon: Icons.code,
    );
  }

  if (id == 'cat-ai' ||
      RegExp(r'\bai\b').hasMatch(name) ||
      name.contains('data') ||
      name.contains('sains') ||
      name.contains('kecerdasan') ||
      name.contains('machine learning')) {
    return const StorefrontCategoryStyle(
      backgroundColor: AppColors.nbLavender,
      icon: Icons.auto_awesome,
    );
  }

  if (id == 'cat-design' ||
      name.contains('desain') ||
      name.contains('ui/ux') ||
      name.contains('produk')) {
    return const StorefrontCategoryStyle(
      backgroundColor: AppColors.nbYellow,
      icon: Icons.palette_outlined,
    );
  }

  if (id == 'cat-business' ||
      name.contains('bisnis') ||
      name.contains('startup') ||
      name.contains('keuangan') ||
      name.contains('finansial')) {
    return const StorefrontCategoryStyle(
      backgroundColor: AppColors.nbGreen,
      icon: Icons.trending_up,
    );
  }

  if (id == 'cat-devops' ||
      name.contains('devops') ||
      name.contains('cloud') ||
      name.contains('cyber') ||
      name.contains('security')) {
    return const StorefrontCategoryStyle(
      backgroundColor: AppColors.nbPink,
      icon: Icons.terminal,
    );
  }

  if (id == 'cat-education' ||
      name.contains('pendidikan') ||
      name.contains('riset')) {
    return const StorefrontCategoryStyle(
      backgroundColor: AppColors.nbOrange,
      icon: Icons.school_outlined,
    );
  }

  return const StorefrontCategoryStyle(
    backgroundColor: AppColors.nbWhite,
    icon: Icons.menu_book_outlined,
  );
}

/// Badge kategori Neubrutalism dengan ikon yang selaras 1:1 dengan `pengunjung-web`.
class StorefrontCategoryBadge extends StatelessWidget {
  final String? categoryId;
  final String? categoryName;
  final bool compact;

  const StorefrontCategoryBadge({
    super.key,
    this.categoryId,
    required this.categoryName,
    this.compact = true,
  });

  @override
  Widget build(BuildContext context) {
    final displayName = (categoryName ?? '').trim().isNotEmpty
        ? categoryName!.trim()
        : 'Umum';
    final style = resolveStorefrontCategoryStyle(
      categoryId: categoryId,
      categoryName: displayName,
    );

    return Container(
      padding: compact
          ? const EdgeInsets.symmetric(horizontal: 6, vertical: 2)
          : const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: AppTheme.brutalBox(
        color: style.backgroundColor,
        borderColor: AppColors.nbBlack,
        borderWidth: 1.5,
        shadowOffset: 1.5,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            style.icon,
            size: compact ? 10.5 : 11.5,
            color: AppColors.nbBlack,
          ),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              displayName.toUpperCase(),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppTheme.labelSm(
                AppColors.nbBlack,
                fontSize: compact ? 9.5 : 10.5,
              ).copyWith(letterSpacing: 0.3),
            ),
          ),
        ],
      ),
    );
  }
}
