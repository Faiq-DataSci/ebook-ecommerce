import '../../domain/entities/user_profile_entity.dart';
import '../../domain/repositories/profile_repository.dart';
import '../datasources/profile_remote_datasource.dart';

/// Implementasi repositori profil yang selalu terhubung ke backend (`GET/PATCH /api/v1/users/me`).
class ProfileRepositoryImpl implements ProfileRepository {
  final ProfileRemoteDataSource remoteDataSource;

  const ProfileRepositoryImpl({required this.remoteDataSource});

  @override
  Future<UserProfileEntity> getProfile() => remoteDataSource.getProfile();

  @override
  Future<UserProfileEntity> updateProfile({String? fullName, String? phone}) =>
      remoteDataSource.updateProfile(fullName: fullName, phone: phone);
}
