import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/rupiah_formatter.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../auth/presentation/widgets/guest_auth_guard.dart';
import '../../../catalog/presentation/pages/catalog_screen.dart';
import '../../../catalog/presentation/pages/ebook_detail_screen.dart';
import '../../../checkout/presentation/pages/checkout_screen.dart';
import '../../../library/domain/entities/ebook_access_entity.dart';
import '../../../library/presentation/pages/in_app_pdf_reader_screen.dart';
import '../../../library/presentation/providers/library_provider.dart';
import '../../domain/entities/cart_item.dart';
import '../providers/cart_provider.dart';
import '../widgets/cart_bottom_checkout_bar.dart';
import '../widgets/cart_bulk_selection_bar.dart';
import '../widgets/cart_digital_notice.dart';
import '../widgets/cart_header.dart';
import '../widgets/cart_item_card.dart';
import '../widgets/cart_state_views.dart';
import '../widgets/cart_summary_section.dart';

class CartScreen extends ConsumerWidget {
  const CartScreen({super.key});

  void _showNeubrutalistSnackBar(
    BuildContext context,
    String message, {
    Color backgroundColor = AppColors.nbYellow,
    IconData icon = Icons.check_box_outlined,
  }) {
    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      SnackBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        behavior: SnackBarBehavior.floating,
        duration: const Duration(seconds: 2),
        content: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: AppTheme.brutalBox(
            color: backgroundColor,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: 3,
          ),
          child: Row(
            children: <Widget>[
              Icon(icon, size: 18, color: AppColors.nbBlack),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  message,
                  style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _openBookDetail(BuildContext context, String ebookId) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => EbookDetailScreen(ebookId: ebookId)),
    );
  }

  void _showClearCartConfirmationDialog(
    BuildContext context,
    WidgetRef ref,
    CartState state,
  ) {
    if (state.items.isEmpty) {
      _showNeubrutalistSnackBar(
        context,
        'Keranjang belanja sudah kosong.',
        backgroundColor: AppColors.nbOrange,
        icon: Icons.info_outline,
      );
      return;
    }

    showDialog<void>(
      context: context,
      builder: (dialogContext) {
        return Dialog(
          backgroundColor: Colors.transparent,
          insetPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 24,
          ),
          child: Container(
            key: const Key('cart_clear_confirm_dialog'),
            padding: const EdgeInsets.all(16),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbWhite,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderMedium,
              shadowOffset: 5,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: AppTheme.brutalBox(
                    color: AppColors.nbPink,
                    borderColor: AppColors.nbBlack,
                    borderWidth: AppTheme.borderDefault,
                    shadowOffset: 2,
                  ),
                  child: Text(
                    'KONFIRMASI HAPUS KERANJANG',
                    style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 11),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  'Kosongkan seluruh e-book dari keranjang?',
                  style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                ),
                const SizedBox(height: 6),
                Text(
                  'Semua ${state.totalItemsCount} e-book di keranjang akan dihapus. Kamu tetap bisa menambahkannya kembali dari katalog.',
                  style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 13),
                ),
                const SizedBox(height: 16),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: Semantics(
                        button: true,
                        label: 'Batal kosongkan keranjang',
                        child: InkWell(
                          key: const Key('cart_clear_cancel_button'),
                          onTap: () => Navigator.of(dialogContext).pop(),
                          child: Container(
                            height: 44,
                            alignment: Alignment.center,
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbWhite,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderDefault,
                              shadowOffset: 2,
                            ),
                            child: Text(
                              'BATAL',
                              style: AppTheme.labelMd(AppColors.nbBlack),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Semantics(
                        button: true,
                        label: 'Kosongkan Keranjang',
                        child: InkWell(
                          key: const Key('cart_clear_confirm_button'),
                          onTap: () {
                            Navigator.of(dialogContext).pop();
                            ref.read(cartProvider.notifier).clearCart();
                            _showNeubrutalistSnackBar(
                              context,
                              'Seluruh item keranjang belanja telah dikosongkan.',
                              backgroundColor: AppColors.nbPink,
                              icon: Icons.delete_outline,
                            );
                          },
                          child: Container(
                            height: 44,
                            alignment: Alignment.center,
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbPink,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderDefault,
                              shadowOffset: 2,
                            ),
                            child: Text(
                              'HAPUS SEMUA',
                              style: AppTheme.labelMd(AppColors.nbBlack),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _openOwnedBookReader(
    BuildContext context,
    CartItem item,
    Map<String, EbookAccessEntity> accessMap,
  ) {
    final access = accessMap[item.id];
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => InAppPdfReaderScreen(
          ebookId: item.id,
          title: item.title,
          totalPages: access?.totalPages ?? item.pageCount,
        ),
      ),
    );
  }

  void _proceedToCheckout(
    BuildContext context,
    List<CartItem> purchasableSelectedItems, {
    required bool hasOwnedItems,
  }) {
    if (purchasableSelectedItems.isEmpty) {
      _showNeubrutalistSnackBar(
        context,
        hasOwnedItems
            ? 'E-book yang dipilih sudah Anda beli. Hapus dari keranjang atau buka di Perpustakaan Digital.'
            : 'Pilih minimal 1 e-book terlebih dahulu sebelum checkout.',
        backgroundColor: hasOwnedItems ? AppColors.nbGreen : AppColors.nbOrange,
        icon: hasOwnedItems
            ? Icons.check_circle_outline
            : Icons.warning_amber_outlined,
      );
      return;
    }

    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => CheckoutScreen(checkoutItems: purchasableSelectedItems),
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authNotifierProvider);
    final isAuthenticated = authState.isAuthenticated && authState.user != null;

    if (!isAuthenticated) {
      return Scaffold(
        backgroundColor: AppColors.nbPaper,
        body: SafeArea(
          bottom: false,
          child: Column(
            children: <Widget>[
              CartHeader(
                onBackTap: () {
                  if (Navigator.of(context).canPop()) {
                    Navigator.of(context).pop();
                  }
                },
                onClearCartTap: () {},
              ),
              Expanded(
                child: ProtectedAreaGate(
                  areaTitle: 'Keranjang Belanja',
                  description:
                      'Masuk dengan akun pelanggan BUKUKITA (termasuk akun dari web pengunjung) untuk mengelola keranjang dan melanjutkan checkout e-book.',
                  onExploreCatalog: () {
                    if (Navigator.of(context).canPop()) {
                      Navigator.of(context).pop();
                    } else {
                      Navigator.of(context).pushReplacement(
                        MaterialPageRoute(
                          builder: (_) => const CatalogScreen(),
                        ),
                      );
                    }
                  },
                ),
              ),
            ],
          ),
        ),
      );
    }

    final state = ref.watch(cartProvider);
    final notifier = ref.read(cartProvider.notifier);
    final ownedBookIds = ref.watch(ownedEbookIdsProvider);
    final ownedAccessMap = ref.watch(ownedEbookAccessMapProvider);
    final ownedCartItems = state.items
        .where((item) => ownedBookIds.contains(item.id))
        .toList();
    final purchasableSelectedItems = state.selectedItems
        .where((item) => !ownedBookIds.contains(item.id))
        .toList();
    final purchasableSubtotal = purchasableSelectedItems.fold<int>(
      0,
      (sum, item) => sum + item.price,
    );
    final formattedPurchasableTotal = formatRupiah(purchasableSubtotal);

    final showStickyCheckoutBar =
        state.status == CartStatus.loaded && state.items.isNotEmpty;

    return Scaffold(
      backgroundColor: AppColors.nbPaper,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: <Widget>[
            CartHeader(
              onBackTap: () {
                if (Navigator.of(context).canPop()) {
                  Navigator.of(context).pop();
                }
              },
              onClearCartTap: () =>
                  _showClearCartConfirmationDialog(context, ref, state),
            ),

            Expanded(
              child: SingleChildScrollView(
                key: const Key('cart_scroll_view'),
                padding: EdgeInsets.fromLTRB(
                  AppTheme.marginMobile,
                  8,
                  AppTheme.marginMobile,
                  showStickyCheckoutBar ? 28 : 24,
                ),
                child: _buildBodyContent(
                  context,
                  state,
                  notifier,
                  ownedBookIds: ownedBookIds,
                  ownedAccessMap: ownedAccessMap,
                  ownedCartItems: ownedCartItems,
                  purchasableSelectedCount: purchasableSelectedItems.length,
                  formattedPurchasableTotal: formattedPurchasableTotal,
                ),
              ),
            ),

            if (showStickyCheckoutBar)
              CartBottomCheckoutBar(
                selectedCount: purchasableSelectedItems.length,
                formattedTotalPayable: formattedPurchasableTotal,
                onCheckoutTap: () => _proceedToCheckout(
                  context,
                  purchasableSelectedItems,
                  hasOwnedItems: ownedCartItems.isNotEmpty,
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildBodyContent(
    BuildContext context,
    CartState state,
    CartNotifier notifier, {
    required Set<String> ownedBookIds,
    required Map<String, EbookAccessEntity> ownedAccessMap,
    required List<CartItem> ownedCartItems,
    required int purchasableSelectedCount,
    required String formattedPurchasableTotal,
  }) {
    if (state.status == CartStatus.loading) {
      return CartStateViews.buildLoadingSkeleton();
    }

    if (state.status == CartStatus.error) {
      return CartStateViews.buildErrorState(
        message:
            state.errorMessage ??
            'Gagal memuat keranjang belanja. Periksa koneksi internet dan coba lagi.',
        onRetry: notifier.retryLoad,
      );
    }

    if (state.status == CartStatus.empty || state.items.isEmpty) {
      return CartStateViews.buildEmptyState(
        onExploreCatalogTap: () {
          Navigator.of(
            context,
          ).push(MaterialPageRoute(builder: (_) => const CatalogScreen()));
        },
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (ownedCartItems.isNotEmpty) ...<Widget>[
          Container(
            key: const Key('cart_owned_items_notice'),
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbGreen,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderDefault,
              shadowOffset: 3,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    const Icon(
                      Icons.verified_outlined,
                      size: 20,
                      color: AppColors.nbBlack,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        '${ownedCartItems.length} e-book di keranjang sudah Anda beli dan otomatis dilewati saat checkout.',
                        style: AppTheme.labelSm(
                          AppColors.nbBlack,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Semantics(
                  button: true,
                  label: 'Hapus e-book yang sudah dibeli dari keranjang',
                  child: InkWell(
                    key: const Key('cart_remove_owned_button'),
                    onTap: () {
                      final count = ownedCartItems.length;
                      notifier.removeItemsByIds(
                        ownedCartItems.map((item) => item.id),
                      );
                      _showNeubrutalistSnackBar(
                        context,
                        '$count e-book yang sudah dibeli dihapus dari keranjang.',
                        backgroundColor: AppColors.nbGreen,
                        icon: Icons.check_circle_outline,
                      );
                    },
                    child: Container(
                      height: 44,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbWhite,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 2,
                      ),
                      child: Text(
                        'HAPUS YANG SUDAH DIBELI',
                        style: AppTheme.labelSm(
                          AppColors.nbBlack,
                          fontSize: 11.5,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spaceMd),
        ],

        const CartDigitalNotice(),
        const SizedBox(height: AppTheme.spaceMd),

        CartBulkSelectionBar(
          totalItems: state.totalItemsCount,
          selectedCount: state.selectedCount,
          isAllSelected: state.isAllSelected,
          onToggleSelectAll: notifier.toggleSelectAll,
          onDeleteSelected: () {
            if (state.selectedCount == 0) {
              _showNeubrutalistSnackBar(
                context,
                'Pilih minimal 1 e-book yang ingin dihapus.',
                backgroundColor: AppColors.nbOrange,
                icon: Icons.info_outline,
              );
              return;
            }
            final removedCount = state.selectedCount;
            notifier.removeSelectedItems();
            _showNeubrutalistSnackBar(
              context,
              '$removedCount e-book terpilih dihapus dari keranjang.',
              backgroundColor: AppColors.nbPink,
              icon: Icons.delete_sweep_outlined,
            );
          },
        ),
        const SizedBox(height: AppTheme.spaceMd),

        for (final item in state.items) ...<Widget>[
          CartItemCard(
            item: item,
            isOwned: ownedBookIds.contains(item.id),
            onToggleSelect: () => notifier.toggleItemSelection(item.id),
            onDelete: () {
              notifier.removeItem(item.id);
              _showNeubrutalistSnackBar(
                context,
                '${item.title} dihapus dari keranjang.',
                backgroundColor: AppColors.nbPink,
                icon: Icons.delete_outline,
              );
            },
            onTapDetail: () => _openBookDetail(context, item.id),
            onReadTap: ownedBookIds.contains(item.id)
                ? () => _openOwnedBookReader(context, item, ownedAccessMap)
                : null,
          ),
          const SizedBox(height: AppTheme.spaceMd),
        ],

        CartSummarySection(
          selectedCount: purchasableSelectedCount,
          formattedSubtotal: formattedPurchasableTotal,
          formattedTotalPayable: formattedPurchasableTotal,
        ),
      ],
    );
  }
}
