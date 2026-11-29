import 'package:flutter/material.dart';
import '../../../../core/utils/rupiah_formatter.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../cart/domain/entities/cart_item.dart';
import '../../domain/entities/order_entity.dart';
import 'order_status_badge.dart';

/// Kartu Ringkasan Pesanan (Zona C) mengikuti `design.md` §2.1, §5.3 & `10-checkout-screen.png`:
/// - Jika `order` tersedia, header menampilkan nomor pesanan (`Space Mono`) + `OrderStatusBadge`.
/// - Teks selalu hitam di atas latar terang (tanpa teks warna aksen di atas putih).
class OrderSummaryCard extends StatelessWidget {
  final List<CartItem>? cartItems;
  final OrderEntity? order;

  const OrderSummaryCard({super.key, this.cartItems, this.order});

  @override
  Widget build(BuildContext context) {
    final int total =
        order?.totalAmount ??
        (cartItems?.fold<int>(0, (sum, i) => sum + i.price) ?? 0);
    final int count = order?.items.length ?? cartItems?.length ?? 0;

    return Container(
      key: const Key('order_summary_card'),
      padding: const EdgeInsets.all(16),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          if (order != null)
            Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: <Widget>[
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        'NOMOR PESANAN',
                        style: AppTheme.labelSm(
                          AppColors.nbTextMuted,
                          fontSize: 10,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        order!.orderNumber,
                        key: const Key('checkout_order_number_text'),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.dataMono(
                          AppColors.nbBlack,
                          fontSize: 13.5,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                OrderStatusBadge(orderStatus: order!.status),
              ],
            )
          else
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                Expanded(
                  child: Text(
                    'RINGKASAN PESANAN',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: AppTheme.brutalBox(
                    color: AppColors.nbPaper,
                    borderColor: AppColors.nbBlack,
                    borderWidth: AppTheme.borderDefault,
                    shadowOffset: 2,
                  ),
                  child: Text(
                    '$count E-BOOK',
                    style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 11),
                  ),
                ),
              ],
            ),

          const SizedBox(height: 12),
          Container(height: 2, color: AppColors.nbBlack),
          const SizedBox(height: 14),

          // Daftar Item E-Book
          if (order != null && order!.items.isNotEmpty) ...[
            for (int i = 0; i < order!.items.length; i++) ...[
              _buildItemRow(
                title: order!.items[i].title,
                author: order!.items[i].author,
                price: order!.items[i].formattedUnitPrice,
              ),
              if (i < order!.items.length - 1) const SizedBox(height: 12),
            ],
          ] else if (cartItems != null && cartItems!.isNotEmpty) ...[
            for (int i = 0; i < cartItems!.length; i++) ...[
              _buildItemRow(
                title: cartItems![i].title,
                author: cartItems![i].author,
                price: cartItems![i].formattedPrice,
              ),
              if (i < cartItems!.length - 1) const SizedBox(height: 12),
            ],
          ],

          const SizedBox(height: 14),
          Container(height: 2, color: AppColors.nbBlack),
          const SizedBox(height: 12),

          // Subtotal & Biaya Layanan
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Expanded(
                child: Text(
                  'Subtotal ($count e-book)',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 13),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                formatRupiah(total),
                style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 13),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Expanded(
                child: Text(
                  'Biaya Layanan Gateway',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 13),
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: AppColors.nbGreen,
                  border: Border.all(
                    color: AppColors.nbBlack,
                    width: AppTheme.borderDefault,
                  ),
                ),
                child: Text(
                  'Rp 0 (Gratis)',
                  style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 11),
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),
          Container(height: 2, color: AppColors.nbBlack),
          const SizedBox(height: 12),

          // Total Tagihan
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: <Widget>[
              Expanded(
                child: Text(
                  'TOTAL TAGIHAN',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.labelMd(AppColors.nbBlack),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                formatRupiah(total),
                key: const Key('order_summary_total_amount'),
                style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 18),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildItemRow({
    required String title,
    required String author,
    required String price,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Container(
          width: 28,
          height: 28,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.nbPaper,
            border: Border.all(
              color: AppColors.nbBlack,
              width: AppTheme.borderDefault,
            ),
          ),
          child: const Icon(
            Icons.menu_book_outlined,
            size: 15,
            color: AppColors.nbBlack,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Text(
                title,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 13),
              ),
              if (author.trim().isNotEmpty) ...[
                const SizedBox(height: 2),
                Text(
                  author,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 12),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(width: 10),
        Text(
          price,
          style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 13),
        ),
      ],
    );
  }
}
