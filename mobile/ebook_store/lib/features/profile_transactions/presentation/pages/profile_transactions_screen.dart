import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../auth/presentation/widgets/guest_auth_guard.dart';
import '../../../cart/presentation/providers/cart_provider.dart';
import '../../../catalog/presentation/pages/catalog_screen.dart';
import '../../../checkout/presentation/pages/checkout_screen.dart';
import '../../../home/presentation/pages/home_screen.dart';
import '../../../home/presentation/providers/home_provider.dart';
import '../../../library/presentation/pages/library_screen.dart';
import '../providers/profile_transactions_providers.dart';
import '../widgets/about_app_section.dart';
import '../widgets/logout_confirm_dialog.dart';
import '../widgets/order_card.dart';
import '../widgets/order_filter_chips.dart';
import '../widgets/orders_empty_state.dart';
import '../widgets/profile_app_bar.dart';
import '../widgets/profile_error_state.dart';
import '../widgets/profile_header_card.dart';
import 'edit_profile_screen.dart';
import 'order_detail_screen.dart';

class ProfileTransactionsScreen extends ConsumerWidget {
  /// Bila `true`, layar disematkan langsung pada navigasi tab (misalnya di [HomeScreen])
  /// sehingga tidak memerlukan [Scaffold] atau [AppBar] ganda.
  final bool isEmbedded;

  const ProfileTransactionsScreen({super.key, this.isEmbedded = false});

  Future<void> _handleRefresh(WidgetRef ref) async {
    await Future.wait([
      ref.read(profileProvider.notifier).load(),
      ref.read(ordersProvider.notifier).load(),
    ]);
  }

  Future<void> _handleReLogin(BuildContext context, WidgetRef ref) async {
    await ref.read(authNotifierProvider.notifier).logout();
    if (!context.mounted) return;
    await openGuestLoginFlow(context);
  }

  Future<void> _handleLogout(BuildContext context, WidgetRef ref) async {
    final confirmed = await LogoutConfirmDialog.show(context);
    if (confirmed == true && context.mounted) {
      final authNotifier = ref.read(authNotifierProvider.notifier);
      final cartNotifier = ref.read(cartProvider.notifier);
      final homeNotifier = ref.read(homeProvider.notifier);
      final messenger = ScaffoldMessenger.maybeOf(context);
      final navigator = Navigator.of(context);

      await authNotifier.logout();
      cartNotifier.clearCart();
      homeNotifier.selectNavIndex(0);

      if (messenger != null && messenger.mounted) {
        messenger.hideCurrentSnackBar();
        messenger.showSnackBar(
          SnackBar(
            backgroundColor: Colors.transparent,
            elevation: 0,
            content: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: AppTheme.brutalBox(
                color: AppColors.nbGreen,
                borderColor: AppColors.nbBlack,
                borderWidth: AppTheme.borderDefault,
                shadowOffset: 3,
              ),
              child: Row(
                children: <Widget>[
                  const Icon(
                    Icons.check_circle_outline,
                    size: 18,
                    color: AppColors.nbBlack,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Berhasil keluar dari akun. Anda kembali ke mode pengunjung.',
                      style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      }

      if (!isEmbedded && navigator.mounted) {
        navigator.pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const HomeScreen()),
          (route) => false,
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authNotifierProvider);
    final isAuthenticated = authState.isAuthenticated && authState.user != null;

    if (!isAuthenticated) {
      final gate = ProtectedAreaGate(
        areaTitle: 'Akun & Pesanan',
        description:
            'Masuk dengan akun pelanggan BUKUKITA (termasuk akun dari web pengunjung) untuk melihat profil, riwayat transaksi, dan status pesanan Anda.',
        onExploreCatalog: () {
          if (isEmbedded) {
            ref.read(homeProvider.notifier).selectNavIndex(1);
          } else {
            Navigator.of(
              context,
            ).push(MaterialPageRoute(builder: (_) => const CatalogScreen()));
          }
        },
      );

      if (isEmbedded) {
        return Material(color: AppColors.nbPaper, child: gate);
      }
      return Scaffold(
        backgroundColor: AppColors.nbPaper,
        appBar: const ProfileAppBar(title: 'Akun & Pesanan'),
        body: gate,
      );
    }

    final profileState = ref.watch(profileProvider);
    final ordersState = ref.watch(ordersProvider);

    final content = RefreshIndicator(
      color: AppColors.nbBlack,
      backgroundColor: AppColors.nbYellow,
      onRefresh: () => _handleRefresh(ref),
      child: SingleChildScrollView(
        key: const Key('profile_scroll_view'),
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(
          AppTheme.marginMobile,
          16,
          AppTheme.marginMobile,
          32,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            // 1. Profil Pengguna Header
            if (profileState.isLoading)
              _buildProfileSkeleton()
            else if (profileState.hasError)
              ProfileErrorState(
                message: profileState.errorMessage ?? 'Gagal memuat profil.',
                onRetry: () => ref.read(profileProvider.notifier).load(),
                onSecondaryAction: profileState.isUnauthenticated
                    ? () => _handleReLogin(context, ref)
                    : () => _handleLogout(context, ref),
                secondaryLabel: profileState.isUnauthenticated
                    ? 'Masuk Ulang'
                    : 'Keluar Akun',
                secondaryIcon: profileState.isUnauthenticated
                    ? Icons.login
                    : Icons.logout,
                secondaryColor: AppColors.nbYellow,
                secondaryButtonKey: Key(
                  profileState.isUnauthenticated
                      ? 'profile_relogin_button'
                      : 'profile_error_logout_button',
                ),
              )
            else if (profileState.profile != null)
              ProfileHeaderCard(
                profile: profileState.profile!,
                onEditTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => EditProfileScreen(
                        initialProfile: profileState.profile!,
                      ),
                    ),
                  );
                },
                onLogoutTap: () => _handleLogout(context, ref),
              ),

            const SizedBox(height: 16),

            // 2. Tentang Aplikasi
            const AboutAppSection(),

            const SizedBox(height: 24),

            // 3. Header Riwayat Pesanan
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                const Text(
                  'RIWAYAT PESANAN',
                  style: TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 13,
                    fontWeight: FontWeight.w900,
                    color: AppColors.nbBlack,
                    letterSpacing: 0.5,
                  ),
                ),
                Text(
                  '${ordersState.visible.length} Pesanan',
                  style: const TextStyle(
                    fontFamily: 'SpaceMono',
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: AppColors.nbDisabledText,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),

            // 4. Filter Status Pesanan
            OrderFilterChips(
              selectedStatus: ordersState.filter,
              onSelected: ref.read(ordersProvider.notifier).setFilter,
            ),
            const SizedBox(height: 14),

            // 5. Daftar Riwayat Pesanan
            if (ordersState.isLoading)
              _buildOrdersSkeleton()
            else if (ordersState.hasError)
              ProfileErrorState(
                message:
                    ordersState.errorMessage ?? 'Gagal memuat riwayat pesanan.',
                onRetry: () => ref.read(ordersProvider.notifier).load(),
                onSecondaryAction: ordersState.isUnauthenticated
                    ? () => _handleReLogin(context, ref)
                    : null,
                secondaryLabel: 'Masuk Ulang',
                secondaryIcon: Icons.login,
                secondaryColor: AppColors.nbYellow,
                secondaryButtonKey: const Key('orders_relogin_button'),
              )
            else if (ordersState.visible.isEmpty)
              OrdersEmptyState(
                onExploreCatalog: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const CatalogScreen()),
                  );
                },
              )
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: ordersState.visible.length,
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final order = ordersState.visible[index];
                  return OrderCard(
                    order: order,
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => OrderDetailScreen(
                            orderId: order.id,
                            initialOrder: order,
                          ),
                        ),
                      );
                    },
                    onResumePayment: order.isPending
                        ? () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => CheckoutScreen(
                                  resumeOrder: order,
                                  checkoutItems: const [],
                                ),
                              ),
                            );
                          }
                        : null,
                    onOpenLibrary: order.isPaid
                        ? () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => const LibraryScreen(),
                              ),
                            );
                          }
                        : null,
                  );
                },
              ),
          ],
        ),
      ),
    );

    if (isEmbedded) {
      return Material(color: AppColors.nbPaper, child: content);
    }

    return Scaffold(
      backgroundColor: AppColors.nbPaper,
      appBar: const ProfileAppBar(title: 'Profil & Pesanan'),
      body: content,
    );
  }

  Widget _buildProfileSkeleton() {
    return Container(
      width: double.infinity,
      height: 140,
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: const Center(
        child: CircularProgressIndicator(
          color: AppColors.nbBlack,
          strokeWidth: 3,
        ),
      ),
    );
  }

  Widget _buildOrdersSkeleton() {
    return Container(
      width: double.infinity,
      height: 180,
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: const Center(
        child: CircularProgressIndicator(
          color: AppColors.nbBlack,
          strokeWidth: 3,
        ),
      ),
    );
  }
}
