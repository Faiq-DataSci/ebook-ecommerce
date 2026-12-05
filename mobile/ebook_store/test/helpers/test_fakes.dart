import 'package:ebook_store/features/auth/data/datasources/auth_remote_datasource.dart';
import 'package:ebook_store/features/auth/data/models/user_model.dart';
import 'package:ebook_store/features/auth/domain/entities/auth_failure.dart';
import 'package:ebook_store/features/auth/domain/entities/user_entity.dart';
import 'package:ebook_store/features/auth/domain/repositories/auth_repository.dart';
import 'package:ebook_store/features/auth/presentation/providers/auth_state.dart';
import 'package:ebook_store/features/cart/data/datasources/cart_local_datasource.dart';
import 'package:ebook_store/features/cart/domain/entities/cart_item.dart';
import 'package:ebook_store/features/catalog/domain/entities/catalog_category.dart';
import 'package:ebook_store/features/catalog/domain/entities/catalog_ebook.dart';
import 'package:ebook_store/features/catalog/domain/entities/catalog_failure.dart';
import 'package:ebook_store/features/catalog/domain/entities/catalog_filter.dart';
import 'package:ebook_store/features/catalog/domain/entities/catalog_page.dart';
import 'package:ebook_store/features/catalog/domain/repositories/catalog_repository.dart';
import 'package:ebook_store/features/checkout/domain/entities/order_entity.dart';
import 'package:ebook_store/features/checkout/domain/entities/payment_entity.dart';
import 'package:ebook_store/features/checkout/domain/repositories/checkout_repository.dart';
import 'package:ebook_store/features/home/data/models/recommended_ebook_model.dart';
import 'package:ebook_store/features/home/domain/models/ebook.dart';
import 'package:ebook_store/features/home/domain/repositories/recommendation_repository.dart';
import 'package:ebook_store/features/library/data/datasources/library_remote_datasource.dart';
import 'package:ebook_store/features/library/data/models/ebook_access_model.dart';
import 'package:ebook_store/features/library/data/models/signed_url_model.dart';
import 'package:ebook_store/features/profile_transactions/domain/entities/user_profile_entity.dart';
import 'package:ebook_store/features/profile_transactions/domain/repositories/profile_repository.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ebook_store/features/auth/presentation/providers/auth_provider.dart';
import 'package:ebook_store/features/cart/presentation/providers/cart_provider.dart';
import 'package:ebook_store/features/catalog/presentation/providers/catalog_provider.dart';
import 'package:ebook_store/features/checkout/presentation/providers/checkout_provider.dart';
import 'package:ebook_store/features/home/presentation/providers/home_provider.dart';
import 'package:ebook_store/features/library/presentation/providers/library_provider.dart';
import 'package:ebook_store/features/profile_transactions/presentation/providers/profile_transactions_providers.dart';

/// Shared test-only fixtures & fakes (strictly inside `test/`, never in `lib/`).

const testCatalogCategories = <CatalogCategory>[
  CatalogCategory(id: 'cat-tek', name: 'Teknologi & AI'),
  CatalogCategory(id: 'cat-des', name: 'Desain & UI/UX'),
  CatalogCategory(id: 'cat-bis', name: 'Bisnis & Finansial'),
];

const testCatalogEbooks = <CatalogEbook>[
  CatalogEbook(
    id: 'eb-001',
    title: 'Arsitektur Cloud & DevOps: Prinsip & Praktik Sistem Terdistribusi',
    author: 'Hendra Wijaya',
    description: 'Panduan lengkap membangun sistem cloud skala produksi.',
    price: 65000,
    categoryId: 'cat-tek',
    categoryName: 'Teknologi & AI',
    pageCount: 450,
    publishedYear: 2025,
    ratingAvg: 4.8,
    salesCount: 120,
  ),
  CatalogEbook(
    id: 'eb-007',
    title: 'Desain Sistem Modern',
    author: 'Ahmad Fauzi',
    description: 'Arsitektur perangkat lunak untuk skalabilitas tinggi.',
    price: 68000,
    categoryId: 'cat-tek',
    categoryName: 'Teknologi & AI',
    pageCount: 380,
    publishedYear: 2026,
    ratingAvg: 4.9,
    salesCount: 210,
  ),
  CatalogEbook(
    id: 'eb-008',
    title: 'Psikologi Produk Digital',
    author: 'Sarah Utami',
    description: 'Memahami perilaku pengguna dalam produk digital.',
    price: 49000,
    categoryId: 'cat-des',
    categoryName: 'Desain & UI/UX',
    pageCount: 260,
    publishedYear: 2025,
    ratingAvg: 4.7,
    salesCount: 95,
  ),
];

const testCartItems = <CartItem>[
  CartItem(
    id: 'eb-001',
    title: 'Arsitektur Cloud & DevOps: Prinsip & Praktik Sistem Terdistribusi',
    author: 'Hendra Wijaya',
    pageCount: 450,
    category: 'Teknologi & AI',
    price: 65000,
    ratingAvg: 4.8,
  ),
  CartItem(
    id: 'eb-007',
    title: 'Desain Sistem Modern',
    author: 'Ahmad Fauzi',
    pageCount: 380,
    category: 'Teknologi & AI',
    price: 68000,
    ratingAvg: 4.9,
  ),
];

class TestAuthRemoteDataSource implements AuthRemoteDataSource {
  final Set<String> registeredEmails = <String>{
    'pelanggan@ebookstore.com',
    'admin@ebookstore.com',
  };

  @override
  Future<UserModel> login({
    required String email,
    required String password,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 50));
    final clean = email.trim().toLowerCase();
    if (clean == 'network-error@test.com' ||
        clean == 'jaringan@ebookstore.com') {
      throw AuthFailure.networkError();
    }
    if (clean == 'server-error@test.com' || clean == 'server@ebookstore.com') {
      throw AuthFailure.serverError();
    }
    if (clean == 'request-error@test.com') {
      throw AuthFailure.requestError();
    }
    if (clean == 'pelanggan@ebookstore.com' && password == 'password123') {
      return const UserModel(
        id: 'test-cust-001',
        email: 'pelanggan@ebookstore.com',
        fullName: 'Ahmad Fauzi',
        role: UserRole.customer,
        isActive: true,
        token: 'test-jwt-customer',
      );
    }
    if (clean == 'admin@ebookstore.com' && password == 'admin12345') {
      return const UserModel(
        id: 'test-admin-001',
        email: 'admin@ebookstore.com',
        fullName: 'Admin Utama',
        role: UserRole.admin,
        isActive: true,
        token: 'test-jwt-admin',
      );
    }
    throw AuthFailure.invalidCredentials(
      title: 'Kredensial Belum Terdaftar',
      message: 'Email atau kata sandi tidak cocok.',
    );
  }

  @override
  Future<UserModel> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 50));
    final clean = email.trim().toLowerCase();
    if (registeredEmails.contains(clean)) {
      throw AuthFailure.invalidInput(
        title: 'Email Sudah Terdaftar',
        message: 'Alamat email telah terdaftar. Gunakan email lain.',
      );
    }
    registeredEmails.add(clean);
    return UserModel(
      id: 'test-new-user',
      email: clean,
      fullName: fullName.trim(),
      role: UserRole.customer,
      isActive: true,
      token: 'test-jwt-new',
    );
  }
}

class TestCatalogRepository implements CatalogRepository {
  List<CatalogCategory> categories;
  List<CatalogEbook> books;
  bool shouldFail;

  TestCatalogRepository({
    List<CatalogCategory>? categories,
    List<CatalogEbook>? books,
    this.shouldFail = false,
  }) : categories = categories ?? testCatalogCategories,
       books = books ?? testCatalogEbooks;

  @override
  Future<List<CatalogCategory>> getCategories() async {
    if (shouldFail) throw const CatalogFailure.network();
    return categories;
  }

  @override
  Future<CatalogPage> getEbooks({
    required CatalogFilter filter,
    int page = 1,
    int limit = 10,
  }) async {
    if (shouldFail) throw const CatalogFailure.network();
    final filtered = filter.apply(books);
    return CatalogPage(
      items: filtered,
      page: page,
      limit: limit,
      total: filtered.length,
      totalPages: 1,
    );
  }

  @override
  Future<CatalogEbook> getEbookById(String id) async {
    if (shouldFail) throw const CatalogFailure.network();
    final found = books.where((b) => b.id == id).firstOrNull;
    if (found != null) return found;
    throw const CatalogFailure.notFound();
  }
}

const testRecommendedEbooks = <RecommendedEbookModel>[
  RecommendedEbookModel(
    rank: 1,
    ebookId: 'eb-007',
    title: 'Desain Sistem Modern',
    author: 'Ahmad Fauzi',
    price: 68000,
    categoryName: 'Teknologi & AI',
    ratingAvg: 4.9,
    salesCount: 210,
  ),
  RecommendedEbookModel(
    rank: 2,
    ebookId: 'eb-001',
    title: 'Arsitektur Cloud & DevOps: Prinsip & Praktik Sistem Terdistribusi',
    author: 'Hendra Wijaya',
    price: 65000,
    categoryName: 'Teknologi & AI',
    ratingAvg: 4.8,
    salesCount: 120,
  ),
];

class TestRecommendationRepository implements RecommendationRepository {
  List<RecommendedEbookModel> items;
  bool shouldFail;

  TestRecommendationRepository({
    this.items = testRecommendedEbooks,
    this.shouldFail = false,
  });

  @override
  Future<Ebook?> getFeaturedBestEbook({String? categoryId}) async {
    if (shouldFail) throw Exception('Gagal memuat rekomendasi');
    if (items.isEmpty) return null;
    return items.first.toEbook();
  }

  @override
  Future<List<RecommendedEbookModel>> getBestRecommendations({
    String? categoryId,
    int limit = 10,
  }) async {
    if (shouldFail) throw Exception('Gagal memuat rekomendasi');
    return items;
  }
}

class TestCartLocalDataSource implements CartLocalDataSource {
  List<CartItem>? items;

  TestCartLocalDataSource({List<CartItem>? initialItems})
    : items = initialItems != null ? List<CartItem>.from(initialItems) : null;

  @override
  Future<void> clearCart() async {
    items = <CartItem>[];
  }

  @override
  Future<List<CartItem>?> getCartItems() async => items;

  @override
  Future<void> saveCartItems(List<CartItem> nextItems) async {
    items = List<CartItem>.from(nextItems);
  }
}

class TestCheckoutRepository implements CheckoutRepository {
  final List<OrderEntity> orders = <OrderEntity>[];
  OrderStatusEnum nextOrderStatus;

  TestCheckoutRepository({this.nextOrderStatus = OrderStatusEnum.pending});

  @override
  Future<OrderEntity> createOrder(List<String> ebookIds) async {
    final now = DateTime.now();
    final order = OrderEntity(
      id: 'ord-test-${orders.length + 1}',
      userId: 'usr-test-1',
      orderNumber: 'ORD-TEST-${1000 + orders.length + 1}',
      totalAmount: 133000,
      status: nextOrderStatus,
      expiresAt: now.add(const Duration(hours: 24)),
      createdAt: now,
      items: ebookIds
          .map(
            (id) => OrderItemEntity(
              id: 'item-$id',
              ebookId: id,
              unitPrice: 66500,
              title: 'E-Book $id',
              author: 'Penulis',
            ),
          )
          .toList(),
      payments: <PaymentEntity>[
        PaymentEntity(
          id: 'pay-test-1',
          orderId: 'ord-test-${orders.length + 1}',
          provider: 'xendit',
          paymentMethod: 'QRIS',
          amount: 133000,
          status: nextOrderStatus == OrderStatusEnum.paid
              ? PaymentStatusEnum.verified
              : PaymentStatusEnum.pending,
          externalRef: 'PAY-ORD-TEST-1001',
          qrString: '00020101021226580016ID.CO.XENDIT.WWW',
        ),
      ],
    );
    orders.add(order);
    return order;
  }

  @override
  Future<OrderEntity> getOrderById(String orderId) async {
    return orders.firstWhere((o) => o.id == orderId);
  }

  @override
  Future<List<OrderEntity>> getMyOrders({int page = 1, int limit = 10}) async {
    return List<OrderEntity>.from(orders);
  }

  @override
  Future<OrderEntity> cancelOrder(String orderId) async {
    final index = orders.indexWhere((o) => o.id == orderId);
    if (index == -1) {
      throw Exception('Pesanan tidak ditemukan');
    }
    final cancelled = orders[index].copyWith(status: OrderStatusEnum.cancelled);
    orders[index] = cancelled;
    return cancelled;
  }
}

class TestLibraryRemoteDataSource implements LibraryRemoteDataSource {
  final Duration delay;
  final Set<String> revokedIds = <String>{
    '00000000-0000-0000-0000-000000000103',
  };
  final Set<String> expiredIds = <String>{};
  bool shouldThrow500 = false;

  TestLibraryRemoteDataSource({this.delay = Duration.zero});

  void forceExpire(String ebookId) => expiredIds.add(ebookId);
  void forceRevoke(String ebookId) => revokedIds.add(ebookId);
  void force500() => shouldThrow500 = true;
  void restoreAccess(String ebookId) {
    expiredIds.remove(ebookId);
    revokedIds.remove(ebookId);
    shouldThrow500 = false;
  }

  @override
  Future<List<EbookAccessModel>> getMyLibrary() async {
    if (delay > Duration.zero) {
      await Future<void>.delayed(delay);
    }
    final now = DateTime.now();
    return <EbookAccessModel>[
      EbookAccessModel(
        id: 'acc-001',
        ebookId: '00000000-0000-0000-0000-000000000101',
        title: 'Pemrograman Flutter & Clean Architecture',
        author: 'Raden Saleh',
        grantedAt: now,
        isRevoked: revokedIds.contains('00000000-0000-0000-0000-000000000101'),
        totalPages: 50,
        currentPage: 12,
      ),
      EbookAccessModel(
        id: 'acc-002',
        ebookId: '00000000-0000-0000-0000-000000000102',
        title: 'Desain Sistem Modern',
        author: 'Ahmad Fauzi',
        grantedAt: now,
        isRevoked: revokedIds.contains('00000000-0000-0000-0000-000000000102'),
        totalPages: 48,
        currentPage: 5,
      ),
      EbookAccessModel(
        id: 'acc-003',
        ebookId: '00000000-0000-0000-0000-000000000103',
        title: 'Sistem Pendukung Keputusan SAW Terapan',
        author: 'Dr. Hendra',
        grantedAt: now,
        isRevoked: revokedIds.contains('00000000-0000-0000-0000-000000000103'),
        totalPages: 40,
        currentPage: 0,
      ),
    ];
  }

  @override
  Future<SignedUrlModel> getSignedAccessUrl(String ebookId) async {
    if (shouldThrow500) {
      throw SignedUrlGenerationFailedException(
        'Gagal menyiapkan akses baca e-book sementara.',
      );
    }
    if (revokedIds.contains(ebookId)) {
      throw EbookAccessDeniedException(
        'Anda tidak memiliki akses aktif untuk e-book ini atau hak akses telah dicabut.',
      );
    }
    final isExp = expiredIds.contains(ebookId);
    return SignedUrlModel(
      ebookId: ebookId,
      title: 'Pemrograman Flutter & Clean Architecture',
      signedUrl: 'https://example.supabase.co/storage/v1/object/sign/test.pdf',
      expiresInSeconds: isExp ? 0 : 300,
      issuedAt: isExp
          ? DateTime.now().subtract(const Duration(seconds: 600))
          : DateTime.now(),
    );
  }

  @override
  Future<bool> checkOwnership(String ebookId) async {
    final items = await getMyLibrary();
    return items.any((e) => e.ebookId == ebookId && e.isActive);
  }
}

class TestProfileRepository implements ProfileRepository {
  UserProfileEntity profile;

  TestProfileRepository({
    this.profile = const UserProfileEntity(
      id: 'usr-001',
      email: 'ahmad@example.com',
      fullName: 'Ahmad Fauzi',
      phone: '081234567890',
    ),
  });

  @override
  Future<UserProfileEntity> getProfile() async => profile;

  @override
  Future<UserProfileEntity> updateProfile({
    String? fullName,
    String? phone,
  }) async {
    profile = profile.copyWith(fullName: fullName, phone: phone);
    return profile;
  }
}

/// Default authenticated customer fixture for widget tests covering
/// protected customer flows (Cart, Checkout, Library, Akun).
const testAuthenticatedCustomer = UserEntity(
  id: 'test-cust-001',
  email: 'pelanggan@ebookstore.com',
  fullName: 'Ahmad Fauzi',
  role: UserRole.customer,
  isActive: true,
);

/// Default provider overrides for widget tests so no real network calls occur.
List<Override> buildTestProviderOverrides({
  CatalogRepository? catalogRepo,
  RecommendationRepository? recommendationRepo,
  CartLocalDataSource? cartLocalDs,
  CheckoutRepository? checkoutRepo,
  LibraryRemoteDataSource? libraryDs,
  ProfileRepository? profileRepo,
  AuthRemoteDataSource? authRemoteDs,
  AuthRepository? authRepo,
  UserEntity? authenticatedUser,
}) {
  return <Override>[
    catalogRepositoryProvider.overrideWithValue(
      catalogRepo ?? TestCatalogRepository(),
    ),
    recommendationRepositoryProvider.overrideWithValue(
      recommendationRepo ?? TestRecommendationRepository(),
    ),
    cartLocalDataSourceProvider.overrideWithValue(
      cartLocalDs ?? TestCartLocalDataSource(initialItems: testCartItems),
    ),
    checkoutRepositoryProvider.overrideWithValue(
      checkoutRepo ?? TestCheckoutRepository(),
    ),
    libraryRemoteDataSourceProvider.overrideWithValue(
      libraryDs ?? TestLibraryRemoteDataSource(),
    ),
    profileRepositoryProvider.overrideWithValue(
      profileRepo ?? TestProfileRepository(),
    ),
    authRemoteDataSourceProvider.overrideWithValue(
      authRemoteDs ?? TestAuthRemoteDataSource(),
    ),
    if (authRepo != null) authRepositoryProvider.overrideWithValue(authRepo),
    if (authenticatedUser != null)
      authNotifierProvider.overrideWith((ref) {
        final repository = ref.watch(authRepositoryProvider);
        return AuthNotifier(
          repository,
          initialState: AuthState.authenticated(authenticatedUser),
        );
      }),
  ];
}
