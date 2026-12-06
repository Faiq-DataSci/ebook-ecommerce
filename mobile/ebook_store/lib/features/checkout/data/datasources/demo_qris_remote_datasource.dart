import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/entities/checkout_failure.dart';

enum DemoWalletSource {
  gopayDemo('GOPAY_DEMO', 'GoPay Demo', 'Saldo Uang Demo (Xendit Test Mode)'),
  danaDemo('DANA_DEMO', 'DANA Demo', 'Saldo Uang Demo (Xendit Test Mode)'),
  ovoDemo('OVO_DEMO', 'OVO Demo', 'Saldo Uang Demo (Xendit Test Mode)'),
  shopeePayDemo(
    'SHOPEEPAY_DEMO',
    'ShopeePay Demo',
    'Saldo Uang Demo (Xendit Test Mode)',
  );

  final String apiValue;
  final String label;
  final String subtitle;

  const DemoWalletSource(this.apiValue, this.label, this.subtitle);
}

@immutable
class DemoQrisStatus {
  final bool demoEnabled;
  final String provider;
  final bool isProductionGateway;
  final String label;

  const DemoQrisStatus({
    required this.demoEnabled,
    required this.provider,
    required this.isProductionGateway,
    required this.label,
  });

  static const DemoQrisStatus disabled = DemoQrisStatus(
    demoEnabled: false,
    provider: 'xendit',
    isProductionGateway: true,
    label: 'MODE PRODUKSI',
  );

  factory DemoQrisStatus.fromJson(Map<String, dynamic> json) {
    return DemoQrisStatus(
      demoEnabled: json['demoEnabled'] == true,
      provider: json['provider']?.toString() ?? 'xendit',
      isProductionGateway: json['isProductionGateway'] == true,
      label: json['label']?.toString() ?? '',
    );
  }
}

@immutable
class DemoQrisPayResult {
  final String status;
  final String orderId;
  final String orderNumber;
  final String externalRef;
  final String transactionCode;
  final int amount;
  final String message;

  const DemoQrisPayResult({
    required this.status,
    required this.orderId,
    required this.orderNumber,
    required this.externalRef,
    required this.transactionCode,
    required this.amount,
    required this.message,
  });

  factory DemoQrisPayResult.fromJson(Map<String, dynamic> json) {
    return DemoQrisPayResult(
      status: json['status']?.toString() ?? 'VERIFIED',
      orderId: json['orderId']?.toString() ?? '',
      orderNumber: json['orderNumber']?.toString() ?? '',
      externalRef: json['externalRef']?.toString() ?? '',
      transactionCode: json['transactionCode']?.toString() ?? '',
      amount: (json['amount'] as num?)?.toInt() ?? 0,
      message:
          json['message']?.toString() ??
          'Pembayaran QRIS demo berhasil diverifikasi.',
    );
  }
}

abstract class DemoQrisRemoteDataSource {
  Future<DemoQrisStatus> getStatus();

  Future<DemoQrisPayResult> payWithDemoWallet({
    required String code,
    required DemoWalletSource walletSource,
  });
}

/// Datasource QRIS Demo (Xendit Test Mode) yang terhubung ke endpoint backend
/// sama dengan `demoQris.service.ts` pada `pengunjung-web`:
/// - `GET /api/v1/payments/demo-qris/status`
/// - `POST /api/v1/payments/demo-qris/pay`
class DemoQrisRemoteDataSourceImpl implements DemoQrisRemoteDataSource {
  final Dio dio;

  const DemoQrisRemoteDataSourceImpl({required this.dio});

  Map<String, dynamic> _buildLookupField(String code) {
    final trimmed = code.trim();
    final upper = trimmed.toUpperCase();
    if (upper.startsWith('PAY-')) {
      return <String, dynamic>{'externalRef': trimmed};
    }
    if (upper.startsWith('ORD-')) {
      return <String, dynamic>{'orderNumber': trimmed};
    }
    return <String, dynamic>{'qrString': trimmed};
  }

  @override
  Future<DemoQrisStatus> getStatus() async {
    try {
      final response = await dio.get<Map<String, dynamic>>(
        '/payments/demo-qris/status',
      );
      final data = response.data?['data'];
      if (data is Map<String, dynamic>) {
        return DemoQrisStatus.fromJson(data);
      }
      return DemoQrisStatus.disabled;
    } catch (_) {
      return DemoQrisStatus.disabled;
    }
  }

  @override
  Future<DemoQrisPayResult> payWithDemoWallet({
    required String code,
    required DemoWalletSource walletSource,
  }) async {
    try {
      final response = await dio.post<Map<String, dynamic>>(
        '/payments/demo-qris/pay',
        data: <String, dynamic>{
          ..._buildLookupField(code),
          'walletSource': walletSource.apiValue,
        },
      );
      final data = response.data?['data'];
      if (data is Map<String, dynamic>) {
        return DemoQrisPayResult.fromJson(data);
      }
      throw const CheckoutFailure(
        message: 'Format respons pembayaran QRIS demo tidak dikenali.',
      );
    } on DioException catch (e) {
      final body = e.response?.data;
      String? msg;
      if (body is Map<String, dynamic>) {
        final err = body['error'];
        if (err is Map<String, dynamic> && err['message'] != null) {
          msg = err['message'].toString();
        }
        msg ??= body['message']?.toString();
      }
      throw CheckoutFailure(
        message: msg ?? 'Gagal memproses pembayaran QRIS demo.',
        statusCode: e.response?.statusCode,
      );
    }
  }
}

final demoQrisRemoteDataSourceProvider = Provider<DemoQrisRemoteDataSource>((
  ref,
) {
  return DemoQrisRemoteDataSourceImpl(dio: ref.watch(dioClientProvider));
});

final demoQrisStatusProvider = FutureProvider.autoDispose<DemoQrisStatus>((
  ref,
) {
  return ref.watch(demoQrisRemoteDataSourceProvider).getStatus();
});
