import '../../domain/entities/ebook_access_entity.dart';
import '../../domain/entities/signed_url_entity.dart';
import '../../domain/repositories/library_repository.dart';
import '../datasources/library_remote_datasource.dart';
import '../datasources/reader_local_datasource.dart';

class LibraryRepositoryImpl implements LibraryRepository {
  final LibraryRemoteDataSource remoteDataSource;
  final ReaderLocalDataSource? localDataSource;

  LibraryRepositoryImpl({
    required this.remoteDataSource,
    this.localDataSource,
  });

  @override
  Future<List<EbookAccessEntity>> getMyLibrary() async {
    final items = await remoteDataSource.getMyLibrary();
    final local = localDataSource;
    if (local == null || items.isEmpty) {
      return items;
    }

    return Future.wait(
      items.map((item) async {
        final savedPage = await local.getLastPage(item.ebookId);
        final savedTotalPages = await local.getTotalPages(item.ebookId);

        final resolvedTotalPages =
            (savedTotalPages != null && savedTotalPages > 0)
            ? savedTotalPages
            : item.totalPages;

        final rawCurrentPage = (savedPage != null && savedPage > 0)
            ? savedPage
            : item.currentPage;

        final resolvedCurrentPage = resolvedTotalPages > 0
            ? rawCurrentPage.clamp(0, resolvedTotalPages)
            : rawCurrentPage;

        if (resolvedTotalPages == item.totalPages &&
            resolvedCurrentPage == item.currentPage) {
          return item;
        }

        return item.copyWith(
          totalPages: resolvedTotalPages,
          currentPage: resolvedCurrentPage,
        );
      }),
    );
  }

  @override
  Future<SignedUrlEntity> getSignedAccessUrl(String ebookId) async {
    return remoteDataSource.getSignedAccessUrl(ebookId);
  }

  @override
  Future<bool> checkOwnership(String ebookId) async {
    return remoteDataSource.checkOwnership(ebookId);
  }
}
