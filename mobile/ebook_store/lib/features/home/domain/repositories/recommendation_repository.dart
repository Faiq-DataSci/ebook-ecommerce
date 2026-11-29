import '../../data/models/recommended_ebook_model.dart';
import '../models/ebook.dart';

abstract class RecommendationRepository {
  Future<Ebook?> getFeaturedBestEbook({String? categoryId});

  Future<List<RecommendedEbookModel>> getBestRecommendations({
    String? categoryId,
    int limit = 10,
  });
}
