import '../../domain/models/ebook.dart';
import '../../domain/repositories/recommendation_repository.dart';
import '../datasources/recommendation_remote_datasource.dart';
import '../models/recommended_ebook_model.dart';

class RecommendationRepositoryImpl implements RecommendationRepository {
  final RecommendationRemoteDataSource remoteDataSource;

  RecommendationRepositoryImpl({required this.remoteDataSource});

  @override
  Future<Ebook?> getFeaturedBestEbook({String? categoryId}) async {
    final items = await remoteDataSource.getBestRecommendations(
      categoryId: categoryId,
      limit: 1,
    );
    if (items.isEmpty) return null;
    return items.first.toEbook();
  }

  @override
  Future<List<RecommendedEbookModel>> getBestRecommendations({
    String? categoryId,
    int limit = 10,
  }) {
    return remoteDataSource.getBestRecommendations(
      categoryId: categoryId,
      limit: limit,
    );
  }
}
