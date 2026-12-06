import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/rupiah_formatter.dart';
import '../../../catalog/domain/entities/catalog_ebook.dart';
import '../../data/datasources/cart_local_datasource.dart';
import '../../domain/entities/cart_failure.dart';
import '../../domain/entities/cart_item.dart';

enum CartStatus { loading, loaded, empty, error }

class CartState {
  final CartStatus status;
  final List<CartItem> items;
  final String? errorMessage;

  const CartState({
    this.status = CartStatus.empty,
    this.items = const <CartItem>[],
    this.errorMessage,
  });

  int get totalItemsCount => items.length;

  List<CartItem> get selectedItems =>
      items.where((item) => item.isSelected).toList();

  int get selectedCount => selectedItems.length;

  bool get isAllSelected =>
      items.isNotEmpty && items.every((item) => item.isSelected);

  int get subtotalPrice =>
      selectedItems.fold<int>(0, (sum, item) => sum + item.price);

  int get totalPayable => subtotalPrice;

  String get formattedSubtotal => formatRupiah(subtotalPrice);

  String get formattedTotalPayable => formatRupiah(totalPayable);

  CartState copyWith({
    CartStatus? status,
    List<CartItem>? items,
    String? errorMessage,
    bool clearErrorMessage = false,
  }) {
    return CartState(
      status: status ?? this.status,
      items: items ?? this.items,
      errorMessage: clearErrorMessage
          ? null
          : (errorMessage ?? this.errorMessage),
    );
  }
}

class CartNotifier extends StateNotifier<CartState> {
  final CartLocalDataSource? localDataSource;

  CartNotifier({this.localDataSource, bool autoLoad = true})
    : super(const CartState()) {
    if (autoLoad) {
      loadCart();
    }
  }

  void _persistCart() {
    localDataSource?.saveCartItems(state.items);
  }

  Future<void> loadCart() async {
    state = state.copyWith(status: CartStatus.loading, clearErrorMessage: true);

    try {
      final savedItems = localDataSource != null
          ? (await localDataSource!.getCartItems()) ?? const <CartItem>[]
          : state.items;

      if (!mounted) return;
      state = state.copyWith(
        status: savedItems.isEmpty ? CartStatus.empty : CartStatus.loaded,
        items: savedItems,
        clearErrorMessage: true,
      );
    } on CartFailure catch (e) {
      if (!mounted) return;
      state = state.copyWith(status: CartStatus.error, errorMessage: e.message);
    } catch (_) {
      if (!mounted) return;
      state = state.copyWith(
        status: CartStatus.error,
        errorMessage: 'Gagal memuat keranjang belanja. Silakan coba lagi.',
      );
    }
  }

  void toggleSelectAll() {
    if (state.items.isEmpty) return;
    final targetSelected = !state.isAllSelected;
    final updated = state.items
        .map((item) => item.copyWith(isSelected: targetSelected))
        .toList();
    state = state.copyWith(items: updated);
    _persistCart();
  }

  void toggleItemSelection(String itemId) {
    final updated = state.items.map((item) {
      if (item.id == itemId) {
        return item.copyWith(isSelected: !item.isSelected);
      }
      return item;
    }).toList();
    state = state.copyWith(items: updated);
    _persistCart();
  }

  void removeItem(String itemId) {
    final updated = state.items.where((item) => item.id != itemId).toList();
    state = state.copyWith(
      items: updated,
      status: updated.isEmpty ? CartStatus.empty : CartStatus.loaded,
    );
    _persistCart();
  }

  void removeItemsByIds(Iterable<String> itemIds) {
    final idSet = itemIds.toSet();
    if (idSet.isEmpty) return;
    final updated = state.items
        .where((item) => !idSet.contains(item.id))
        .toList();
    state = state.copyWith(
      items: updated,
      status: updated.isEmpty ? CartStatus.empty : CartStatus.loaded,
    );
    _persistCart();
  }

  void removeSelectedItems() {
    final updated = state.items.where((item) => !item.isSelected).toList();
    state = state.copyWith(
      items: updated,
      status: updated.isEmpty ? CartStatus.empty : CartStatus.loaded,
    );
    _persistCart();
  }

  void clearCart() {
    state = state.copyWith(items: const <CartItem>[], status: CartStatus.empty);
    localDataSource?.clearCart();
  }

  void addItem(CartItem item) {
    final existingIndex = state.items.indexWhere((i) => i.id == item.id);
    if (existingIndex >= 0) {
      final updated = List<CartItem>.from(state.items);
      updated[existingIndex] = updated[existingIndex].copyWith(
        isSelected: true,
      );
      state = state.copyWith(items: updated, status: CartStatus.loaded);
      _persistCart();
      return;
    }

    final updated = List<CartItem>.from(state.items)..add(item);
    state = state.copyWith(items: updated, status: CartStatus.loaded);
    _persistCart();
  }

  void addCatalogEbook(CatalogEbook ebook) {
    addItem(
      CartItem(
        id: ebook.id,
        title: ebook.title,
        author: ebook.author,
        pageCount: ebook.pageCount ?? 0,
        category: ebook.categoryName ?? 'Umum',
        coverUrl: ebook.coverUrl,
        price: ebook.price,
        ratingAvg: ebook.ratingAvg,
        isSelected: true,
      ),
    );
  }

  Future<void> retryLoad() async {
    await loadCart();
  }
}

final cartLocalDataSourceProvider = Provider<CartLocalDataSource>((ref) {
  return CartLocalDataSourceImpl();
});

final cartProvider = StateNotifierProvider<CartNotifier, CartState>((ref) {
  final localDs = ref.watch(cartLocalDataSourceProvider);
  return CartNotifier(localDataSource: localDs);
});
