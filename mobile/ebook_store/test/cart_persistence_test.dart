import 'package:flutter_test/flutter_test.dart';
import 'package:ebook_store/features/cart/data/datasources/cart_local_datasource.dart';
import 'package:ebook_store/features/cart/domain/entities/cart_item.dart';
import 'package:ebook_store/features/cart/presentation/providers/cart_provider.dart';

class FakeCartLocalDataSource implements CartLocalDataSource {
  List<CartItem>? storedItems;

  @override
  Future<void> clearCart() async {
    storedItems = <CartItem>[];
  }

  @override
  Future<List<CartItem>?> getCartItems() async => storedItems;

  @override
  Future<void> saveCartItems(List<CartItem> items) async {
    storedItems = List<CartItem>.from(items);
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const sampleItem1 = CartItem(
    id: 'eb-cart-persist-001',
    title: 'Clean Architecture with Flutter',
    author: 'Uncle Bob',
    pageCount: 380,
    category: 'Teknologi',
    price: 135000,
    isSelected: true,
  );

  const sampleItem2 = CartItem(
    id: 'eb-cart-persist-002',
    title: 'Microservices & Distributed Systems',
    author: 'Martin Fowler',
    pageCount: 450,
    category: 'Teknologi',
    price: 175000,
    isSelected: false,
  );

  group('Persistensi Keranjang Belanja Tests', () {
    test('1. Serialisasi dan deserialisasi CartItem JSON akurat', () {
      final json = sampleItem1.toJson();
      expect(json['id'], 'eb-cart-persist-001');
      expect(json['title'], 'Clean Architecture with Flutter');
      expect(json['price'], 135000);
      expect(json['isSelected'], isTrue);

      final deserialized = CartItem.fromJson(json);
      expect(deserialized.id, sampleItem1.id);
      expect(deserialized.title, sampleItem1.title);
      expect(deserialized.author, sampleItem1.author);
      expect(deserialized.price, sampleItem1.price);
      expect(deserialized.isSelected, sampleItem1.isSelected);
    });

    test(
      '2. CartNotifier memulihkan item tersimpan dari local storage saat inisialisasi',
      () async {
        final fakeLocal = FakeCartLocalDataSource();
        fakeLocal.storedItems = [sampleItem1, sampleItem2];

        final notifier = CartNotifier(
          localDataSource: fakeLocal,
          autoLoad: false,
        );

        await notifier.loadCart();

        expect(notifier.state.items.length, 2);
        expect(notifier.state.items.first.id, 'eb-cart-persist-001');
        expect(notifier.state.items.last.id, 'eb-cart-persist-002');
        expect(notifier.state.status, CartStatus.loaded);
      },
    );

    test(
      '3. Mutasi cart (addItem, toggleSelection, removeItem, clearCart) otomatis tersinkron ke local storage',
      () async {
        final fakeLocal = FakeCartLocalDataSource();
        final notifier = CartNotifier(
          localDataSource: fakeLocal,
          autoLoad: false,
        );

        notifier.clearCart();
        expect(fakeLocal.storedItems, isEmpty);

        notifier.addItem(sampleItem1);
        expect(notifier.state.items.length, 1);
        expect(fakeLocal.storedItems?.length, 1);
        expect(fakeLocal.storedItems?.first.id, 'eb-cart-persist-001');

        notifier.addItem(sampleItem2);
        expect(notifier.state.items.length, 2);
        expect(fakeLocal.storedItems?.length, 2);

        notifier.toggleItemSelection('eb-cart-persist-001');
        expect(notifier.state.items.first.isSelected, isFalse);
        expect(fakeLocal.storedItems?.first.isSelected, isFalse);

        notifier.removeItem('eb-cart-persist-002');
        expect(notifier.state.items.length, 1);
        expect(fakeLocal.storedItems?.length, 1);

        notifier.clearCart();
        expect(notifier.state.items, isEmpty);
        expect(fakeLocal.storedItems, isEmpty);
      },
    );
  });
}
