import '../entities/ebook_review.dart';

abstract class ReviewRepository {
  Future<EbookReviewsData> getEbookReviews(String ebookId);

  Future<UpsertReviewResult> upsertReview({
    required String ebookId,
    required int rating,
    required String title,
    required String comment,
  });

  Future<DeleteReviewResult> deleteMyReview(String ebookId);
}
