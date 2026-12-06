import 'package:flutter/foundation.dart';

@immutable
class ReviewDistributionRow {
  final int star;
  final int count;
  final int percent;

  const ReviewDistributionRow({
    required this.star,
    required this.count,
    required this.percent,
  });
}

@immutable
class EbookReviewSummary {
  final double averageRating;
  final int totalReviews;
  final List<ReviewDistributionRow> distribution;

  const EbookReviewSummary({
    required this.averageRating,
    required this.totalReviews,
    required this.distribution,
  });

  static const EbookReviewSummary empty = EbookReviewSummary(
    averageRating: 0,
    totalReviews: 0,
    distribution: <ReviewDistributionRow>[
      ReviewDistributionRow(star: 5, count: 0, percent: 0),
      ReviewDistributionRow(star: 4, count: 0, percent: 0),
      ReviewDistributionRow(star: 3, count: 0, percent: 0),
      ReviewDistributionRow(star: 2, count: 0, percent: 0),
      ReviewDistributionRow(star: 1, count: 0, percent: 0),
    ],
  );
}

@immutable
class EbookReview {
  final String id;
  final String ebookId;
  final String userId;
  final String reviewerName;
  final int rating;
  final String title;
  final String comment;
  final bool isVerifiedPurchase;
  final DateTime createdAt;
  final DateTime updatedAt;

  const EbookReview({
    required this.id,
    required this.ebookId,
    required this.userId,
    required this.reviewerName,
    required this.rating,
    required this.title,
    required this.comment,
    required this.isVerifiedPurchase,
    required this.createdAt,
    required this.updatedAt,
  });

  String get reviewerRole => isVerifiedPurchase
      ? 'Pembeli E-Book Terverifikasi'
      : 'Pelanggan Terdaftar';

  bool get wasEdited =>
      updatedAt.difference(createdAt).inMilliseconds.abs() > 1000;
}

@immutable
class EbookReviewsData {
  final EbookReviewSummary summary;
  final List<EbookReview> items;

  const EbookReviewsData({required this.summary, required this.items});
}

@immutable
class UpsertReviewResult {
  final EbookReview review;
  final EbookReviewSummary summary;
  final bool isUpdated;

  const UpsertReviewResult({
    required this.review,
    required this.summary,
    required this.isUpdated,
  });
}

@immutable
class DeleteReviewResult {
  final String deletedReviewId;
  final EbookReviewSummary summary;

  const DeleteReviewResult({
    required this.deletedReviewId,
    required this.summary,
  });
}

class ReviewFailure implements Exception {
  final String message;
  final int? statusCode;
  final bool isUnauthenticated;

  const ReviewFailure({
    required this.message,
    this.statusCode,
    this.isUnauthenticated = false,
  });

  factory ReviewFailure.unauthenticated([String? message]) => ReviewFailure(
    message:
        message ??
        'Sesi masuk Anda telah berakhir. Silakan masuk kembali untuk mengirim ulasan.',
    statusCode: 401,
    isUnauthenticated: true,
  );

  factory ReviewFailure.network([String? message]) => ReviewFailure(
    message:
        message ??
        'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
  );

  @override
  String toString() => message;
}
