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
      final response = await dio.get<Map<String, dynamic>>(
        '/orders/me',
        queryParameters: const <String, dynamic>{
          'status': 'PAID',
          'page': 1,
          'limit': 50,
        },
      );
      final data = response.data?['data'];
      if (data is! List) return <EbookAccessModel>[];

      final seenEbookIds = <String>{};
      final accesses = <EbookAccessModel>[];

      for (final rawOrder in data.whereType<Map<String, dynamic>>()) {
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

          accesses.add(
            EbookAccessModel(
              id: rawItem['id']?.toString() ?? '$orderId-$ebookId',
              ebookId: ebookId,
              orderId: orderId,
              title: ebook['title']?.toString() ?? 'E-Book',
              author: ebook['author']?.toString() ?? '-',
              coverUrl: ebook['coverUrl']?.toString(),
              grantedAt: grantedAt,
              totalPages: (ebook['pageCount'] as num?)?.toInt() ?? 1,
              isRevoked: false,
            ),
          );
        }
      }

      return accesses;
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) {
        throw UnauthenticatedException(
          'Sesi Anda telah berakhir. Silakan masuk kembali.',
        );
      }
      throw Exception(
        e.response?.data?['message']?.toString() ??
            'Gagal memuat perpustakaan digital dari server.',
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
      final serverMessage = e.response?.data?['message']?.toString();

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
