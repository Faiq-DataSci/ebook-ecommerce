import '../../domain/models/ebook.dart';

/// DTO untuk daftar e-book rekomendasi terbaik yang diambil dari backend
/// (`GET /api/v1/recommendations/saw`).
/// Skor dan matriks internal tidak ditampilkan kepada pengunjung.
class RecommendedEbookModel {
  final int rank;
  final String ebookId;
  final String title;
  final String author;
  final int price;
  final String? coverUrl;
  final String? categoryId;
  final String categoryName;
  final double ratingAvg;
  final int salesCount;
  final int? publishedYear;

  const RecommendedEbookModel({
    required this.rank,
    required this.ebookId,
    required this.title,
    required this.author,
    required this.price,
    this.coverUrl,
    this.categoryId,
    required this.categoryName,
    this.ratingAvg = 0.0,
    this.salesCount = 0,
    this.publishedYear,
  });

  factory RecommendedEbookModel.fromJson(Map<String, dynamic> json) {
    final rankVal = json['rank'];
    final parsedRank = rankVal is int
        ? rankVal
        : int.tryParse(rankVal?.toString() ?? '1') ?? 1;

    final rawPrice = json['price'];
    final int parsedPrice;
    if (rawPrice is num) {
      parsedPrice = rawPrice.round();
    } else {
      parsedPrice = double.tryParse(rawPrice?.toString() ?? '')?.round() ?? 0;
    }

    String? catId = json['categoryId']?.toString();
    String catName = 'Umum';
    if (json['category'] is Map) {
      final catMap = json['category'] as Map<String, dynamic>;
      catId ??= catMap['id']?.toString();
      final mapName = catMap['name']?.toString().trim();
      if (mapName != null && mapName.isNotEmpty) {
        catName = mapName;
      }
    } else if (json['categoryName'] is String &&
        (json['categoryName'] as String).trim().isNotEmpty) {
      catName = (json['categoryName'] as String).trim();
    }

    final yearVal = json['publishedYear'];
    final parsedYear = yearVal is int
        ? yearVal
        : int.tryParse(yearVal?.toString() ?? '');

    final rawValues = json['rawValues'] is Map
        ? Map<String, dynamic>.from(json['rawValues'] as Map)
        : const <String, dynamic>{};

    final ratingVal =
        json['ratingAvg'] ?? rawValues['ratingAvg'] ?? rawValues['C2'];
    final parsedRating = ratingVal is num
        ? ratingVal.toDouble()
        : double.tryParse(ratingVal?.toString() ?? '') ?? 0.0;

    final salesVal =
        json['salesCount'] ?? rawValues['salesCount'] ?? rawValues['C3'];
    final parsedSales = salesVal is num
        ? salesVal.toInt()
        : int.tryParse(salesVal?.toString() ?? '') ?? 0;

    return RecommendedEbookModel(
      rank: parsedRank,
      ebookId: json['ebookId']?.toString() ?? json['id']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      author: (json['author']?.toString().trim().isNotEmpty ?? false)
          ? json['author'].toString().trim()
          : 'Penulis BUKUKITA',
      price: parsedPrice,
      coverUrl: json['coverUrl'] as String?,
      categoryId: catId,
      categoryName: catName,
      ratingAvg: parsedRating,
      salesCount: parsedSales,
      publishedYear: parsedYear,
    );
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

  Ebook toEbook() {
    return Ebook(
      id: ebookId,
      title: title,
      author: author,
      categoryId: categoryId,
      category: categoryName,
      badgeLabel: categoryName.toUpperCase(),
      coverAsset: coverUrl ?? '',
      price: price,
      rating: ratingAvg,
      salesCount: salesCount,
      publishedYear: publishedYear,
    );
  }
}
