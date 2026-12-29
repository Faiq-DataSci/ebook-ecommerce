import 'package:dio/dio.dart';
import '../models/ebook_access_model.dart';
import '../models/signed_url_model.dart';

abstract class LibraryRemoteDataSource {
  Future<List<EbookAccessModel>> getMyLibrary();
  Future<SignedUrlModel> getSignedAccessUrl(String ebookId);
  Future<bool> checkOwnership(String ebookId);
}

/// Remote datasource Perpustakaan Digital & Signed URL PDF Privat.
///
/// Mengambil koleksi e-book yang sudah lunas melalui `GET /api/v1/orders/me?status=PAID`
/// (karena endpoint khusus `/ebooks/my-library` belum tersedia di backend), dan
/// memvalidasi hak akses aktif serta mengambil signed URL sementara melalui
/// `GET /api/v1/ebooks/:id/access-url`.
class LibraryRemoteDataSourceImpl implements LibraryRemoteDataSource {
  final Dio dio;

  LibraryRemoteDataSourceImpl({required this.dio});

  @override
  Future<List<EbookAccessModel>> getMyLibrary() async {
    try {
      const int pageLimit = 50;
      const int maxPages = 20;
      final allRawOrders = <Map<String, dynamic>>[];

      var currentPage = 1;
      var totalPages = 1;

      while (currentPage <= totalPages && currentPage <= maxPages) {
        final response = await dio.get<Map<String, dynamic>>(
          '/orders/me',
          queryParameters: <String, dynamic>{
            'status': 'PAID',
            'page': currentPage,
            'limit': pageLimit,
          },
        );
        final data = response.data?['data'];
        if (data is! List) break;

        allRawOrders.addAll(data.whereType<Map<String, dynamic>>());

        final meta = response.data?['meta'];
        if (meta is Map<String, dynamic>) {
          final parsedTotalPages = (meta['totalPages'] as num?)?.toInt();
          if (parsedTotalPages != null && parsedTotalPages > 0) {
            totalPages = parsedTotalPages;
          } else if (data.length < pageLimit) {
            break;
          }
        } else if (data.length < pageLimit) {
          break;
        }
        currentPage++;
      }

      if (allRawOrders.isEmpty) return <EbookAccessModel>[];

      final seenEbookIds = <String>{};
      final accesses = <EbookAccessModel>[];

      for (final rawOrder in allRawOrders) {
        final orderId = rawOrder['id']?.toString() ?? '';
        final grantedAtStr =
            rawOrder['updatedAt']?.toString() ??
            rawOrder['createdAt']?.toString() ??
            '';
        final grantedAt = DateTime.tryParse(grantedAtStr) ?? DateTime.now();
        final rawItems = rawOrder['items'];
        if (rawItems is! List) continue;

        for (final rawItem in rawItems.whereType<Map<String, dynamic>>()) {
          final ebook = rawItem['ebook'] is Map<String, dynamic>
              ? rawItem['ebook'] as Map<String, dynamic>
              : const <String, dynamic>{};
          final ebookId =
              rawItem['ebookId']?.toString() ?? ebook['id']?.toString() ?? '';
          if (ebookId.isEmpty || !seenEbookIds.add(ebookId)) continue;

          final rawCoverUrl = ebook['coverUrl']?.toString().trim();
          final rawPageCount = (ebook['pageCount'] as num?)?.toInt();

          accesses.add(
            EbookAccessModel(
              id: rawItem['id']?.toString() ?? '$orderId-$ebookId',
              ebookId: ebookId,
              orderId: orderId,
              title: ebook['title']?.toString() ?? 'E-Book',
              author: ebook['author']?.toString() ?? '-',
              coverUrl: (rawCoverUrl != null && rawCoverUrl.isNotEmpty)
                  ? rawCoverUrl
                  : null,
              grantedAt: grantedAt,
              totalPages: (rawPageCount != null && rawPageCount > 0)
                  ? rawPageCount
                  : 0,
              isRevoked: false,
            ),
          );
        }
      }

      // Lengkapi coverUrl / pageCount yang belum tersedia di respons /orders/me
      // dari endpoint detail katalog publik (/ebooks/:id) secara fail-safe.
      return Future.wait(
        accesses.map((item) async {
          final missingCover =
              item.coverUrl == null || item.coverUrl!.trim().isEmpty;
          final missingPages = item.totalPages <= 0;
          if (!missingCover && !missingPages) return item;

          try {
            final detailRes = await dio.get<Map<String, dynamic>>(
              '/ebooks/${item.ebookId}',
            );
            final ebookData = detailRes.data?['data'];
            if (ebookData is Map<String, dynamic>) {
              final detailCover = ebookData['coverUrl']?.toString().trim();
              final detailPages = (ebookData['pageCount'] as num?)?.toInt();
              return item.copyWith(
                coverUrl:
                    missingCover &&
                        detailCover != null &&
                        detailCover.isNotEmpty
                    ? detailCover
                    : item.coverUrl,
                totalPages:
                    missingPages && detailPages != null && detailPages > 0
                    ? detailPages
                    : item.totalPages,
              );
            }
          } catch (_) {
            // Fail-safe: jangan gagalkan daftar pustaka jika detail katalog gagal
          }
          return item;
        }),
      );
    } on DioException catch (e) {
      final serverMessage = _extractServerMessage(e.response?.data);
      if (e.response?.statusCode == 401) {
        throw UnauthenticatedException(
          serverMessage ?? 'Sesi Anda telah berakhir. Silakan masuk kembali.',
        );
      }
      throw Exception(
        serverMessage ?? 'Gagal memuat perpustakaan digital dari server.',
      );
    }
  }

  @override
  Future<SignedUrlModel> getSignedAccessUrl(String ebookId) async {
    try {
      final response = await dio.get<Map<String, dynamic>>(
        '/ebooks/$ebookId/access-url',
      );
      final data = response.data;
      if (data != null && data['data'] is Map<String, dynamic>) {
        return SignedUrlModel.fromJson(data['data'] as Map<String, dynamic>);
      }
      throw Exception('Format respons signed URL tidak valid');
    } on DioException catch (e) {
      final statusCode = e.response?.statusCode;
      final serverMessage = _extractServerMessage(e.response?.data);

      if (statusCode == 401) {
        throw UnauthenticatedException(
          serverMessage ?? 'Sesi Anda telah berakhir. Silakan masuk kembali.',
        );
      }
      if (statusCode == 403) {
        throw EbookAccessDeniedException(
          serverMessage ??
              'Anda tidak memiliki akses aktif untuk e-book ini atau hak akses telah dicabut.',
        );
      }
      if (statusCode == 500) {
        throw SignedUrlGenerationFailedException(
          serverMessage ?? 'Gagal menyiapkan akses baca e-book sementara.',
        );
      }
      throw Exception(
        serverMessage ?? 'Gagal mendapatkan tautan akses baca e-book',
      );
    }
  }

  @override
  Future<bool> checkOwnership(String ebookId) async {
    try {
      final library = await getMyLibrary();
      return library.any((item) => item.ebookId == ebookId && item.isActive);
    } catch (_) {
      return false;
    }
  }

  String? _extractServerMessage(dynamic data) {
    if (data is Map<String, dynamic>) {
      final error = data['error'];
      if (error is Map<String, dynamic> && error['message'] != null) {
        final msg = error['message'].toString().trim();
        if (msg.isNotEmpty) return msg;
      }
      if (data['message'] != null) {
        final msg = data['message'].toString().trim();
        if (msg.isNotEmpty) return msg;
      }
    }
    return null;
  }
}

class UnauthenticatedException implements Exception {
  final String message;
  UnauthenticatedException(this.message);

  @override
  String toString() => message;
}

class EbookAccessDeniedException implements Exception {
  final String message;
  EbookAccessDeniedException(this.message);

  @override
  String toString() => message;
}

class SignedUrlGenerationFailedException implements Exception {
  final String message;
  SignedUrlGenerationFailedException(this.message);

  @override
  String toString() => message;
}
