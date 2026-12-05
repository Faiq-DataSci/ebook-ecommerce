/// E-book model adapted to `Beranda Mobile (Neubrutalism)`.
class Ebook {
  final String id;
  final String title;
  final String author;
  final String? categoryId;
  final String category;
  final String badgeLabel;
  final String coverAsset;
  final int price;
  final double rating;
  final int salesCount;
  final int? pageCount;
  final int? publishedYear;
  final String? description;

  const Ebook({
    required this.id,
    required this.title,
    required this.author,
    this.categoryId,
    required this.category,
    required this.badgeLabel,
    required this.coverAsset,
    required this.price,
    required this.rating,
    this.salesCount = 0,
    this.pageCount,
    this.publishedYear,
    this.description,
  });

  String get coverAssetKey => coverAsset;

  String get badgeColorKey {
    final upper = badgeLabel.toUpperCase();
    if (upper.contains('DESAIN')) {
      return 'green';
    }
    return 'blue';
  }

  String get formattedPrice {
    final digits = price.toString();
    final buffer = StringBuffer();
    for (int i = 0; i < digits.length; i++) {
      final reverseIndex = digits.length - i;
      buffer.write(digits[i]);
      if (reverseIndex > 1 && reverseIndex % 3 == 1) {
        buffer.write('.');
      }
    }
    return 'Rp ${buffer.toString()}';
  }
}
