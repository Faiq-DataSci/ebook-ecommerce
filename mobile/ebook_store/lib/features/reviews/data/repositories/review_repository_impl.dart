import '../../domain/entities/ebook_review.dart';
import '../../domain/repositories/review_repository.dart';
import '../datasources/review_remote_datasource.dart';

class ReviewRepositoryImpl implements ReviewRepository {
  final ReviewRemoteDataSource remoteDataSource;

  const ReviewRepositoryImpl({required this.remoteDataSource});

  @override
  Future<EbookReviewsData> getEbookReviews(String ebookId) {
    return remoteDataSource.getEbookReviews(ebookId);
  }

  @override
  Future<UpsertReviewResult> upsertReview({
    required String ebookId,
    required int rating,
    required String title,
    required String comment,
  }) {
    return remoteDataSource.upsertReview(
      ebookId: ebookId,
      rating: rating,
      title: title,
      comment: comment,
    );
  }

  @override
  Future<DeleteReviewResult> deleteMyReview(String ebookId) {
    return remoteDataSource.deleteMyReview(ebookId);
  }
}
