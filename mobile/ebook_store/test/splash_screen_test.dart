import 'package:ebook_store/features/auth/data/datasources/auth_local_datasource.dart';
import 'package:ebook_store/features/auth/data/models/user_model.dart';
import 'package:ebook_store/features/auth/domain/entities/user_entity.dart';
import 'package:ebook_store/features/auth/presentation/pages/login_screen.dart';
import 'package:ebook_store/features/auth/presentation/providers/auth_provider.dart';
import 'package:ebook_store/features/home/presentation/pages/home_screen.dart';
import 'package:ebook_store/features/splash/presentation/pages/splash_screen.dart';
import 'package:ebook_store/features/splash/presentation/widgets/splash_footer.dart';
import 'package:ebook_store/features/splash/presentation/widgets/splash_header.dart';
import 'package:ebook_store/features/splash/presentation/widgets/splash_hero_card.dart';
import 'package:ebook_store/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

void main() {
  group(
    'Splash Screen Mobile 390x884 - Google Stitch Fidelity & Auth Guard Tests',
    () {
      testWidgets(
        'Renders all Google Stitch elements accurately at 390x884 resolution',
        (WidgetTester tester) async {
          tester.view.physicalSize = const Size(390, 884);
          tester.view.devicePixelRatio = 1.0;
          addTearDown(() {
            tester.view.resetPhysicalSize();
            tester.view.resetDevicePixelRatio();
          });

          await tester.pumpWidget(
            const MyApp(initialScreen: SplashScreen(autoNavigate: false)),
          );
          await tester.pump();

          expect(find.byType(SplashHeader), findsOneWidget);
          expect(find.text('[ OPEN BOOK ]'), findsOneWidget);
          expect(find.text('System-01'), findsOneWidget);

          expect(find.byType(SplashHeroCard), findsOneWidget);
          expect(find.text('SYS::LIBRARY'), findsOneWidget);
          expect(find.text('PLATFORM LITERASI DIGITAL'), findsOneWidget);
          expect(find.text('BACA BUKU'), findsOneWidget);
          expect(
            find.text('PUSTAKA DIGITAL & PEMBACA E-BOOK INTERAKTIF'),
            findsOneWidget,
          );
          expect(find.text('E-Commerce Ebook'), findsOneWidget);
          expect(find.text('KATALOG READY'), findsOneWidget);
          expect(find.byType(Image), findsOneWidget);

          expect(find.byType(SplashFooter), findsOneWidget);
          expect(find.text('PDF'), findsOneWidget);
          expect(find.text('BACA OFFLINE'), findsOneWidget);
          expect(find.text('MARKA BUKU'), findsOneWidget);
          expect(find.text('SYNC OTOMATIS'), findsOneWidget);
          expect(find.text('MEMUAT APLIKASI...'), findsOneWidget);
        },
      );

      testWidgets(
        'Responsive test: Renders without any render overflow on common mobile resolutions',
        (WidgetTester tester) async {
          final viewports = [
            const Size(390, 884),
            const Size(360, 800),
            const Size(412, 915),
          ];

          for (final size in viewports) {
            tester.view.physicalSize = size;
            tester.view.devicePixelRatio = 1.0;

            await tester.pumpWidget(
              const MyApp(initialScreen: SplashScreen(autoNavigate: false)),
            );
            await tester.pump();

            expect(tester.takeException(), isNull);
          }

          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        },
      );

      testWidgets(
        'Redirects to LoginScreen when no account/session is logged in',
        (WidgetTester tester) async {
          tester.view.physicalSize = const Size(390, 884);
          tester.view.devicePixelRatio = 1.0;
          addTearDown(() {
            tester.view.resetPhysicalSize();
            tester.view.resetDevicePixelRatio();
          });

          await tester.pumpWidget(
            ProviderScope(
              overrides: [
                ...buildTestProviderOverrides(),
                authLocalDataSourceProvider.overrideWithValue(
                  InMemoryAuthLocalDataSource(),
                ),
              ],
              child: const MaterialApp(
                home: SplashScreen(totalDuration: Duration(milliseconds: 300)),
              ),
            ),
          );
          await tester.pump();

          await tester.pump(const Duration(milliseconds: 350));
          await tester.pump(const Duration(milliseconds: 350));
          await tester.pumpAndSettle();

          expect(find.byType(LoginScreen), findsOneWidget);
          expect(find.byType(HomeScreen), findsNothing);
        },
      );

      testWidgets(
        'Navigates to HomeScreen when valid authenticated session exists',
        (WidgetTester tester) async {
          tester.view.physicalSize = const Size(390, 884);
          tester.view.devicePixelRatio = 1.0;
          addTearDown(() {
            tester.view.resetPhysicalSize();
            tester.view.resetDevicePixelRatio();
          });

          final localAuth = InMemoryAuthLocalDataSource();
          await localAuth.saveToken('valid-jwt-token');
          await localAuth.saveUser(
            const UserModel(
              id: 'usr-001',
              email: 'ahmad@example.com',
              fullName: 'Ahmad Fauzi',
              role: UserRole.customer,
              isActive: true,
              token: 'valid-jwt-token',
            ),
          );

          await tester.pumpWidget(
            ProviderScope(
              overrides: [
                ...buildTestProviderOverrides(),
                authLocalDataSourceProvider.overrideWithValue(localAuth),
              ],
              child: const MaterialApp(
                home: SplashScreen(totalDuration: Duration(milliseconds: 300)),
              ),
            ),
          );
          await tester.pump();

          await tester.pump(const Duration(milliseconds: 350));
          await tester.pump(const Duration(milliseconds: 350));
          await tester.pumpAndSettle();

          expect(find.byType(HomeScreen), findsOneWidget);
          expect(find.text('BUKUKITA'), findsOneWidget);
        },
      );
    },
  );
}
