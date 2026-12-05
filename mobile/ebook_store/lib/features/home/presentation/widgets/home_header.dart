import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// Top header bar Neubrutalism (`BUKUKITA`):
/// - Pengunjung (belum masuk akun): tombol Keranjang tampil dalam status terkunci
///   (tidak membuka CartScreen) + tombol `MASUK` kuning Neubrutalism.
/// - Pelanggan (sudah masuk akun): tombol Keranjang aktif dengan counter badge
///   dan tombol avatar Akun.
class HomeHeader extends StatelessWidget {
  final NbPalette palette;
  final int cartCount;
  final bool isAuthenticated;
  final VoidCallback onCartTap;
  final VoidCallback onProfileTap;
  final VoidCallback? onLoginTap;

  const HomeHeader({
    super.key,
    required this.palette,
    required this.cartCount,
    this.isAuthenticated = false,
    required this.onCartTap,
    required this.onProfileTap,
    this.onLoginTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 58,
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.marginMobile),
      decoration: const BoxDecoration(
        color: AppColors.nbPaper,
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
          Flexible(
            child: Text(
              'BUKUKITA',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppTheme.brandTitle(AppColors.nbBlack),
            ),
          ),
          const SizedBox(width: 8),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              // Shopping Cart Button (44x44): aktif saat login, terkunci saat pengunjung
              Semantics(
                button: true,
                label: isAuthenticated
                    ? 'Keranjang belanja ($cartCount item)'
                    : 'Keranjang belanja terkunci, masuk akun untuk mengakses',
                child: InkWell(
                  key: const Key('cart_button'),
                  onTap: onCartTap,
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: <Widget>[
                      Container(
                        width: 44,
                        height: 44,
                        alignment: Alignment.center,
                        decoration: isAuthenticated
                            ? AppTheme.brutalBox(
                                color: AppColors.nbWhite,
                                borderColor: AppColors.nbBlack,
                                borderWidth: AppTheme.borderDefault,
                                shadowOffset: 2,
                              )
                            : BoxDecoration(
                                color: AppColors.surfaceContainer,
                                border: Border.all(
                                  color: AppColors.nbDisabledText,
                                  width: 1.5,
                                ),
                              ),
                        child: Icon(
                          Icons.shopping_cart_outlined,
                          size: 20,
                          color: isAuthenticated
                              ? AppColors.nbBlack
                              : AppColors.nbDisabledText,
                        ),
                      ),
                      if (isAuthenticated)
                        Positioned(
                          top: -5,
                          right: -5,
                          child: Container(
                            constraints: const BoxConstraints(
                              minWidth: 18,
                              minHeight: 18,
                            ),
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                            alignment: Alignment.center,
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbYellow,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderThin,
                              shadowOffset: 1,
                            ),
                            child: Text(
                              '$cartCount',
                              key: const Key('cart_badge_text'),
                              style: AppTheme.dataMono(
                                AppColors.nbBlack,
                                fontSize: 10,
                              ),
                            ),
                          ),
                        )
                      else
                        Positioned(
                          top: -4,
                          right: -4,
                          child: Container(
                            key: const Key('cart_locked_badge'),
                            width: 18,
                            height: 18,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: AppColors.nbBlack,
                              border: Border.all(
                                color: AppColors.nbPaper,
                                width: 1,
                              ),
                            ),
                            child: const Icon(
                              Icons.lock,
                              size: 10,
                              color: AppColors.nbYellow,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 8),
              if (isAuthenticated)
                Semantics(
                  button: true,
                  label: 'Akun pelanggan',
                  child: InkWell(
                    key: const Key('profile_avatar_button'),
                    onTap: onProfileTap,
                    child: Container(
                      width: 44,
                      height: 44,
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbLavender,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 2,
                      ),
                      child: const Icon(
                        Icons.person_outline,
                        size: 20,
                        color: AppColors.nbBlack,
                      ),
                    ),
                  ),
                )
              else
                Semantics(
                  button: true,
                  label: 'Masuk ke akun pelanggan',
                  child: InkWell(
                    key: const Key('header_login_button'),
                    onTap: onLoginTap ?? onProfileTap,
                    child: Container(
                      height: 44,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbYellow,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 2,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          const Icon(
                            Icons.login,
                            size: 16,
                            color: AppColors.nbBlack,
                          ),
                          const SizedBox(width: 5),
                          Text(
                            'MASUK',
                            style: AppTheme.labelSm(
                              AppColors.nbBlack,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
