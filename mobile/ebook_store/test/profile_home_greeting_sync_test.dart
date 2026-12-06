import 'package:ebook_store/features/auth/data/datasources/auth_local_datasource.dart';
import 'package:ebook_store/features/auth/data/repositories/auth_repository_impl.dart';
import 'package:ebook_store/features/auth/domain/entities/user_entity.dart';
import 'package:ebook_store/features/auth/presentation/providers/auth_provider.dart';
import 'package:ebook_store/features/home/presentation/pages/home_screen.dart';
import 'package:ebook_store/features/profile_transactions/domain/entities/user_profile_entity.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'Mengedit nama pada tab Akun langsung mengganti sapaan "Halo, <Nama>" di Beranda dan memperbarui cache lokal',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(390, 884));

      final localAuthDs = InMemoryAuthLocalDataSource();
      final authRepo = AuthRepositoryImpl(
        remoteDataSource: TestAuthRemoteDataSource(),
        localDataSource: localAuthDs,
      );
      final profileRepo = TestProfileRepository(
        profile: const UserProfileEntity(
          id: 'test-cust-001',
          email: 'pelanggan@ebookstore.com',
          fullName: 'Ahmad Fauzi',
          phone: '081234567890',
        ),
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: <Override>[
            ...buildTestProviderOverrides(
              profileRepo: profileRepo,
              authRepo: authRepo,
              authenticatedUser: const UserEntity(
                id: 'test-cust-001',
                email: 'pelanggan@ebookstore.com',
                fullName: 'Ahmad Fauzi',
                role: UserRole.customer,
                isActive: true,
                token: 'test-jwt-customer',
              ),
            ),
            authLocalDataSourceProvider.overrideWithValue(localAuthDs),
          ],
          child: const MaterialApp(home: HomeScreen()),
        ),
      );
      await tester.pumpAndSettle();

      // 1. Sapaan awal di Beranda adalah "Halo, Ahmad Fauzi"
      expect(find.text('Halo, Ahmad Fauzi'), findsOneWidget);

      // 2. Pindah ke tab Akun
      await tester.tap(find.text('Akun'));
      await tester.pumpAndSettle();

      // 3. Buka layar Edit Profil
      final editBtn = find.byKey(const Key('profile_edit_button'));
      await tester.ensureVisible(editBtn);
      await tester.tap(editBtn);
      await tester.pumpAndSettle();

      // 4. Ubah nama menjadi "Faiq Pratama" lalu simpan
      await tester.enterText(
        find.byKey(const Key('edit_profile_name_field')),
        'Faiq Pratama',
      );
      final saveBtn = find.byKey(const Key('edit_profile_save_button'));
      await tester.ensureVisible(saveBtn);
      await tester.tap(saveBtn);
      await tester.pumpAndSettle();

      // 5. Kembali ke tab Beranda -> sapaan langsung berubah menjadi "Halo, Faiq Pratama"
      await tester.tap(find.text('Beranda'));
      await tester.pumpAndSettle();

      expect(find.text('Halo, Faiq Pratama'), findsOneWidget);
      expect(find.text('Halo, Ahmad Fauzi'), findsNothing);

      // 6. Cache lokal autentikasi juga sudah terbarui
      final cachedUser = await localAuthDs.getUser();
      expect(cachedUser?.fullName, 'Faiq Pratama');
    },
  );
}
