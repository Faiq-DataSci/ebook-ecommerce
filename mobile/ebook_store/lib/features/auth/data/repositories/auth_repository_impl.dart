import '../../domain/entities/user_entity.dart';
import '../../domain/repositories/auth_repository.dart';
import '../datasources/auth_local_datasource.dart';
import '../datasources/auth_remote_datasource.dart';
import '../models/user_model.dart';

/// Implementation of AuthRepository binding remote datasource and local secure storage.
class AuthRepositoryImpl implements AuthRepository {
  final AuthRemoteDataSource remoteDataSource;
  final AuthLocalDataSource localDataSource;

  AuthRepositoryImpl({
    required this.remoteDataSource,
    required this.localDataSource,
  });

  @override
  Future<UserEntity> login({
    required String email,
    required String password,
    bool rememberMe = false,
  }) async {
    final user = await remoteDataSource.login(email: email, password: password);

    if (user.token != null && user.token!.isNotEmpty) {
      await localDataSource.saveToken(user.token!);
      if (user.refreshToken != null && user.refreshToken!.isNotEmpty) {
        await localDataSource.saveRefreshToken(user.refreshToken!);
      }
      await localDataSource.saveUser(user);
    }

    return user;
  }

  @override
  Future<UserEntity> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    final user = await remoteDataSource.register(
      fullName: fullName,
      email: email,
      password: password,
    );

    if (user.token != null && user.token!.isNotEmpty) {
      await localDataSource.saveToken(user.token!);
      if (user.refreshToken != null && user.refreshToken!.isNotEmpty) {
        await localDataSource.saveRefreshToken(user.refreshToken!);
      }
      await localDataSource.saveUser(user);
    }

    return user;
  }

  @override
  Future<void> logout() async {
    await localDataSource.clearAuth();
  }

  @override
  Future<UserEntity?> getCurrentUser() async {
    final token = await localDataSource.getToken();
    if (token == null || token.trim().isEmpty) {
      return null;
    }
    return localDataSource.getUser();
  }

  @override
  Future<void> updateCachedUser(UserEntity user) async {
    await localDataSource.saveUser(UserModel.fromEntity(user));
  }

  @override
  Future<void> resendSignupVerification({required String email}) async {
    await remoteDataSource.resendSignupVerification(email: email);
  }
}
