import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// Modal Neubrutalism ketika pendaftaran akun berhasil dicatat di Supabase Auth
/// dan pengguna perlu mengonfirmasi tautan verifikasi di Gmail sebelum masuk.
class RegisterVerificationDialog extends StatefulWidget {
  final String email;
  final String? message;
  final VoidCallback onGoToLogin;
  final Future<String?> Function() onResend;

  const RegisterVerificationDialog({
    super.key,
    required this.email,
    this.message,
    required this.onGoToLogin,
    required this.onResend,
  });

  @override
  State<RegisterVerificationDialog> createState() =>
      _RegisterVerificationDialogState();
}

class _RegisterVerificationDialogState
    extends State<RegisterVerificationDialog> {
  bool _isResending = false;
  String? _feedbackText;
  bool _feedbackIsError = false;

  Future<void> _handleResend() async {
    if (_isResending) return;
    setState(() {
      _isResending = true;
      _feedbackText = null;
      _feedbackIsError = false;
    });

    final error = await widget.onResend();
    if (!mounted) return;

    setState(() {
      _isResending = false;
      if (error == null) {
        _feedbackIsError = false;
        _feedbackText =
            'Tautan verifikasi baru berhasil dikirim ulang. Periksa Gmail & folder Spam Anda.';
      } else {
        _feedbackIsError = true;
        _feedbackText = error;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.transparent,
      elevation: 0.0,
      insetPadding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 24.0),
      child: SingleChildScrollView(
        child: Container(
          key: const Key('register_verification_dialog'),
          padding: const EdgeInsets.all(22.0),
          decoration: BoxDecoration(
            color: AppColors.nbPaper,
            border: Border.all(color: AppColors.nbBlack, width: 4.0),
            boxShadow: const [
              BoxShadow(
                color: AppColors.nbBlack,
                offset: Offset(8.0, 8.0),
                blurRadius: 0.0,
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 56.0,
                  height: 56.0,
                  decoration: BoxDecoration(
                    color: AppColors.nbYellow,
                    border: Border.all(color: AppColors.nbBlack, width: 3.0),
                    boxShadow: const [
                      BoxShadow(
                        color: AppColors.nbBlack,
                        offset: Offset(4.0, 4.0),
                        blurRadius: 0.0,
                      ),
                    ],
                  ),
                  child: const Center(
                    child: Icon(
                      Icons.mark_email_unread_outlined,
                      color: AppColors.nbBlack,
                      size: 30.0,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 16.0),
              const Center(
                child: Text(
                  'MENUNGGU VERIFIKASI EMAIL',
                  style: TextStyle(
                    fontFamily: AppTheme.fontMono,
                    fontSize: 11.0,
                    fontWeight: FontWeight.w700,
                    color: AppColors.nbTextMuted,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
              const SizedBox(height: 4.0),
              const Center(
                child: Text(
                  'CEK KOTAK MASUK EMAIL!',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTheme.fontHeadline,
                    fontSize: 20.0,
                    fontWeight: FontWeight.w800,
                    color: AppColors.nbBlack,
                    letterSpacing: -0.4,
                  ),
                ),
              ),
              const SizedBox(height: 10.0),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10.0,
                  vertical: 8.0,
                ),
                decoration: BoxDecoration(
                  color: AppColors.nbWhite,
                  border: Border.all(color: AppColors.nbBlack, width: 2.0),
                ),
                child: Text(
                  widget.email,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontFamily: AppTheme.fontMono,
                    fontSize: 12.0,
                    fontWeight: FontWeight.w700,
                    color: AppColors.nbBlack,
                  ),
                ),
              ),
              const SizedBox(height: 10.0),
              Text(
                widget.message ??
                    'Akun Anda sudah didaftarkan. Klik tautan konfirmasi di Gmail Anda (periksa juga folder Spam), lalu kembali ke aplikasi untuk masuk.',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontFamily: AppTheme.fontBody,
                  fontSize: 13.0,
                  color: AppColors.nbTextMuted,
                  height: 1.4,
                ),
              ),
              if (_feedbackText != null) ...[
                const SizedBox(height: 12.0),
                Container(
                  key: const Key('verification_resend_feedback'),
                  padding: const EdgeInsets.all(10.0),
                  decoration: BoxDecoration(
                    color: _feedbackIsError
                        ? AppColors.nbPink
                        : AppColors.nbGreen,
                    border: Border.all(color: AppColors.nbBlack, width: 2.0),
                  ),
                  child: Text(
                    _feedbackText!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontFamily: AppTheme.fontBody,
                      fontSize: 12.0,
                      fontWeight: FontWeight.w700,
                      color: AppColors.nbBlack,
                    ),
                  ),
                ),
              ],
              const SizedBox(height: 18.0),
              InkWell(
                key: const Key('verification_go_to_login_button'),
                onTap: widget.onGoToLogin,
                child: Container(
                  height: 48.0,
                  padding: const EdgeInsets.symmetric(horizontal: 12.0),
                  decoration: BoxDecoration(
                    color: AppColors.nbYellow,
                    border: Border.all(color: AppColors.nbBlack, width: 3.0),
                    boxShadow: const [
                      BoxShadow(
                        color: AppColors.nbBlack,
                        offset: Offset(4.0, 4.0),
                        blurRadius: 0.0,
                      ),
                    ],
                  ),
                  child: const Center(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            'MASUK KE AKUN SEKARANG',
                            style: TextStyle(
                              fontFamily: AppTheme.fontHeadline,
                              fontSize: 13.0,
                              fontWeight: FontWeight.w800,
                              color: AppColors.nbBlack,
                              letterSpacing: 0.4,
                            ),
                          ),
                          SizedBox(width: 6.0),
                          Icon(
                            Icons.login,
                            color: AppColors.nbBlack,
                            size: 18.0,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 10.0),
              InkWell(
                key: const Key('verification_resend_button'),
                onTap: _isResending ? null : _handleResend,
                child: Container(
                  height: 44.0,
                  padding: const EdgeInsets.symmetric(horizontal: 12.0),
                  decoration: BoxDecoration(
                    color: _isResending ? AppColors.nbMuted : AppColors.nbWhite,
                    border: Border.all(color: AppColors.nbBlack, width: 2.0),
                    boxShadow: _isResending
                        ? const []
                        : const [
                            BoxShadow(
                              color: AppColors.nbBlack,
                              offset: Offset(3.0, 3.0),
                              blurRadius: 0.0,
                            ),
                          ],
                  ),
                  child: Center(
                    child: _isResending
                        ? const SizedBox(
                            width: 18.0,
                            height: 18.0,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.5,
                              color: AppColors.nbBlack,
                            ),
                          )
                        : const Text(
                            'KIRIM ULANG EMAIL VERIFIKASI',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontFamily: AppTheme.fontHeadline,
                              fontSize: 12.0,
                              fontWeight: FontWeight.w800,
                              color: AppColors.nbBlack,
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
  }
}
