import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../auth/presentation/pages/login_screen.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../home/presentation/pages/home_screen.dart';
import '../../../../theme/app_colors.dart';
import '../widgets/splash_footer.dart';
import '../widgets/splash_header.dart';
import '../widgets/splash_hero_card.dart';
import '../widgets/splash_painters.dart';

/// Splash Screen Mobile (`design.md §8.1`).
/// Memvalidasi sesi autentikasi tersimpan saat boot:
/// - Jika sesi valid (`isAuthenticated`), masuk ke [HomeScreen].
/// - Jika belum ada akun/sesi aktif, arahkan ke [LoginScreen].
class SplashScreen extends ConsumerStatefulWidget {
  final Duration totalDuration;
  final bool autoNavigate;
  final VoidCallback? onLoaded;

  const SplashScreen({
    super.key,
    this.totalDuration = const Duration(milliseconds: 1400),
    this.autoNavigate = true,
    this.onLoaded,
  });

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> {
  Future<void>? _sessionCheckFuture;

  @override
  void initState() {
    super.initState();
    // Validasi sesi JWT tersimpan saat aplikasi boot
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _sessionCheckFuture = ref
          .read(authNotifierProvider.notifier)
          .checkSession();
    });
  }

  Future<void> _navigateAfterSplash() async {
    if (!mounted) return;
    if (widget.onLoaded != null) {
      widget.onLoaded!();
      return;
    }
    if (!widget.autoNavigate) return;

    if (_sessionCheckFuture != null) {
      await _sessionCheckFuture;
    } else {
      await ref.read(authNotifierProvider.notifier).checkSession();
    }

    if (!mounted) return;

    final authState = ref.read(authNotifierProvider);
    final Widget destination =
        (authState.isAuthenticated && authState.user != null)
        ? const HomeScreen()
        : const LoginScreen();

    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        pageBuilder: (context, animation, secondaryAnimation) => destination,
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          return FadeTransition(opacity: animation, child: child);
        },
        transitionDuration: const Duration(milliseconds: 300),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.nbYellow,
      body: Stack(
        fit: StackFit.expand,
        children: [
          // 1. Signature Stitch 32x32px black grid background
          const Positioned.fill(
            child: CustomPaint(
              painter: BrutalistGridPainter(
                cellSize: 32.0,
                lineColor: AppColors.nbBlack,
                strokeWidth: 1.0,
              ),
            ),
          ),

          // 2. Decorative background watermarks
          Positioned(
            top: -12.0,
            right: -12.0,
            child: IgnorePointer(
              child: Opacity(
                opacity: 0.20,
                child: Text(
                  '✱',
                  style: TextStyle(
                    fontFamily: 'Space Grotesk',
                    fontSize: 84.0,
                    fontWeight: FontWeight.w700,
                    color: AppColors.nbBlack,
                    height: 1.0,
                  ),
                ),
              ),
            ),
          ),

          Positioned(
            top: MediaQuery.of(context).size.height * 0.33,
            left: -16.0,
            child: IgnorePointer(
              child: Opacity(
                opacity: 0.15,
                child: Text(
                  '✦',
                  style: TextStyle(
                    fontFamily: 'Space Grotesk',
                    fontSize: 64.0,
                    fontWeight: FontWeight.w700,
                    color: AppColors.nbBlack,
                    height: 1.0,
                  ),
                ),
              ),
            ),
          ),

          Positioned(
            bottom: 96.0,
            right: -16.0,
            child: IgnorePointer(
              child: Opacity(
                opacity: 0.20,
                child: Text(
                  '★',
                  style: TextStyle(
                    fontFamily: 'Space Grotesk',
                    fontSize: 96.0,
                    fontWeight: FontWeight.w700,
                    color: AppColors.nbBlack,
                    height: 1.0,
                  ),
                ),
              ),
            ),
          ),

          // 3. Foreground content
          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 390.0),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16.0,
                    vertical: 20.0,
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const SplashHeader(),
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 4.0),
                        child: SplashHeroCard(),
                      ),
                      SplashFooter(
                        totalDuration: widget.totalDuration,
                        onFinishedLoading: _navigateAfterSplash,
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
