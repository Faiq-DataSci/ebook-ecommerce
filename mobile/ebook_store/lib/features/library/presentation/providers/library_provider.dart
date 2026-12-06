import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/dio_client.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../data/datasources/library_remote_datasource.dart';
import '../../data/datasources/reader_local_datasource.dart';
import '../../data/repositories/library_repository_impl.dart';
import '../../domain/entities/ebook_access_entity.dart';
import '../../domain/repositories/library_repository.dart';
import '../../domain/usecases/get_my_library_usecase.dart';
import '../../domain/usecases/get_signed_access_url_usecase.dart';

final readerLocalDataSourceProvider = Provider<ReaderLocalDataSource>((ref) {
  return ReaderLocalDataSourceImpl();
});

enum LibraryStatus { loading, loaded, empty, error }

class LibraryState {
  final LibraryStatus status;
  final List<EbookAccessEntity> items;
  final String? errorMessage;
  final bool isUnauthenticated;

  const LibraryState({
    this.status = LibraryStatus.loading,
    this.items = const <EbookAccessEntity>[],
    this.errorMessage,
    this.isUnauthenticated = false,
  });

  bool get isLoading => status == LibraryStatus.loading;
  bool get isEmpty => status == LibraryStatus.empty;
  bool get hasError => status == LibraryStatus.error;

  LibraryState copyWith({
    LibraryStatus? status,
    List<EbookAccessEntity>? items,
    String? errorMessage,
    bool? isUnauthenticated,
  }) {
    return LibraryState(
      status: status ?? this.status,
      items: items ?? this.items,
      errorMessage: errorMessage,
      isUnauthenticated: isUnauthenticated ?? this.isUnauthenticated,
    );
  }
}

final libraryRemoteDataSourceProvider = Provider<LibraryRemoteDataSource>((
  ref,
) {
  final dio = ref.watch(dioClientProvider);
  return LibraryRemoteDataSourceImpl(dio: dio);
});

final libraryRepositoryProvider = Provider<LibraryRepository>((ref) {
  final dataSource = ref.watch(libraryRemoteDataSourceProvider);
  final localDataSource = ref.watch(readerLocalDataSourceProvider);
  return LibraryRepositoryImpl(
    remoteDataSource: dataSource,
    localDataSource: localDataSource,
  );
});

final getMyLibraryUseCaseProvider = Provider<GetMyLibraryUseCase>((ref) {
  final repository = ref.watch(libraryRepositoryProvider);
  return GetMyLibraryUseCase(repository);
});

final getSignedAccessUrlUseCaseProvider = Provider<GetSignedAccessUrlUseCase>((
  ref,
) {
  final repository = ref.watch(libraryRepositoryProvider);
  return GetSignedAccessUrlUseCase(repository);
});

/// Notifier untuk mengelola koleksi e-book di perpustakaan digital
class LibraryNotifier extends StateNotifier<LibraryState> {
  final GetMyLibraryUseCase getMyLibraryUseCase;

  LibraryNotifier(this.getMyLibraryUseCase, {bool autoLoad = true})
    : super(const LibraryState(status: LibraryStatus.loading)) {
    if (autoLoad) {
      loadLibrary();
    }
  }

  Future<void> loadLibrary() async {
    state = state.copyWith(
      status: LibraryStatus.loading,
      errorMessage: null,
      isUnauthenticated: false,
    );
    try {
      final items = await getMyLibraryUseCase();
      if (!mounted) return;
      if (items.isEmpty) {
        state = state.copyWith(
          status: LibraryStatus.empty,
          items: const <EbookAccessEntity>[],
          isUnauthenticated: false,
        );
      } else {
        state = state.copyWith(
          status: LibraryStatus.loaded,
          items: items,
          isUnauthenticated: false,
        );
      }
    } on UnauthenticatedException catch (e) {
      if (!mounted) return;
      state = state.copyWith(
        status: LibraryStatus.error,
        errorMessage: e.message,
        isUnauthenticated: true,
      );
    } catch (e) {
      if (!mounted) return;
      state = state.copyWith(
        status: LibraryStatus.error,
        errorMessage: e.toString().replaceFirst('Exception: ', ''),
        isUnauthenticated: false,
      );
    }
  }

  Future<void> refresh() async {
    await loadLibrary();
  }

  /// Memperbarui progres membaca (halaman aktif & total halaman) secara langsung
  /// pada rak Pustaka agar persentase & filter status selalu aktif.
  void updateReadingProgress({
    required String ebookId,
    required int currentPage,
    int? totalPages,
  }) {
    if (state.items.isEmpty) return;
    var changed = false;
    final nextItems = state.items.map((item) {
      if (item.ebookId != ebookId) return item;
      final resolvedTotal = (totalPages != null && totalPages > 0)
          ? totalPages
          : item.totalPages;
      final resolvedPage = resolvedTotal > 0
          ? currentPage.clamp(0, resolvedTotal)
          : currentPage;
      if (resolvedPage == item.currentPage &&
          resolvedTotal == item.totalPages) {
        return item;
      }
      changed = true;
      return item.copyWith(
        currentPage: resolvedPage,
        totalPages: resolvedTotal,
      );
    }).toList();

    if (changed) {
      state = state.copyWith(items: nextItems);
    }
  }
}

final libraryProvider = StateNotifierProvider<LibraryNotifier, LibraryState>((
  ref,
) {
  final authUserId = ref.watch(
    authNotifierProvider.select((s) => s.isAuthenticated ? s.user?.id : null),
  );
  final useCase = ref.watch(getMyLibraryUseCaseProvider);
  if (authUserId == null) {
    return LibraryNotifier(useCase, autoLoad: false);
  }
  return LibraryNotifier(useCase);
});

/// Family provider untuk mengecek kepemilikan akses aktif e-book (DuplicateOwnershipGuard).
/// Mengembalikan `false` langsung bila pengguna belum masuk akun.
final userOwnershipProvider = FutureProvider.family<bool, String>((
  ref,
  ebookId,
) async {
  final authUserId = ref.watch(
    authNotifierProvider.select((s) => s.isAuthenticated ? s.user?.id : null),
  );
  if (authUserId == null) {
    return false;
  }
  final repository = ref.watch(libraryRepositoryProvider);
  return repository.checkOwnership(ebookId);
});
