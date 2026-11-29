import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// Tombol neubrutalism sesuai `docs/01-design/ui-ux/design.md` §5 & §14:
/// sudut siku 0, border 2dp, bayangan keras tanpa blur, dan bergeser
/// (+3px, +3px) dengan bayangan hilang saat ditekan (menghormati reduced motion).
class NbCheckoutButton extends StatefulWidget {
  final Widget child;
  final VoidCallback? onPressed;
  final Color color;
  final double height;
  final double shadowOffset;
  final String? semanticLabel;
  final EdgeInsetsGeometry padding;

  const NbCheckoutButton({
    super.key,
    required this.child,
    required this.onPressed,
    this.color = AppColors.nbYellow,
    this.height = 50,
    this.shadowOffset = 4,
    this.semanticLabel,
    this.padding = const EdgeInsets.symmetric(horizontal: 16),
  });

  @override
  State<NbCheckoutButton> createState() => _NbCheckoutButtonState();
}

class _NbCheckoutButtonState extends State<NbCheckoutButton> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onPressed != null;
    final disableAnimations =
        MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    final activeShadow = enabled && !_isPressed ? widget.shadowOffset : 0.0;
    final translateOffset = enabled && _isPressed
        ? Offset(widget.shadowOffset.clamp(0, 3), widget.shadowOffset.clamp(0, 3))
        : Offset.zero;

    return Semantics(
      button: true,
      enabled: enabled,
      label: widget.semanticLabel,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: enabled ? (_) => setState(() => _isPressed = true) : null,
        onTapUp: enabled
            ? (_) {
                setState(() => _isPressed = false);
                widget.onPressed?.call();
              }
            : null,
        onTapCancel: enabled ? () => setState(() => _isPressed = false) : null,
        child: AnimatedContainer(
          duration: disableAnimations
              ? Duration.zero
              : const Duration(milliseconds: 100),
          curve: Curves.easeOut,
          transform: Matrix4.translationValues(
            translateOffset.dx,
            translateOffset.dy,
            0,
          ),
          height: widget.height,
          padding: widget.padding,
          alignment: Alignment.center,
          decoration: AppTheme.brutalBox(
            color: enabled ? widget.color : AppColors.nbMuted,
            borderColor: enabled ? AppColors.nbBlack : AppColors.nbDisabledText,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: activeShadow,
          ),
          child: widget.child,
        ),
      ),
    );
  }
}
