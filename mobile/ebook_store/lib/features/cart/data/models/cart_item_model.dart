import '../../domain/entities/cart_item.dart';

class CartItemModel extends CartItem {
  const CartItemModel({
    required super.id,
    required super.title,
    required super.author,
    super.pageCount = 0,
    required super.category,
    super.formatLabel = 'PDF',
    super.licenseLabel = '1 Lisensi Digital',
    super.coverUrl,
    required super.price,
    super.originalPrice,
    super.ratingAvg = 0.0,
    super.isSelected = true,
  });

  factory CartItemModel.fromJson(Map<String, dynamic> json) {
    final rawPrice = json['price'];
    final parsedPrice = rawPrice is num
        ? rawPrice.round()
        : double.tryParse(rawPrice?.toString() ?? '')?.round() ?? 0;

    final rawCategory = json['category'];
    final parsedCategory = rawCategory is Map<String, dynamic>
        ? (rawCategory['name']?.toString() ?? 'Umum')
        : (rawCategory?.toString() ?? 'Umum');

    final rawRating = json['ratingAvg'];
    final parsedRating = rawRating is num
        ? rawRating.toDouble()
        : double.tryParse(rawRating?.toString() ?? '') ?? 0.0;

    return CartItemModel(
      id: (json['ebookId'] ?? json['id'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      author: (json['author'] ?? '-').toString(),
      pageCount: (json['pageCount'] as num?)?.toInt() ?? 0,
      category: parsedCategory,
      formatLabel: (json['formatLabel'] ?? 'PDF').toString(),
      licenseLabel: (json['licenseLabel'] ?? '1 Lisensi Digital').toString(),
      coverUrl: json['coverUrl']?.toString(),
      price: parsedPrice,
      originalPrice: (json['originalPrice'] as num?)?.toInt(),
      ratingAvg: parsedRating,
      isSelected: json['isSelected'] != false,
    );
  }
}
