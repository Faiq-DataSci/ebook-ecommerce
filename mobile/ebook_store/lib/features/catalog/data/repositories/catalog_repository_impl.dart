import '../../domain/entities/catalog_category.dart';
import '../../domain/entities/catalog_ebook.dart';
import '../../domain/entities/catalog_filter.dart';
import '../../domain/entities/catalog_page.dart';
import '../../domain/repositories/catalog_repository.dart';
import '../datasources/catalog_remote_datasource.dart';

/// Implementasi repositori katalog yang selalu terhubung ke backend REST API.
class CatalogRepositoryImpl implements CatalogRepository {
  final CatalogRemoteDataSource remoteDataSource;

  const CatalogRepositoryImpl({required this.remoteDataSource});

  @override
  Future<List<CatalogCategory>> getCategories() {
    return remoteDataSource.getCategories();
  }

  @override
  Future<CatalogPage> getEbooks({
    required CatalogFilter filter,
    int page = 1,
    int limit = 20,
  }) {
    return remoteDataSource.getEbooks(filter: filter, page: page, limit: limit);
  }

  @override
  Future<CatalogEbook> getEbookById(String id) {
    return remoteDataSource.getEbookById(id);
  }
}
