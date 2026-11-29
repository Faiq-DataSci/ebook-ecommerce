import '../../domain/entities/order_entity.dart';
import '../../domain/repositories/checkout_repository.dart';
import '../datasources/checkout_remote_datasource.dart';

/// Implementasi repositori checkout yang selalu terhubung ke backend REST API.
/// Status pembayaran ditentukan secara eksklusif oleh verifikasi webhook backend.
class CheckoutRepositoryImpl implements CheckoutRepository {
  final CheckoutRemoteDataSource remoteDataSource;

  const CheckoutRepositoryImpl({required this.remoteDataSource});

  @override
  Future<OrderEntity> createOrder(List<String> ebookIds) {
    return remoteDataSource.createOrder(ebookIds);
  }

  @override
  Future<OrderEntity> getOrderById(String orderId) {
    return remoteDataSource.getOrderById(orderId);
  }

  @override
  Future<List<OrderEntity>> getMyOrders({int page = 1, int limit = 10}) {
    return remoteDataSource.getMyOrders(page: page, limit: limit);
  }

  @override
  Future<OrderEntity> cancelOrder(String orderId) {
    return remoteDataSource.cancelOrder(orderId);
  }
}
