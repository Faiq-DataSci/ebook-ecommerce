import '../../domain/entities/auth_failure.dart';
import '../../domain/entities/user_entity.dart';

enum AuthStatus {
  initial,
  loading,
  authenticated,
  pendingEmailVerification,
  unauthenticated,
  error,
}

/// State representation for authentication workflows.
class AuthState {
  final AuthStatus status;
  final UserEntity? user;
  final AuthFailure? failure;
  final String? pendingEmail;
  final String? infoMessage;
  final int failedAttempts;

  const AuthState({
    required this.status,
    this.user,
    this.failure,
    this.pendingEmail,
    this.infoMessage,
    this.failedAttempts = 0,
  });

  const AuthState.initial({this.failedAttempts = 0})
    : status = AuthStatus.initial,
      user = null,
      failure = null,
      pendingEmail = null,
      infoMessage = null;

  const AuthState.loading({this.failedAttempts = 0})
    : status = AuthStatus.loading,
      user = null,
      failure = null,
      pendingEmail = null,
      infoMessage = null;

  const AuthState.authenticated(this.user)
    : status = AuthStatus.authenticated,
      failure = null,
      pendingEmail = null,
      infoMessage = null,
      failedAttempts = 0;

  const AuthState.pendingEmailVerification({
    required String email,
    String? message,
  }) : status = AuthStatus.pendingEmailVerification,
       user = null,
       failure = null,
       pendingEmail = email,
       infoMessage = message,
       failedAttempts = 0;

  const AuthState.unauthenticated({this.failedAttempts = 0})
    : status = AuthStatus.unauthenticated,
      user = null,
      failure = null,
      pendingEmail = null,
      infoMessage = null;

  const AuthState.error(this.failure, {this.failedAttempts = 1})
    : status = AuthStatus.error,
      user = null,
      pendingEmail = null,
      infoMessage = null;

  bool get isLoading => status == AuthStatus.loading;
  bool get isAuthenticated =>
      status == AuthStatus.authenticated && user != null;
  bool get isPendingEmailVerification =>
      status == AuthStatus.pendingEmailVerification && pendingEmail != null;
  bool get hasError => status == AuthStatus.error && failure != null;

  AuthState copyWith({
    AuthStatus? status,
    UserEntity? user,
    AuthFailure? failure,
    String? pendingEmail,
    String? infoMessage,
    int? failedAttempts,
  }) {
    return AuthState(
      status: status ?? this.status,
      user: user ?? this.user,
      failure: failure ?? this.failure,
      pendingEmail: pendingEmail ?? this.pendingEmail,
      infoMessage: infoMessage ?? this.infoMessage,
      failedAttempts: failedAttempts ?? this.failedAttempts,
    );
  }
}
