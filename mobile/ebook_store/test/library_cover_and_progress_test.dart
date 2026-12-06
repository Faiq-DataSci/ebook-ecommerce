import 'package:dio/dio.dart';
import 'package:ebook_store/core/network/dio_client.dart';
import 'package:ebook_store/core/widgets/storefront_book_cover.dart';
import 'package:ebook_store/features/library/data/datasources/library_remote_datasource.dart';
import 'package:ebook_store/features/library/data/datasources/reader_local_datasource.dart';
import 'package:ebook_store/features/library/data/models/ebook_access_model.dart';
import 'package:ebook_store/features/library/data/models/signed_url_model.dart';
import 'package:ebook_store/features/library/presentation/pages/library_screen.dart';
import 'package:ebook_store/features/library/presentation/providers/library_provider.dart';
import 'package:ebook_store/features/library/presentation/providers/reader_provider.dart';
import 'package:ebook_store/features/library/presentation/widgets/pdf_document_view.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

class _InMemoryReaderLocalDataSource implements ReaderLocalDataSource {
  final Map<String, int> pages = <String, int>{};
  final Map<String, int> totals = <String, int>{};

  @override
  Future<int?> getLastPage(String ebookId) async => pages[ebookId];

  @override
  Future<void> saveLastPage(String ebookId, int page) async {
    pages[ebookId] = page;
  }

  @override
  Future<int?> getTotalPages(String ebookId) async => totals[ebookId];

  @override
  Future<void> saveTotalPages(String ebookId, int totalPages) async {
    totals[ebookId] = totalPages;
  }

  @override
  Future<void> clearProgress(String ebookId) async {
    pages.remove(ebookId);
    totals.remove(ebookId);
  }
}

class _SingleBookLibraryDataSource implements LibraryRemoteDataSource {
  @override
  Future<List<EbookAccessModel>> getMyLibrary() async {
    return <EbookAccessModel>[
      EbookAccessModel(
        id: 'acc-progress-1',
        ebookId: 'eb-progress-001',
        title: 'Arsitektur Cloud Modern',
        author: 'Hendra Wijaya',
        coverUrl: null,
        grantedAt: DateTime(2026, 11, 22),
        isRevoked: false,
        totalPages: 40,
        currentPage: 0,
      ),
    ];
  }

  @override
  Future<SignedUrlModel> getSignedAccessUrl(String ebookId) async {
    return SignedUrlModel(
      ebookId: ebookId,
      title: 'Arsitektur Cloud Modern',
      signedUrl: 'https://example.supabase.co/storage/v1/object/sign/cloud.pdf',
      expiresInSeconds: 300,
      issuedAt: DateTime.now(),
    );
  }

  @override
  Future<bool> checkOwnership(String ebookId) async => true;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Pustaka Digital: Cover E-Book, Progres Persentase Aktif, dan Tanpa ZONA B', () {
    testWidgets(
      'Menampilkan StorefrontBookCover, tanpa label ZONA B, dan persentase aktif saat halaman berubah',
      (tester) async {
        await tester.binding.setSurfaceSize(const Size(390, 884));
        final localDs = _InMemoryReaderLocalDataSource();
        final libraryDs = _SingleBookLibraryDataSource();

        final container = ProviderContainer(
          overrides: <Override>[
            ...buildTestProviderOverrides(
              libraryDs: libraryDs,
              authenticatedUser: testAuthenticatedCustomer,
            ),
            readerLocalDataSourceProvider.overrideWithValue(localDs),
            dioClientProvider.overrideWithValue(Dio()),
            pdfDocumentViewBuilderProvider.overrideWithValue(
              (context, props) => Container(
                key: const Key('pdf_document_view'),
                alignment: Alignment.center,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: <Widget>[
                    ElevatedButton(
                      key: const Key('mock_doc_ready_btn'),
                      onPressed: () => props.onDocumentReady(40),
                      child: const Text('Ready 40'),
                    ),
                    ElevatedButton(
                      key: const Key('mock_goto_20_btn'),
                      onPressed: () => props.onPageChanged(20),
                      child: const Text('Page 20'),
                    ),
                    ElevatedButton(
                      key: const Key('mock_goto_40_btn'),
                      onPressed: () => props.onPageChanged(40),
                      child: const Text('Page 40'),
                    ),
                  ],
                ),
              ),
            ),
          ],
        );
        addTearDown(container.dispose);

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: Scaffold(body: LibraryScreen(isEmbedded: true)),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // 1. Cover menggunakan StorefrontBookCover & tidak ada tulisan ZONA B
        expect(find.byType(StorefrontBookCover), findsOneWidget);
        expect(find.text('PERPUSTAKAAN DIGITAL'), findsOneWidget);
        expect(find.textContaining('ZONA'), findsNothing);
        expect(find.text('0% DIBACA'), findsOneWidget);

        // 2. Buka reader dan baca sampai halaman 20 dari 40 (50%)
        await tester.tap(
          find.byKey(const Key('library_read_button_eb-progress-001')),
        );
        await tester.pumpAndSettle();

        await tester.tap(find.byKey(const Key('mock_doc_ready_btn')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('mock_goto_20_btn')));
        await tester.pumpAndSettle();

        // Kembali ke Pustaka -> langsung terlihat 50% DIBACA
        await tester.tap(find.byKey(const Key('reader_close_button')));
        await tester.pumpAndSettle();

        expect(find.text('Halaman 20 dari 40'), findsOneWidget);
        expect(find.text('50% DIBACA'), findsOneWidget);
        expect(localDs.pages['eb-progress-001'], 20);
        expect(localDs.totals['eb-progress-001'], 40);

        // 3. Buka lagi dan selesaikan ke halaman 40 dari 40 (100% SELESAI)
        await tester.tap(
          find.byKey(const Key('library_read_button_eb-progress-001')),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('mock_goto_40_btn')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('reader_close_button')));
        await tester.pumpAndSettle();

        expect(find.text('100% SELESAI'), findsOneWidget);
        expect(find.text('Selesai (1)'), findsOneWidget);
      },
    );
  });
}
