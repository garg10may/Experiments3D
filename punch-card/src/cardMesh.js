import * as THREE from 'three';
import {
  CARD_WIDTH,
  CARD_HEIGHT,
  CARD_THICKNESS,
  CORNER_CUT,
  HOLE_WIDTH,
  HOLE_HEIGHT,
  NUM_COLS,
  NUM_ROWS,
  ROW_LABELS,
  getCellLocalPosition,
  decodeRows,
} from './hollerith.js';

/**
 * Generates a high-resolution IBM 5081-style Manila punch card CanvasTexture
 * showing the printed row digits, column numbers, zone markings, and interpreted
 * characters printed along the top edge.
 */
export function createCardTexture(columns) {
  const width = 1816;
  const height = 800;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Warm archival Manila cardstock base
  ctx.fillStyle = '#f2e3bc';
  ctx.fillRect(0, 0, width, height);

  // Subtle paper fiber noise
  ctx.fillStyle = 'rgba(130, 102, 58, 0.04)';
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % width;
    const y = (i * 137) % height;
    ctx.fillRect(x, y, 2, 2);
  }

  // Classic IBM green/teal hairline rules & header band
  const inkColor = '#2c5a4c';
  const subtleInk = 'rgba(44, 90, 76, 0.35)';
  ctx.strokeStyle = subtleInk;
  ctx.lineWidth = 1.5;

  // Map world card coordinates -> canvas pixels
  const toPxX = (worldX) => ((worldX + CARD_WIDTH / 2) / CARD_WIDTH) * width;
  const toPxY = (worldY) => ((CARD_HEIGHT / 2 - worldY) / CARD_HEIGHT) * height;

  // Border frame
  ctx.strokeRect(18, 18, width - 36, height - 36);

  // Header text printed along the very top edge (like an IBM 029 interpreter print)
  ctx.fillStyle = '#1b262c';
  ctx.font = 'bold 20px "JetBrains Mono", "SF Mono", Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let c = 0; c < NUM_COLS; c++) {
    const { x } = getCellLocalPosition(c, 0);
    const px = toPxX(x);
    const ch = decodeRows(columns[c]);
    if (ch !== ' ') {
      ctx.fillText(ch, px, 23);
    }
  }

  // IBM 5081 card label at bottom left
  ctx.fillStyle = inkColor;
  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('IBM 5081  •  80-COLUMN HOLLERITH CARD', 36, height - 15);

  ctx.textAlign = 'right';
  ctx.fillText('ZONE: 12 / 11 / 0   •   DIGIT: 1–9', width - 36, height - 15);

  // Draw row digits across every column (rows 0..9, plus subtle markers for 12 & 11)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let r = 0; r < NUM_ROWS; r++) {
    const label = ROW_LABELS[r];
    const { y } = getCellLocalPosition(0, r);
    const py = toPxY(y);

    // Row guide line for zones 12/11/0 boundary
    if (r === 2) {
      ctx.strokeStyle = 'rgba(44, 90, 76, 0.22)';
      ctx.beginPath();
      ctx.moveTo(45, py + 24);
      ctx.lineTo(width - 45, py + 24);
      ctx.stroke();
    }

    // Left & right margin row labels
    ctx.fillStyle = r < 2 ? '#8f4f22' : inkColor;
    ctx.font = 'bold 15px "JetBrains Mono", monospace';
    ctx.fillText(label, 38, py);
    ctx.fillText(label, width - 38, py);

    // Column cell digits (0..9 printed inside grid, 12 & 11 show small ticks)
    for (let c = 0; c < NUM_COLS; c++) {
      const { x } = getCellLocalPosition(c, r);
      const px = toPxX(x);

      if (r >= 2) {
        ctx.fillStyle = 'rgba(44, 90, 76, 0.72)';
        ctx.font = '600 14px "JetBrains Mono", monospace';
        ctx.fillText(label, px, py);
      } else {
        ctx.fillStyle = 'rgba(143, 79, 34, 0.35)';
        ctx.fillRect(px - 2, py - 1, 4, 2);
      }
    }
  }

  // Column numbers printed between row 0 and row 1 (every column, bolder every 5/10)
  const y0 = toPxY(getCellLocalPosition(0, 0).y);
  const y1 = toPxY(getCellLocalPosition(0, 1).y);
  const yBelow9 = toPxY(getCellLocalPosition(0, 11).y) + 22;

  for (let c = 0; c < NUM_COLS; c++) {
    const { x } = getCellLocalPosition(c, 0);
    const px = toPxX(x);
    const colNum = c + 1;
    const isMajor = colNum % 10 === 0 || colNum === 1;
    ctx.fillStyle = isMajor ? inkColor : 'rgba(44, 90, 76, 0.55)';
    ctx.font = isMajor ? 'bold 12px "JetBrains Mono", monospace' : '10px "JetBrains Mono", monospace';
    ctx.fillText(String(colNum), px, yBelow9);
    if (colNum % 5 === 0 || colNum === 1) {
      ctx.fillText(String(colNum), px, (y0 + y1) / 2);
    }
  }

  // Highlight corner cut indicator
  ctx.fillStyle = '#8f4f22';
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('INDEX CUT', 66, 44);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Builds a real 3D extruded punch card geometry with physical cut-out holes
 * for every punched cell so light beams and wire brushes visibly pass through.
 */
export function buildPunchedCardGeometry(columns) {
  const hw = CARD_WIDTH / 2;
  const hh = CARD_HEIGHT / 2;
  const cut = CORNER_CUT;
  const r = 0.08;

  // Outline counter-clockwise starting from after the top-left corner cut
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cut, hh);
  shape.lineTo(hw - r, hh);
  shape.quadraticCurveTo(hw, hh, hw, hh - r);
  shape.lineTo(hw, -hh + r);
  shape.quadraticCurveTo(hw, -hh, hw - r, -hh);
  shape.lineTo(-hw + r, -hh);
  shape.quadraticCurveTo(-hw, -hh, -hw, -hh + r);
  shape.lineTo(-hw, hh - cut);
  shape.closePath();

  // Punch rectangular holes clockwise
  const holeHalfW = HOLE_WIDTH / 2;
  const holeHalfH = HOLE_HEIGHT / 2;

  for (let c = 0; c < NUM_COLS; c++) {
    const activeRows = columns[c] || [];
    for (const rowLabel of activeRows) {
      const rowIndex = ROW_LABELS.indexOf(rowLabel);
      if (rowIndex === -1) continue;
      const { x, y } = getCellLocalPosition(c, rowIndex);

      const hole = new THREE.Path();
      hole.moveTo(x - holeHalfW, y - holeHalfH);
      hole.lineTo(x - holeHalfW, y + holeHalfH);
      hole.lineTo(x + holeHalfW, y + holeHalfH);
      hole.lineTo(x + holeHalfW, y - holeHalfH);
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: CARD_THICKNESS,
    bevelEnabled: false,
    curveSegments: 3,
  });

  // Center thickness around z = 0
  geometry.translate(0, 0, -CARD_THICKNESS / 2);

  // Normalize UVs cleanly to [0, 1] across the card surface
  const posAttr = geometry.attributes.position;
  const uvAttr = geometry.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    uvAttr.setXY(i, (px + hw) / CARD_WIDTH, (py + hh) / CARD_HEIGHT);
  }
  uvAttr.needsUpdate = true;
  geometry.computeVertexNormals();

  return geometry;
}

/**
 * Creates a decorative blank/sample stacked card mesh for the input hopper & output stacker.
 */
export function createDeckCardMesh(material) {
  const hw = CARD_WIDTH / 2;
  const hh = CARD_HEIGHT / 2;
  const cut = CORNER_CUT;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cut, hh);
  shape.lineTo(hw, hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(-hw, -hh);
  shape.lineTo(-hw, hh - cut);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: CARD_THICKNESS * 0.9,
    bevelEnabled: false,
  });
  geom.translate(0, 0, -CARD_THICKNESS * 0.45);
  const mesh = new THREE.Mesh(geom, material);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
