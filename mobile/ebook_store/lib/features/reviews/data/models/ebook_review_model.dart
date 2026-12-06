import '../../domain/entities/ebook_review.dart';

class ReviewDistributionRowModel extends ReviewDistributionRow {
  const ReviewDistributionRowModel({
    required super.star,
    required super.count,
    required super.percent,
  });

  factory ReviewDistributionRowModel.fromJson(Map<String, dynamic> json) {
    return ReviewDistributionRowModel(
      star: (json['star'] as num?)?.toInt() ?? 0,
      count: (json['count'] as num?)?.toInt() ?? 0,
      percent: (json['percent'] as num?)?.toInt() ?? 0,
    );
  }
}

class EbookReviewSummaryModel extends EbookReviewSummary {
  const EbookReviewSummaryModel({
    required super.averageRating,
    required super.totalReviews,
    required super.distribution,
  });

  factory EbookReviewSummaryModel.fromJson(Map<String, dynamic> json) {
    final avgRaw = json['averageRating'];
    final avg = avgRaw is num
        ? avgRaw.toDouble()
        : double.tryParse(avgRaw?.toString() ?? '') ?? 0.0;
    final total = (json['totalReviews'] as num?)?.toInt() ?? 0;

    final rawDist = json['distribution'];
    final distMap = <int, ReviewDistributionRow>{};
    if (rawDist is List) {
      for (final item in rawDist.whereType<Map<String, dynamic>>()) {
        final row = ReviewDistributionRowModel.fromJson(item);
        if (row.star >= 1 && row.star <= 5) {
          distMap[row.star] = row;
        }
      }
    }

    final normalized = <ReviewDistributionRow>[
      for (int star = 5; star >= 1; star--)
        distMap[star] ?? ReviewDistributionRow(star: star, count: 0, percent: 0),
    ];

    return EbookReviewSummaryModel(
      averageRating: avg,
      totalReviews: total,
      distribution: normalized,
    );
  }
}

class EbookReviewModel extends EbookReview {
  const EbookReviewModel({
    required super.id,
    required super.ebookId,
    required super.userId,
    required super.reviewerName,
    required super.rating,
    required super.title,
    required super.comment,
    required super.isVerifiedPurchase,
    required super.createdAt,
    required super.updatedAt,
  });

  factory EbookReviewModel.fromJson(Map<String, dynamic> json) {
    final created =
        DateTime.tryParse(json['createdAt']?.toString() ?? '') ?? DateTime.now();
    final updated =
        DateTime.tryParse(json['updatedAt']?.toString() ?? '') ?? created;
    final rawName = json['reviewerName']?.toString().trim() ?? '';

    return EbookReviewModel(
      id: json['id']?.toString() ?? '',
      ebookId: json['ebookId']?.toString() ?? '',
      userId: json['userId']?.toString() ?? '',
      reviewerName: rawName.isNotEmpty ? rawName : 'Pelanggan',
      rating: ((json['rating'] as num?)?.toInt() ?? 5).clamp(1, 5),
      title: json['title']?.toString() ?? '',
      comment: json['comment']?.toString() ?? '',
      isVerifiedPurchase: json['isVerifiedPurchase'] == true,
      createdAt: created,
      updatedAt: updated,
    );
  }
}
