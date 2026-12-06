import 'dart:convert';
import 'dart:typed_data';

/// Encoder QR Code ISO/IEC 18004 pure-Dart (Byte mode, Versions 1..20,
/// Error Correction Level M dengan fallback otomatis ke Level L untuk payload
/// sangat panjang) agar QRIS Dinamis dirender lokal tanpa bergantung pada
/// layanan eksternal (`api.qrserver.com`).
class QrMatrix {
  final int size;
  final List<bool> modules;

  const QrMatrix({required this.size, required this.modules});

  bool isDark(int row, int col) => modules[row * size + col];
}

enum _QrEcLevel {
  low(formatBits: 1), // 01
  medium(formatBits: 0); // 00

  final int formatBits;
  const _QrEcLevel({required this.formatBits});
}

class _EcSpec {
  final int totalCodewords;
  final int ecPerBlock;
  final int blocksGroup1;
  final int dataPerBlock1;
  final int blocksGroup2;
  final int dataPerBlock2;

  const _EcSpec(
    this.totalCodewords,
    this.ecPerBlock,
    this.blocksGroup1,
    this.dataPerBlock1, [
    this.blocksGroup2 = 0,
    this.dataPerBlock2 = 0,
  ]);

  int get dataCodewords =>
      blocksGroup1 * dataPerBlock1 + blocksGroup2 * dataPerBlock2;
}

class QrMatrixEncoder {
  QrMatrixEncoder._();

  // Tabel spesifikasi ISO/IEC 18004 Version 1..20 untuk EC Level M
  static const List<_EcSpec> _specsM = <_EcSpec>[
    _EcSpec(26, 10, 1, 16), // V1
    _EcSpec(44, 16, 1, 28), // V2
    _EcSpec(70, 26, 1, 44), // V3
    _EcSpec(100, 18, 2, 32), // V4
    _EcSpec(134, 24, 2, 43), // V5
    _EcSpec(172, 16, 4, 27), // V6
    _EcSpec(196, 18, 4, 31), // V7
    _EcSpec(242, 22, 2, 38, 2, 39), // V8
    _EcSpec(292, 22, 3, 36, 2, 37), // V9
    _EcSpec(346, 26, 4, 43, 1, 44), // V10
    _EcSpec(404, 30, 1, 50, 4, 51), // V11
    _EcSpec(466, 22, 6, 36, 2, 37), // V12
    _EcSpec(532, 22, 8, 37, 1, 38), // V13
    _EcSpec(581, 24, 4, 40, 5, 41), // V14
    _EcSpec(655, 24, 5, 41, 5, 42), // V15
    _EcSpec(733, 28, 7, 45, 3, 46), // V16
    _EcSpec(815, 28, 10, 46, 1, 47), // V17
    _EcSpec(901, 26, 9, 43, 4, 44), // V18
    _EcSpec(991, 26, 3, 44, 11, 45), // V19
    _EcSpec(1085, 26, 3, 41, 13, 42), // V20
  ];

  // Tabel spesifikasi ISO/IEC 18004 Version 1..20 untuk EC Level L (fallback)
  static const List<_EcSpec> _specsL = <_EcSpec>[
    _EcSpec(26, 7, 1, 19), // V1
    _EcSpec(44, 10, 1, 34), // V2
    _EcSpec(70, 15, 1, 55), // V3
    _EcSpec(100, 20, 1, 80), // V4
    _EcSpec(134, 26, 1, 108), // V5
    _EcSpec(172, 18, 2, 68), // V6
    _EcSpec(196, 20, 2, 78), // V7
    _EcSpec(242, 24, 2, 97), // V8
    _EcSpec(292, 30, 2, 116), // V9
    _EcSpec(346, 18, 2, 68, 2, 69), // V10
    _EcSpec(404, 20, 4, 81), // V11
    _EcSpec(466, 24, 2, 92, 2, 93), // V12
    _EcSpec(532, 26, 4, 107), // V13
    _EcSpec(581, 30, 3, 115, 1, 116), // V14
    _EcSpec(655, 22, 5, 87, 1, 88), // V15
    _EcSpec(733, 24, 5, 98, 1, 99), // V16
    _EcSpec(815, 28, 1, 107, 5, 108), // V17
    _EcSpec(901, 30, 5, 120, 1, 121), // V18
    _EcSpec(991, 28, 3, 113, 4, 114), // V19
    _EcSpec(1085, 28, 3, 107, 5, 108), // V20
  ];

  // Koordinat pusat Alignment Pattern per Version 1..20 (ISO/IEC 18004 Annex E)
  static const List<List<int>> _alignmentCenters = <List<int>>[
    <int>[], // V1
    <int>[6, 18], // V2
    <int>[6, 22], // V3
    <int>[6, 26], // V4
    <int>[6, 30], // V5
    <int>[6, 34], // V6
    <int>[6, 22, 38], // V7
    <int>[6, 24, 42], // V8
    <int>[6, 26, 46], // V9
    <int>[6, 28, 50], // V10
    <int>[6, 30, 54], // V11
    <int>[6, 32, 58], // V12
    <int>[6, 34, 62], // V13
    <int>[6, 26, 46, 66], // V14
    <int>[6, 26, 48, 70], // V15
    <int>[6, 26, 50, 74], // V16
    <int>[6, 30, 54, 78], // V17
    <int>[6, 30, 56, 82], // V18
    <int>[6, 30, 58, 86], // V19
    <int>[6, 34, 62, 90], // V20
  ];

  // Remainder bits per Version 1..20 (ISO/IEC 18004 Table 1)
  static const List<int> _remainderBits = <int>[
    0, 7, 7, 7, 7, 7, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3,
  ];

  /// Meng-encode string (mis. payload QRIS Dinamis EMVCo) menjadi [QrMatrix].
  /// Mengembalikan `null` jika input kosong atau melebihi kapasitas V20.
  static QrMatrix? encode(String text) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return null;

    final bytes = Uint8List.fromList(utf8.encode(trimmed));

    // Pilih version minimum di EC Level M (sama dengan QrisQrCode.tsx di web)
    var ecLevel = _QrEcLevel.medium;
    var version = _selectVersion(bytes.length, _specsM);
    if (version == -1) {
      ecLevel = _QrEcLevel.low;
      version = _selectVersion(bytes.length, _specsL);
      if (version == -1) return null;
    }

    final spec = (ecLevel == _QrEcLevel.medium ? _specsM : _specsL)[version - 1];
    final codewords = _buildInterleavedCodewords(bytes, version, spec);
    final bits = _codewordsToBits(codewords, _remainderBits[version - 1]);

    final size = version * 4 + 17;
    final baseModules = List<bool>.filled(size * size, false);
    final isFunction = List<bool>.filled(size * size, false);

    _drawFunctionPatterns(version, size, baseModules, isFunction);
    _placeDataBits(size, bits, baseModules, isFunction);

    // Evaluasi 8 mask pattern sesuai ISO/IEC 18004 §7.8.3
    List<bool>? bestModules;
    var bestPenalty = 1 << 30;
    for (var mask = 0; mask < 8; mask++) {
      final candidate = List<bool>.from(baseModules);
      _applyMask(size, mask, candidate, isFunction);
      _drawFormatBits(size, ecLevel, mask, candidate);
      if (version >= 7) {
        _drawVersionBits(version, size, candidate);
      }
      final penalty = _computePenaltyScore(size, candidate);
      if (penalty < bestPenalty) {
        bestPenalty = penalty;
        bestModules = candidate;
      }
    }

    return QrMatrix(size: size, modules: bestModules!);
  }

  static int _selectVersion(int byteCount, List<_EcSpec> specs) {
    for (var v = 1; v <= specs.length; v++) {
      final countBits = v <= 9 ? 8 : 16;
      final neededBits = 4 + countBits + byteCount * 8;
      final capacityBits = specs[v - 1].dataCodewords * 8;
      if (neededBits <= capacityBits) {
        return v;
      }
    }
    return -1;
  }

  static Uint8List _buildInterleavedCodewords(
    Uint8List dataBytes,
    int version,
    _EcSpec spec,
  ) {
    final bitBuffer = <int>[];

    void appendBits(int value, int length) {
      for (var i = length - 1; i >= 0; i--) {
        bitBuffer.add((value >> i) & 1);
      }
    }

    // Mode indicator: Byte mode = 0100
    appendBits(0x4, 4);
    // Character count indicator: 8 bits (V1..9) atau 16 bits (V10..20)
    appendBits(dataBytes.length, version <= 9 ? 8 : 16);
    for (final b in dataBytes) {
      appendBits(b, 8);
    }

    final totalDataBits = spec.dataCodewords * 8;
    // Terminator up to 4 zero bits
    final terminatorLen = (totalDataBits - bitBuffer.length).clamp(0, 4);
    for (var i = 0; i < terminatorLen; i++) {
      bitBuffer.add(0);
    }
    // Pad to byte boundary
    while (bitBuffer.length % 8 != 0) {
      bitBuffer.add(0);
    }

    final dataCodewords = Uint8List(spec.dataCodewords);
    var byteIdx = 0;
    for (var i = 0; i < bitBuffer.length; i += 8) {
      var val = 0;
      for (var b = 0; b < 8; b++) {
        val = (val << 1) | bitBuffer[i + b];
      }
      dataCodewords[byteIdx++] = val;
    }

    // Pad alternating 0xEC, 0x11
    var padToggle = true;
    while (byteIdx < spec.dataCodewords) {
      dataCodewords[byteIdx++] = padToggle ? 0xEC : 0x11;
      padToggle = !padToggle;
    }

    // Split into blocks & compute Reed-Solomon EC codewords per block
    final rsGen = _reedSolomonGenerator(spec.ecPerBlock);
    final dataBlocks = <Uint8List>[];
    final ecBlocks = <Uint8List>[];

    var offset = 0;
    for (var i = 0; i < spec.blocksGroup1; i++) {
      final block = dataCodewords.sublist(offset, offset + spec.dataPerBlock1);
      offset += spec.dataPerBlock1;
      dataBlocks.add(block);
      ecBlocks.add(_reedSolomonRemainder(block, rsGen));
    }
    for (var i = 0; i < spec.blocksGroup2; i++) {
      final block = dataCodewords.sublist(offset, offset + spec.dataPerBlock2);
      offset += spec.dataPerBlock2;
      dataBlocks.add(block);
      ecBlocks.add(_reedSolomonRemainder(block, rsGen));
    }

    // Interleave data codewords, then EC codewords
    final result = Uint8List(spec.totalCodewords);
    var outIdx = 0;
    final maxDataLen = spec.blocksGroup2 > 0
        ? spec.dataPerBlock2
        : spec.dataPerBlock1;
    for (var i = 0; i < maxDataLen; i++) {
      for (final block in dataBlocks) {
        if (i < block.length) {
          result[outIdx++] = block[i];
        }
      }
    }
    for (var i = 0; i < spec.ecPerBlock; i++) {
      for (final ec in ecBlocks) {
        result[outIdx++] = ec[i];
      }
    }

    return result;
  }

  static List<int> _codewordsToBits(Uint8List codewords, int remainderBits) {
    final bits = List<int>.filled(codewords.length * 8 + remainderBits, 0);
    var idx = 0;
    for (final cw in codewords) {
      for (var b = 7; b >= 0; b--) {
        bits[idx++] = (cw >> b) & 1;
      }
    }
    return bits;
  }

  // GF(256) multiplication dengan polinomial primitif x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
  static int _gfMultiply(int a, int b) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >> 7) * 0x11D);
      z ^= ((b >> i) & 1) * a;
    }
    return z;
  }

  static Uint8List _reedSolomonGenerator(int degree) {
    final coeffs = Uint8List(degree);
    coeffs[degree - 1] = 1;
    var root = 1;
    for (var i = 0; i < degree; i++) {
      for (var j = 0; j < degree; j++) {
        coeffs[j] = _gfMultiply(coeffs[j], root);
        if (j + 1 < degree) {
          coeffs[j] ^= coeffs[j + 1];
        }
      }
      root = _gfMultiply(root, 0x02);
    }
    return coeffs;
  }

  static Uint8List _reedSolomonRemainder(Uint8List data, Uint8List generator) {
    final degree = generator.length;
    final result = Uint8List(degree);
    for (final b in data) {
      final factor = b ^ result[0];
      for (var i = 0; i < degree - 1; i++) {
        result[i] = result[i + 1];
      }
      result[degree - 1] = 0;
      for (var i = 0; i < degree; i++) {
        result[i] ^= _gfMultiply(generator[i], factor);
      }
    }
    return result;
  }

  static void _setFunctionModule(
    int size,
    List<bool> modules,
    List<bool> isFunction,
    int row,
    int col,
    bool isDark,
  ) {
    if (row < 0 || row >= size || col < 0 || col >= size) return;
    final idx = row * size + col;
    modules[idx] = isDark;
    isFunction[idx] = true;
  }

  static void _drawFunctionPatterns(
    int version,
    int size,
    List<bool> modules,
    List<bool> isFunction,
  ) {
    // Timing patterns
    for (var i = 0; i < size; i++) {
      _setFunctionModule(size, modules, isFunction, 6, i, i % 2 == 0);
      _setFunctionModule(size, modules, isFunction, i, 6, i % 2 == 0);
    }

    // 3 Finder patterns + separators
    void drawFinder(int topRow, int leftCol) {
      for (var dy = -1; dy <= 7; dy++) {
        for (var dx = -1; dx <= 7; dx++) {
          final r = topRow + dy;
          final c = leftCol + dx;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          final dist = (dx - 3).abs() > (dy - 3).abs()
              ? (dx - 3).abs()
              : (dy - 3).abs();
          final dark = dist != 2 && dist != 4;
          _setFunctionModule(size, modules, isFunction, r, c, dark);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    final centers = _alignmentCenters[version - 1];
    for (var i = 0; i < centers.length; i++) {
      for (var j = 0; j < centers.length; j++) {
        final isTopLeft = i == 0 && j == 0;
        final isTopRight = i == 0 && j == centers.length - 1;
        final isBottomLeft = i == centers.length - 1 && j == 0;
        if (isTopLeft || isTopRight || isBottomLeft) continue;

        final cr = centers[i];
        final cc = centers[j];
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) {
            final dist = dx.abs() > dy.abs() ? dx.abs() : dy.abs();
            _setFunctionModule(
              size,
              modules,
              isFunction,
              cr + dy,
              cc + dx,
              dist != 1,
            );
          }
        }
      }
    }

    // Reserve format info modules
    for (var i = 0; i <= 8; i++) {
      if (i != 6) {
        _setFunctionModule(size, modules, isFunction, 8, i, false);
        _setFunctionModule(size, modules, isFunction, i, 8, false);
      }
    }
    for (var i = 0; i < 8; i++) {
      _setFunctionModule(size, modules, isFunction, 8, size - 1 - i, false);
    }
    for (var i = 0; i < 7; i++) {
      _setFunctionModule(size, modules, isFunction, size - 1 - i, 8, false);
    }
    // Dark module
    _setFunctionModule(size, modules, isFunction, size - 8, 8, true);

    // Reserve version info modules for V >= 7
    if (version >= 7) {
      for (var i = 0; i < 6; i++) {
        for (var j = 0; j < 3; j++) {
          _setFunctionModule(size, modules, isFunction, i, size - 11 + j, false);
          _setFunctionModule(size, modules, isFunction, size - 11 + j, i, false);
        }
      }
    }
  }

  static void _placeDataBits(
    int size,
    List<int> bits,
    List<bool> modules,
    List<bool> isFunction,
  ) {
    var bitIdx = 0;
    var upward = true;

    for (var rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
      if (rightCol == 6) rightCol = 5; // Lewati kolom timing vertikal
      for (var vert = 0; vert < size; vert++) {
        final row = upward ? (size - 1 - vert) : vert;
        for (var dx = 0; dx < 2; dx++) {
          final col = rightCol - dx;
          final idx = row * size + col;
          if (!isFunction[idx]) {
            modules[idx] = bitIdx < bits.length && bits[bitIdx] == 1;
            bitIdx++;
          }
        }
      }
      upward = !upward;
    }
  }

  static void _applyMask(
    int size,
    int mask,
    List<bool> modules,
    List<bool> isFunction,
  ) {
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        final idx = r * size + c;
        if (isFunction[idx]) continue;
        final invert = switch (mask) {
          0 => (r + c) % 2 == 0,
          1 => r % 2 == 0,
          2 => c % 3 == 0,
          3 => (r + c) % 3 == 0,
          4 => ((r ~/ 2) + (c ~/ 3)) % 2 == 0,
          5 => ((r * c) % 2) + ((r * c) % 3) == 0,
          6 => (((r * c) % 2) + ((r * c) % 3)) % 2 == 0,
          7 => (((r + c) % 2) + ((r * c) % 3)) % 2 == 0,
          _ => false,
        };
        if (invert) {
          modules[idx] = !modules[idx];
        }
      }
    }
  }

  static void _drawFormatBits(
    int size,
    _QrEcLevel ecLevel,
    int mask,
    List<bool> modules,
  ) {
    final data = (ecLevel.formatBits << 3) | mask;
    var rem = data;
    for (var i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    }
    final bits = ((data << 10) | rem) ^ 0x5412;

    bool bit(int i) => ((bits >> i) & 1) != 0;

    // Salinan pertama di sekitar finder kiri-atas
    for (var i = 0; i <= 5; i++) {
      modules[i * size + 8] = bit(i);
    }
    modules[7 * size + 8] = bit(6);
    modules[8 * size + 8] = bit(7);
    modules[8 * size + 7] = bit(8);
    for (var i = 9; i < 15; i++) {
      modules[8 * size + (14 - i)] = bit(i);
    }

    // Salinan kedua di kanan-atas & kiri-bawah
    for (var i = 0; i < 8; i++) {
      modules[8 * size + (size - 1 - i)] = bit(i);
    }
    for (var i = 8; i < 15; i++) {
      modules[(size - 15 + i) * size + 8] = bit(i);
    }
    modules[(size - 8) * size + 8] = true;
  }

  static void _drawVersionBits(int version, int size, List<bool> modules) {
    var rem = version;
    for (var i = 0; i < 12; i++) {
      rem = (rem << 1) ^ ((rem >> 11) * 0x1F25);
    }
    final bits = (version << 12) | rem;
    for (var i = 0; i < 18; i++) {
      final dark = ((bits >> i) & 1) != 0;
      final a = size - 11 + (i % 3);
      final b = i ~/ 3;
      modules[b * size + a] = dark;
      modules[a * size + b] = dark;
    }
  }

  static int _computePenaltyScore(int size, List<bool> modules) {
    var penalty = 0;

    // Rule 1: runs of >= 5 same-colored modules in rows & columns
    for (var r = 0; r < size; r++) {
      var runColor = modules[r * size];
      var runLen = 1;
      for (var c = 1; c < size; c++) {
        final color = modules[r * size + c];
        if (color == runColor) {
          runLen++;
          if (runLen == 5) {
            penalty += 3;
          } else if (runLen > 5) {
            penalty += 1;
          }
        } else {
          runColor = color;
          runLen = 1;
        }
      }
    }
    for (var c = 0; c < size; c++) {
      var runColor = modules[c];
      var runLen = 1;
      for (var r = 1; r < size; r++) {
        final color = modules[r * size + c];
        if (color == runColor) {
          runLen++;
          if (runLen == 5) {
            penalty += 3;
          } else if (runLen > 5) {
            penalty += 1;
          }
        } else {
          runColor = color;
          runLen = 1;
        }
      }
    }

    // Rule 2: 2x2 blocks of same color
    for (var r = 0; r < size - 1; r++) {
      for (var c = 0; c < size - 1; c++) {
        final color = modules[r * size + c];
        if (color == modules[r * size + c + 1] &&
            color == modules[(r + 1) * size + c] &&
            color == modules[(r + 1) * size + c + 1]) {
          penalty += 3;
        }
      }
    }

    // Rule 3: finder-like patterns in rows & columns
    bool matchesPattern(bool Function(int) getBit, int start) {
      // 10111010000 or 00001011101
      final p1 =
          getBit(start) &&
          !getBit(start + 1) &&
          getBit(start + 2) &&
          getBit(start + 3) &&
          getBit(start + 4) &&
          !getBit(start + 5) &&
          getBit(start + 6) &&
          !getBit(start + 7) &&
          !getBit(start + 8) &&
          !getBit(start + 9) &&
          !getBit(start + 10);
      final p2 =
          !getBit(start) &&
          !getBit(start + 1) &&
          !getBit(start + 2) &&
          !getBit(start + 3) &&
          getBit(start + 4) &&
          !getBit(start + 5) &&
          getBit(start + 6) &&
          getBit(start + 7) &&
          getBit(start + 8) &&
          !getBit(start + 9) &&
          getBit(start + 10);
      return p1 || p2;
    }

    for (var r = 0; r < size; r++) {
      for (var c = 0; c <= size - 11; c++) {
        if (matchesPattern((k) => modules[r * size + k], c)) {
          penalty += 40;
        }
      }
    }
    for (var c = 0; c < size; c++) {
      for (var r = 0; r <= size - 11; r++) {
        if (matchesPattern((k) => modules[k * size + c], r)) {
          penalty += 40;
        }
      }
    }

    // Rule 4: dark module balance
    var darkCount = 0;
    for (final m in modules) {
      if (m) darkCount++;
    }
    final total = size * size;
    final k = ((darkCount * 20 - total * 10).abs() + total - 1) ~/ total - 1;
    if (k > 0) {
      penalty += k * 10;
    }

    return penalty;
  }
}
