import 'package:dio/dio.dart';
import '../models/recommended_ebook_model.dart';

abstract class RecommendationRemoteDataSource {
  Future<List<RecommendedEbookModel>> getBestRecommendations({
    String? categoryId,
    int limit = 10,
  });
}

class RecommendationRemoteDataSourceImpl
    implements RecommendationRemoteDataSource {
  final Dio dio;

  RecommendationRemoteDataSourceImpl({required this.dio});

  @override
  Future<List<RecommendedEbookModel>> getBestRecommendations({
    String? categoryId,
    int limit = 10,
  }) async {
    try {
      final queryParams = <String, dynamic>{'limit': limit};
      if (categoryId != null &&
          categoryId.isNotEmpty &&
          categoryId != 'semua') {
        queryParams['categoryId'] = categoryId;
      }

      final response = await dio.get(
        '/recommendations/saw',
        queryParameters: queryParams,
      );

      if (response.statusCode == 200 && response.data != null) {
        final dynamic rawData = response.data['data'];
        if (rawData is List) {
          return rawData
              .whereType<Map<String, dynamic>>()
              .map(RecommendedEbookModel.fromJson)
              .toList();
        }
      }
      return const <RecommendedEbookModel>[];
    } on DioException {
      rethrow;
    } catch (e) {
      throw Exception('Gagal memuat rekomendasi e-book terbaik: $e');
    }
  }
}
