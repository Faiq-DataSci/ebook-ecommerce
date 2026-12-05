import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../pages/login_screen.dart';
import '../pages/register_screen.dart';

/// Membuka [LoginScreen] dari alur pengunjung dan mengembalikan `true`
/// apabila pengguna berhasil masuk akun.
Future<bool> openGuestLoginFlow(BuildContext context) async {
  final result = await Navigator.of(context).push<bool>(
    MaterialPageRoute<bool>(
      builder: (_) => const LoginScreen(returnOnSuccess: true),
    ),
  );
  return result == true;
}

/// Membuka [RegisterScreen] dari alur pengunjung dan mengembalikan `true`
/// apabila pendaftaran berhasil sekaligus mengautentikasi pengguna.
Future<bool> openGuestRegisterFlow(BuildContext context) async {
  final result = await Navigator.of(context).push<bool>(
    MaterialPageRoute<bool>(
      builder: (_) => const RegisterScreen(returnOnSuccess: true),
    ),
  );
  return result == true;
}

/// Menampilkan lembar peringatan Neubrutalism ketika pengunjung yang belum
/// masuk akun mencoba menavigasikan fitur khusus pelanggan (Pustaka, Akun,
/// Keranjang, atau aksi tambah troli/beli cepat).
Future<void> showGuestAccessBlockedSheet({
  required BuildContext context,
  required String featureName,
  String? description,
  VoidCallback? onAuthenticated,
}) async {
  final action = await showModalBottomSheet<_GuestAuthAction>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (sheetContext) {
      return SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
          child: Container(
            key: const Key('guest_auth_required_sheet'),
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbWhite,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderMedium,
              shadowOffset: 5,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: <Widget>[
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbYellow,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderThin,
                        shadowOffset: 2,
                      ),
                      child: Text(
                        'AREA KHUSUS PELANGGAN',
                        style: AppTheme.dataMono(
                          AppColors.nbBlack,
                          fontSize: 10,
                        ),
                      ),
                    ),
                    Semantics(
                      button: true,
                      label: 'Tutup peringatan akses',
                      child: InkWell(
                        key: const Key('guest_prompt_close_icon'),
                        onTap: () => Navigator.of(sheetContext).pop(),
                        child: Container(
                          width: 44,
                          height: 44,
                          alignment: Alignment.center,
                          decoration: AppTheme.brutalBox(
                            color: AppColors.nbPaper,
                            borderColor: AppColors.nbBlack,
                            borderWidth: AppTheme.borderDefault,
                            shadowOffset: 2,
                          ),
                          child: const Icon(
                            Icons.close,
                            size: 18,
                            color: AppColors.nbBlack,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Container(
                      width: 44,
                      height: 44,
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbYellow,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 2,
                      ),
                      child: const Icon(
                        Icons.lock_outline,
                        size: 22,
                        color: AppColors.nbBlack,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            'Masuk untuk Membuka $featureName',
                            style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            description ??
                                'Pengunjung dapat menjelajahi Beranda dan Katalog secara bebas. Masuk dengan akun pelanggan (termasuk akun dari web pengunjung BUKUKITA) untuk mengakses $featureName.',
                            style: AppTheme.bodySm(
                              AppColors.nbTextMuted,
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: Semantics(
                        button: true,
                        label: 'Masuk akun pelanggan',
                        child: InkWell(
                          key: const Key('guest_prompt_login_button'),
                          onTap: () => Navigator.of(
                            sheetContext,
                          ).pop(_GuestAuthAction.login),
                          child: Container(
                            height: 46,
                            alignment: Alignment.center,
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbYellow,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderDefault,
                              shadowOffset: 3,
                            ),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: <Widget>[
                                  const Icon(
                                    Icons.login,
                                    size: 16,
                                    color: AppColors.nbBlack,
                                  ),
                                  const SizedBox(width: 6),
                                  Text(
                                    'MASUK AKUN',
                                    style: AppTheme.labelSm(
                                      AppColors.nbBlack,
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Semantics(
                        button: true,
                        label: 'Daftar akun pelanggan baru',
                        child: InkWell(
                          key: const Key('guest_prompt_register_button'),
                          onTap: () => Navigator.of(
                            sheetContext,
                          ).pop(_GuestAuthAction.register),
                          child: Container(
                            height: 46,
                            alignment: Alignment.center,
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbWhite,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderDefault,
                              shadowOffset: 3,
                            ),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                'DAFTAR AKUN',
                                style: AppTheme.labelSm(
                                  AppColors.nbBlack,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Semantics(
                  button: true,
                  label: 'Lanjut jelajahi beranda dan katalog',
                  child: InkWell(
                    key: const Key('guest_prompt_close_button'),
                    onTap: () => Navigator.of(sheetContext).pop(),
                    child: Container(
                      width: double.infinity,
                      height: 44,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: AppColors.nbPaper,
                        border: Border.all(
                          color: AppColors.nbBlack,
                          width: AppTheme.borderThin,
                        ),
                      ),
                      child: Text(
                        'Lanjut Jelajah Beranda & Katalog',
                        style: AppTheme.labelSm(
                          AppColors.nbBlack,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    },
  );

  if (!context.mounted || action == null) return;

  final authenticated = action == _GuestAuthAction.login
      ? await openGuestLoginFlow(context)
      : await openGuestRegisterFlow(context);

  if (authenticated && context.mounted) {
    onAuthenticated?.call();
  }
}

enum _GuestAuthAction { login, register }

/// Gerbang perlindungan rute khusus pelanggan (defense-in-depth) apabila layar
/// Pustaka, Akun, atau Keranjang diakses langsung tanpa sesi autentikasi.
class ProtectedAreaGate extends StatelessWidget {
  final String areaTitle;
  final String description;
  final VoidCallback? onExploreCatalog;
  final VoidCallback? onAuthenticated;

  const ProtectedAreaGate({
    super.key,
    required this.areaTitle,
    required this.description,
    this.onExploreCatalog,
    this.onAuthenticated,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppTheme.marginMobile),
        child: Container(
          key: const Key('protected_area_gate'),
          width: double.infinity,
          constraints: const BoxConstraints(maxWidth: 420),
          padding: const EdgeInsets.all(18),
          decoration: AppTheme.brutalBox(
            color: AppColors.nbWhite,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderMedium,
            shadowOffset: 5,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: AppTheme.brutalBox(
                  color: AppColors.nbYellow,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderThin,
                  shadowOffset: 2,
                ),
                child: Text(
                  'AREA KHUSUS PELANGGAN',
                  style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 10),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Container(
                    width: 46,
                    height: 46,
                    alignment: Alignment.center,
                    decoration: AppTheme.brutalBox(
                      color: AppColors.nbYellow,
                      borderColor: AppColors.nbBlack,
                      borderWidth: AppTheme.borderDefault,
                      shadowOffset: 2,
                    ),
                    child: const Icon(
                      Icons.lock_outline,
                      size: 24,
                      color: AppColors.nbBlack,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          'Masuk untuk Membuka $areaTitle',
                          style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          description,
                          style: AppTheme.bodySm(
                            AppColors.nbTextMuted,
                            fontSize: 13,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Semantics(
                button: true,
                label: 'Masuk ke akun pelanggan',
                child: InkWell(
                  key: const Key('protected_gate_login_button'),
                  onTap: () async {
                    final ok = await openGuestLoginFlow(context);
                    if (ok && context.mounted) {
                      onAuthenticated?.call();
                    }
                  },
                  child: Container(
                    width: double.infinity,
                    height: 48,
                    alignment: Alignment.center,
                    decoration: AppTheme.brutalBox(
                      color: AppColors.nbYellow,
                      borderColor: AppColors.nbBlack,
                      borderWidth: AppTheme.borderDefault,
                      shadowOffset: 3,
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        const Icon(
                          Icons.login,
                          size: 18,
                          color: AppColors.nbBlack,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'MASUK KE AKUN PELANGGAN',
                          style: AppTheme.labelSm(
                            AppColors.nbBlack,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Semantics(
                button: true,
                label: 'Daftar akun pelanggan baru',
                child: InkWell(
                  key: const Key('protected_gate_register_button'),
                  onTap: () async {
                    final ok = await openGuestRegisterFlow(context);
                    if (ok && context.mounted) {
                      onAuthenticated?.call();
                    }
                  },
                  child: Container(
                    width: double.infinity,
                    height: 44,
                    alignment: Alignment.center,
                    decoration: AppTheme.brutalBox(
                      color: AppColors.nbWhite,
                      borderColor: AppColors.nbBlack,
                      borderWidth: AppTheme.borderDefault,
                      shadowOffset: 2,
                    ),
                    child: Text(
                      'DAFTAR AKUN BARU',
                      style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                    ),
                  ),
                ),
              ),
              if (onExploreCatalog != null) ...<Widget>[
                const SizedBox(height: 10),
                Semantics(
                  button: true,
                  label: 'Jelajahi katalog publik',
                  child: InkWell(
                    key: const Key('protected_gate_catalog_button'),
                    onTap: onExploreCatalog,
                    child: Container(
                      width: double.infinity,
                      height: 44,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: AppColors.nbPaper,
                        border: Border.all(
                          color: AppColors.nbBlack,
                          width: AppTheme.borderThin,
                        ),
                      ),
                      child: Text(
                        'JELAJAHI KATALOG PUBLIK',
                        style: AppTheme.labelSm(
                          AppColors.nbBlack,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
