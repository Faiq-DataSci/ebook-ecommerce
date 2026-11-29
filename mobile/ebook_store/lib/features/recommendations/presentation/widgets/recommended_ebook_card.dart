import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/constants/app_assets.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../cart/domain/entities/cart_item.dart';
import '../../../cart/presentation/providers/cart_provider.dart';
import '../../../catalog/presentation/pages/ebook_detail_screen.dart';
import '../../../home/data/models/recommended_ebook_model.dart';

/// Kartu e-book pada halaman `Rekomendasi E-Book Terbaik`.
/// Tidak menampilkan label SPK SAW, tingkat kecocokan, maupun skor.
class RecommendedEbookCard extends ConsumerWidget {
  final RecommendedEbookModel item;

  const RecommendedEbookCard({super.key, required this.item});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isTopOne = item.rank == 1;

    return Container(
      key: Key('recommended_book_card_${item.rank}'),
      margin: const EdgeInsets.only(bottom: 14),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          // Top rank & category strip
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: isTopOne ? AppColors.nbYellow : AppColors.nbPaper,
              border: const Border(
                bottom: BorderSide(
                  color: AppColors.nbBlack,
                  width: AppTheme.borderDefault,
                ),
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.nbWhite,
                    border: Border.all(
                      color: AppColors.nbBlack,
                      width: AppTheme.borderThin,
                    ),
                  ),
                  child: Text(
                    isTopOne ? '#1 TERBAIK' : 'PILIHAN #${item.rank}',
                    style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 10.5),
                  ),
                ),
                const SizedBox(width: 8),
                Flexible(
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.nbBlue,
                      border: Border.all(
                        color: AppColors.nbBlack,
                        width: AppTheme.borderThin,
                      ),
                    ),
                    child: Text(
                      item.categoryName.toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 10),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Main Content
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Container(
                  width: 72,
                  height: 104,
                  decoration: AppTheme.brutalBox(
                    color: AppColors.surfaceContainer,
                    borderColor: AppColors.nbBlack,
                    borderWidth: AppTheme.borderDefault,
                    shadowOffset: 2,
                  ),
                  child: _buildCover(),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        item.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        item.author,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.bodySm(
                          AppColors.nbTextMuted,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: <Widget>[
                          if (item.ratingAvg > 0) ...<Widget>[
                            const Icon(
                              Icons.star,
                              size: 15,
                              color: AppColors.nbBlack,
                            ),
                            const SizedBox(width: 3),
                            Text(
                              item.ratingAvg.toStringAsFixed(1),
                              style: AppTheme.dataMono(
                                AppColors.nbBlack,
                                fontSize: 12,
                              ),
                            ),
                            const SizedBox(width: 10),
                          ],
                          Text(
                            item.formattedPrice,
                            style: AppTheme.dataMono(
                              AppColors.nbBlack,
                              fontSize: 13.5,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Action buttons
          Container(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
            child: Row(
              children: <Widget>[
                Expanded(
                  child: InkWell(
                    key: Key('recommended_detail_btn_${item.rank}'),
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) =>
                              EbookDetailScreen(ebookId: item.ebookId),
                        ),
                      );
                    },
                    child: Container(
                      height: 38,
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbWhite,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 2,
                      ),
                      child: Text(
                        'DETAIL BUKU',
                        style: AppTheme.labelSm(
                          AppColors.nbBlack,
                          fontSize: 11,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                InkWell(
                  key: Key('recommended_add_cart_btn_${item.rank}'),
                  onTap: () {
                    final cartItem = CartItem(
                      id: item.ebookId,
                      title: item.title,
                      author: item.author,
                      pageCount: 0,
                      category: item.categoryName,
                      coverUrl: item.coverUrl,
                      price: item.price,
                      ratingAvg: item.ratingAvg,
                      isSelected: true,
                    );
                    ref.read(cartProvider.notifier).addItem(cartItem);

                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        backgroundColor: AppColors.nbGreen,
                        content: Text(
                          '${item.title} ditambahkan ke keranjang!',
                          style: const TextStyle(
                            color: AppColors.nbBlack,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    );
                  },
                  child: Container(
                    height: 38,
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    alignment: Alignment.center,
                    decoration: AppTheme.brutalBox(
                      color: AppColors.nbYellow,
                      borderColor: AppColors.nbBlack,
                      borderWidth: AppTheme.borderDefault,
                      shadowOffset: 2,
                    ),
                    child: Row(
                      children: <Widget>[
                        const Icon(
                          Icons.add_shopping_cart,
                          size: 16,
                          color: AppColors.nbBlack,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          '+ BELI',
                          style: AppTheme.labelSm(
                            AppColors.nbBlack,
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCover() {
    final url = item.coverUrl ?? '';
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return Image.network(
        url,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) =>
            StitchBookCover(assetKey: url, title: item.title),
      );
    }
    return StitchBookCover(assetKey: url, title: item.title);
  }
}
