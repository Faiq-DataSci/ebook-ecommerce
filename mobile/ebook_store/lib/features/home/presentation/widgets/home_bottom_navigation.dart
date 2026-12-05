import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// Fixed Bottom Navigation Bar Neubrutalism:
/// - 4 kolom setara: `Beranda`, `Katalog`, `Pustaka`, `Akun`.
/// - Pengunjung (`isAuthenticated == false`): hanya `Beranda` dan `Katalog` yang
///   terbuka; tab `Pustaka` dan `Akun` ditandai terkunci (ikon gembok + muted)
///   sehingga pengunjung tidak dapat menavigasikan kedua tab tersebut sebelum masuk.
class HomeBottomNavigation extends StatelessWidget {
  final int currentIndex;
  final NbPalette palette;
  final bool isAuthenticated;
  final ValueChanged<int> onTap;

  const HomeBottomNavigation({
    super.key,
    required this.currentIndex,
    required this.palette,
    this.isAuthenticated = false,
    required this.onTap,
  });

  static const List<_NavItemSpec> _items = <_NavItemSpec>[
    _NavItemSpec(
      id: 'beranda',
      label: 'Beranda',
      icon: Icons.home_outlined,
      requiresAuth: false,
    ),
    _NavItemSpec(
      id: 'katalog',
      label: 'Katalog',
      icon: Icons.menu_book_outlined,
      requiresAuth: false,
    ),
    _NavItemSpec(
      id: 'pustaka',
      label: 'Pustaka',
      icon: Icons.local_library_outlined,
      requiresAuth: true,
    ),
    _NavItemSpec(
      id: 'akun',
      label: 'Akun',
      icon: Icons.person_outline,
      requiresAuth: true,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.nbWhite,
        border: Border(
          top: BorderSide(
            color: AppColors.nbBlack,
            width: AppTheme.borderDefault,
          ),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Container(
          height: 64,
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
          child: Row(
            children: <Widget>[
              for (int i = 0; i < _items.length; i++) ...<Widget>[
                if (i > 0) const SizedBox(width: 6),
                Expanded(
                  child: _buildItem(index: i, spec: _items[i]),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildItem({required int index, required _NavItemSpec spec}) {
    final isLocked = spec.requiresAuth && !isAuthenticated;
    final isSelected = !isLocked && index == currentIndex;

    return Semantics(
      button: true,
      selected: isSelected,
      label: isLocked
          ? '${spec.label} terkunci, masuk akun untuk mengakses'
          : 'Navigasi ${spec.label}',
      child: InkWell(
        key: Key('bottom_nav_${spec.id}'),
        onTap: () => onTap(index),
        child: Container(
          constraints: const BoxConstraints(minHeight: 44),
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
          decoration: isSelected
              ? AppTheme.brutalBox(
                  color: AppColors.nbYellow,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 2,
                )
              : isLocked
              ? BoxDecoration(
                  color: AppColors.surfaceContainer,
                  border: Border.all(
                    color: AppColors.nbDisabledText.withValues(alpha: 0.6),
                    width: 1.0,
                  ),
                )
              : const BoxDecoration(color: Colors.transparent),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: <Widget>[
              Stack(
                clipBehavior: Clip.none,
                children: <Widget>[
                  Icon(
                    spec.icon,
                    size: 20,
                    color: isLocked
                        ? AppColors.nbDisabledText
                        : AppColors.nbBlack,
                  ),
                  if (isLocked)
                    Positioned(
                      top: -4,
                      right: -8,
                      child: Container(
                        key: Key('bottom_nav_lock_${spec.id}'),
                        width: 13,
                        height: 13,
                        alignment: Alignment.center,
                        decoration: const BoxDecoration(
                          color: AppColors.nbBlack,
                        ),
                        child: const Icon(
                          Icons.lock,
                          size: 8.5,
                          color: AppColors.nbYellow,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                spec.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTheme.labelSm(
                  isLocked ? AppColors.nbDisabledText : AppColors.nbBlack,
                  fontSize: 11.5,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NavItemSpec {
  final String id;
  final String label;
  final IconData icon;
  final bool requiresAuth;

  const _NavItemSpec({
    required this.id,
    required this.label,
    required this.icon,
    required this.requiresAuth,
  });
}
