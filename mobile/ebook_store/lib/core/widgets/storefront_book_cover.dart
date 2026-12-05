import 'package:flutter/material.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_theme.dart';
import '../constants/app_assets.dart';

/// Komponen sampul e-book Neubrutalism yang selaras 1:1 dengan
/// `BookCoverArtwork.tsx` dan frame sampul pada `pengunjung-web`:
/// - Jika `coverUrl` berupa URL valid dari database admin (bukan placeholder) atau
///   aset tertanam valid: tampilkan gambar sampul + tag format `PDF` di sudut kiri bawah.
/// - Jika belum ada cover atau gagal dimuat: tampilkan tipografi sampul Neubrutalism
///   berwarna deterministik berbasis hash ID e-book (sama seperti `pengunjung-web`).
class StorefrontBookCover extends StatelessWidget {
  final String bookId;
  final String title;
  final String author;
  final String? coverUrl;
  final bool compact;
  final bool showPdfTag;
  final double shadowOffset;

  const StorefrontBookCover({
    super.key,
    required this.bookId,
    required this.title,
    required this.author,
    this.coverUrl,
    this.compact = false,
    this.showPdfTag = true,
    this.shadowOffset = 2,
  });

  static const List<Color> _accentPalette = <Color>[
    AppColors.nbYellow,
    AppColors.nbBlue,
    AppColors.nbGreen,
    AppColors.nbOrange,
    AppColors.nbPink,
  ];

  Color _resolveAccentColor() {
    final seed = bookId.trim().isNotEmpty ? bookId.trim() : title.trim();
    var hash = 0;
    for (var i = 0; i < seed.length; i++) {
      hash = ((hash * 31) + seed.codeUnitAt(i)) & 0x7fffffff;
    }
    return _accentPalette[hash % _accentPalette.length];
  }

  bool _isUsableNetworkUrl(String url) {
    final lower = url.toLowerCase();
    final isHttp = lower.startsWith('http://') || lower.startsWith('https://');
    if (!isHttp) return false;
    return !lower.contains('placeholders') && !lower.contains('placeholder.');
  }

  @override
  Widget build(BuildContext context) {
    final trimmedUrl = (coverUrl ?? '').trim();
    final hasEmbedded =
        trimmedUrl.isNotEmpty && AppAssets.getEmbeddedBytes(trimmedUrl) != null;
    final hasNetwork = trimmedUrl.isNotEmpty && _isUsableNetworkUrl(trimmedUrl);

    return Container(
      decoration: AppTheme.brutalBox(
        color: AppColors.nbMuted,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: shadowOffset,
      ),
      clipBehavior: Clip.hardEdge,
      child: hasEmbedded
          ? _wrapPhotoWithFormatTag(
              StitchBookCover(
                assetPath: trimmedUrl,
                semanticLabel: 'Sampul $title',
              ),
            )
          : hasNetwork
          ? _wrapPhotoWithFormatTag(
              Image.network(
                trimmedUrl,
                fit: BoxFit.cover,
                width: double.infinity,
                height: double.infinity,
                errorBuilder: (_, _, _) => _buildTypographyArtwork(),
              ),
            )
          : _buildTypographyArtwork(),
    );
  }

  Widget _wrapPhotoWithFormatTag(Widget imageWidget) {
    return Stack(
      fit: StackFit.expand,
      children: <Widget>[
        imageWidget,
        if (showPdfTag)
          Positioned(
            bottom: 6,
            left: 6,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
              decoration: BoxDecoration(
                color: AppColors.nbPaper,
                border: Border.all(
                  color: AppColors.nbBlack,
                  width: AppTheme.borderThin,
                ),
              ),
              child: Text(
                'PDF',
                style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 9.5),
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildTypographyArtwork() {
    final accent = _resolveAccentColor();
    final cleanTitle = title.trim().isNotEmpty ? title.trim() : 'BUKUKITA';
    final cleanAuthor = author.trim().isNotEmpty
        ? author.trim()
        : 'Penulis BUKUKITA';

    return LayoutBuilder(
      builder: (context, constraints) {
        final isTiny =
            constraints.maxWidth < 92 || constraints.maxHeight < 126;
        final pad = isTiny ? 5.0 : (compact ? 6.5 : 10.0);
        final titleFontSize = isTiny ? 9.0 : (compact ? 10.5 : 13.0);
        final authorFontSize = isTiny ? 8.0 : (compact ? 9.0 : 10.5);
        final tagFontSize = isTiny ? 7.5 : 8.5;

        return Container(
          color: accent,
          padding: EdgeInsets.all(pad),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              // Header format row + divider (`nb-cover-art-header`)
              Container(
                padding: EdgeInsets.only(bottom: isTiny ? 3 : 4),
                decoration: const BoxDecoration(
                  border: Border(
                    bottom: BorderSide(color: AppColors.nbBlack, width: 1.5),
                  ),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: <Widget>[
                    Container(
                      padding: EdgeInsets.symmetric(
                        horizontal: isTiny ? 3.5 : 4.5,
                        vertical: 1,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.nbWhite,
                        border: Border.all(
                          color: AppColors.nbBlack,
                          width: 1.2,
                        ),
                      ),
                      child: Text(
                        'PDF',
                        style: AppTheme.dataMono(
                          AppColors.nbBlack,
                          fontSize: tagFontSize,
                        ),
                      ),
                    ),
                    if (!isTiny && !compact)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 4.5,
                          vertical: 1,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.nbPaper,
                          border: Border.all(
                            color: AppColors.nbBlack,
                            width: 1.2,
                          ),
                        ),
                        child: Text(
                          'E-BOOK',
                          style: AppTheme.dataMono(
                            AppColors.nbBlack,
                            fontSize: tagFontSize,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              // White bordered title plaque (`nb-cover-art-titlebox`)
              Expanded(
                child: Center(
                  child: Container(
                    width: double.infinity,
                    margin: EdgeInsets.symmetric(vertical: isTiny ? 3 : 5),
                    padding: EdgeInsets.symmetric(
                      horizontal: isTiny ? 4 : 6,
                      vertical: isTiny ? 3 : 5,
                    ),
                    decoration: AppTheme.brutalBox(
                      color: AppColors.nbWhite,
                      borderColor: AppColors.nbBlack,
                      borderWidth: 1.5,
                      shadowOffset: isTiny ? 1.5 : 2,
                    ),
                    child: Text(
                      cleanTitle.toUpperCase(),
                      maxLines: isTiny ? 2 : 3,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.left,
                      style: AppTheme.labelSm(
                        AppColors.nbBlack,
                        fontSize: titleFontSize,
                      ).copyWith(height: 1.15),
                    ),
                  ),
                ),
              ),
              // Bottom paper author bar (`nb-cover-art-authorbox`)
              Container(
                padding: EdgeInsets.symmetric(
                  horizontal: isTiny ? 4 : 6,
                  vertical: isTiny ? 2 : 3,
                ),
                decoration: BoxDecoration(
                  color: AppColors.nbPaper,
                  border: Border.all(color: AppColors.nbBlack, width: 1.5),
                ),
                child: Text(
                  cleanAuthor,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.labelSm(
                    AppColors.nbBlack,
                    fontSize: authorFontSize,
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
