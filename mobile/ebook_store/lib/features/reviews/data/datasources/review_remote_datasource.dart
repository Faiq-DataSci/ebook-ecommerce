import 'package:dio/dio.dart';
import '../../domain/entities/ebook_review.dart';
import '../models/ebook_review_model.dart';

abstract class ReviewRemoteDataSource {
  Future<EbookReviewsData> getEbookReviews(String ebookId);

  Future<UpsertReviewResult> upsertReview({
    required String ebookId,
    required int rating,
    required String title,
    required String comment,
  });

  Future<DeleteReviewResult> deleteMyReview(String ebookId);
}

/// Remote datasource Rating & Ulasan E-Book.
/// Terhubung ke endpoint backend yang sama dengan `pengunjung-web`:
/// - `GET /api/v1/ebooks/:id/reviews`
/// - `POST /api/v1/ebooks/:id/reviews`
/// - `DELETE /api/v1/ebooks/:id/reviews/me`
class ReviewRemoteDataSourceImpl implements ReviewRemoteDataSource {
  final Dio dio;

  const ReviewRemoteDataSourceImpl({required this.dio});

  @override
  Future<EbookReviewsData> getEbookReviews(String ebookId) async {
    try {
      final response = await dio.get<Map<String, dynamic>>(
        '/ebooks/$ebookId/reviews',
      );
      final data = response.data?['data'];
      if (data is Map<String, dynamic>) {
        final rawSummary = data['summary'];
        final summary = rawSummary is Map<String, dynamic>
            ? EbookReviewSummaryModel.fromJson(rawSummary)
            : EbookReviewSummary.empty;
        final rawItems = data['items'];
        final items = rawItems is List
            ? rawItems
                  .whereType<Map<String, dynamic>>()
                  .map(EbookReviewModel.fromJson)
                  .toList()
            : <EbookReview>[];
        return EbookReviewsData(summary: summary, items: items);
      }
      throw const ReviewFailure(
        message: 'Format respons ulasan dari server tidak dikenali.',
      );
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Gagal memuat rating dan ulasan pembaca.');
    } catch (e) {
      if (e is ReviewFailure) rethrow;
      throw const ReviewFailure(
        message: 'Gagal memuat rating dan ulasan pembaca.',
      );
    }
  }

  @override
  Future<UpsertReviewResult> upsertReview({
    required String ebookId,
    required int rating,
    required String title,
    required String comment,
  }) async {
    try {
      final response = await dio.post<Map<String, dynamic>>(
        '/ebooks/$ebookId/reviews',
        data: <String, dynamic>{
          'rating': rating,
          'title': title.trim(),
          'comment': comment.trim(),
        },
      );
      final body = response.data;
      final data = body?['data'];
      final meta = body?['meta'];
      if (data is Map<String, dynamic> &&
          data['review'] is Map<String, dynamic> &&
          data['summary'] is Map<String, dynamic>) {
        final review = EbookReviewModel.fromJson(
          data['review'] as Map<String, dynamic>,
        );
        final summary = EbookReviewSummaryModel.fromJson(
          data['summary'] as Map<String, dynamic>,
        );
        final isUpdated =
            meta is Map<String, dynamic> && meta['isUpdated'] == true;
        return UpsertReviewResult(
          review: review,
          summary: summary,
          isUpdated: isUpdated,
        );
      }
      throw const ReviewFailure(
        message: 'Format respons penyimpanan ulasan tidak dikenali.',
      );
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Gagal menyimpan rating dan ulasan Anda.');
    } catch (e) {
      if (e is ReviewFailure) rethrow;
      throw const ReviewFailure(
        message: 'Gagal menyimpan rating dan ulasan Anda.',
      );
    }
  }

  @override
  Future<DeleteReviewResult> deleteMyReview(String ebookId) async {
    try {
      final response = await dio.delete<Map<String, dynamic>>(
        '/ebooks/$ebookId/reviews/me',
      );
      final data = response.data?['data'];
      if (data is Map<String, dynamic> &&
          data['summary'] is Map<String, dynamic>) {
        return DeleteReviewResult(
          deletedReviewId: data['deletedReviewId']?.toString() ?? '',
          summary: EbookReviewSummaryModel.fromJson(
            data['summary'] as Map<String, dynamic>,
          ),
        );
      }
      throw const ReviewFailure(
        message: 'Format respons penghapusan ulasan tidak dikenali.',
      );
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Gagal menghapus ulasan Anda.');
    } catch (e) {
      if (e is ReviewFailure) rethrow;
      throw const ReviewFailure(message: 'Gagal menghapus ulasan Anda.');
    }
  }

  ReviewFailure _mapError(DioException e, {required String fallback}) {
    if (e.type == DioExceptionType.connectionError ||
        e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.receiveTimeout ||
        e.type == DioExceptionType.sendTimeout) {
      return ReviewFailure.network();
    }

    final statusCode = e.response?.statusCode;
    final body = e.response?.data;
    String? serverMsg;
    if (body is Map<String, dynamic>) {
      final error = body['error'];
      if (error is Map<String, dynamic>) {
        final details = error['details'];
        if (details is List && details.isNotEmpty) {
          final first = details.first;
          if (first is Map<String, dynamic> && first['message'] != null) {
            serverMsg = first['message'].toString();
          }
        }
        serverMsg ??= error['message']?.toString();
      }
      serverMsg ??= body['message']?.toString();
    }

    if (statusCode == 401) {
      return ReviewFailure.unauthenticated(serverMsg);
    }
    return ReviewFailure(
      message: serverMsg ?? fallback,
      statusCode: statusCode,
    );
  }
}
