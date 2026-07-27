import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';

const MAP_WIDTH = 1300;
const MAP_HEIGHT = 760;
const MAP_PADDING_X = 45;
const MAP_PADDING_Y = 40;
const EMU_PER_PIXEL = 9525;
const DEFAULT_COL_WIDTH_CHARS = 8.43;
const DEFAULT_ROW_HEIGHT_PT = 15;

function normalizeText(value) {
  return (value || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function cleanText(value) {
  return (value || '').toString().trim();
}

function resolvePath(basePath, target) {
  const baseParts = basePath.split('/');
  baseParts.pop();

  const targetParts = target.split('/');
  const result = [...baseParts];

  for (const part of targetParts) {
    if (!part || part === '.') continue;
    if (part === '..') result.pop();
    else result.push(part);
  }

  return result.join('/');
}

function parseXml(xmlText) {
  return new DOMParser().parseFromString(xmlText, 'application/xml');
}

function getDescendantsByLocalName(root, localName) {
  return Array.from(root.getElementsByTagName('*')).filter(
    (node) => node.localName === localName
  );
}

function getAttributeByLocalName(node, localName) {
  if (!node || !node.attributes) return null;

  for (const attr of Array.from(node.attributes)) {
    if (attr.localName === localName || attr.name === localName) {
      return attr.value;
    }
  }

  return null;
}

function findSheetName(sheetNames, aliases) {
  const normalizedAliases = aliases.map(normalizeText);

  return (
    sheetNames.find((name) => normalizedAliases.includes(normalizeText(name))) ||
    sheetNames.find((name) =>
      normalizedAliases.some((alias) => normalizeText(name).includes(alias))
    ) ||
    null
  );
}

function charWidthToPx(chars) {
  return Math.round(chars * 7 + 5);
}

function ptToPx(pt) {
  return pt * (96 / 72);
}

function buildColumnOffsetsPx(sheetXml) {
  const doc = parseXml(sheetXml);
  const colNodes = getDescendantsByLocalName(doc, 'col');

  const sheetFormatNodes = getDescendantsByLocalName(doc, 'sheetFormatPr');
  const defaultWidthAttr = sheetFormatNodes[0]?.getAttribute('defaultColWidth');
  const defaultWidthPx = charWidthToPx(
    defaultWidthAttr ? parseFloat(defaultWidthAttr) : DEFAULT_COL_WIDTH_CHARS
  );

  const widths = {};
  colNodes.forEach((col) => {
    const min = parseInt(col.getAttribute('min'), 10);
    const max = parseInt(col.getAttribute('max'), 10);
    const widthAttr = col.getAttribute('width');
    if (!widthAttr || Number.isNaN(min) || Number.isNaN(max)) return;
    const px = charWidthToPx(parseFloat(widthAttr));
    for (let c = min; c <= max; c++) widths[c] = px;
  });

  const offsets = [0];
  for (let i = 0; i < 60; i++) {
    const colNumber1Based = i + 1;
    const w = widths[colNumber1Based] ?? defaultWidthPx;
    offsets.push(offsets[i] + w);
  }
  return offsets;
}

function buildRowOffsetsPx(sheetXml) {
  const doc = parseXml(sheetXml);
  const rowNodes = getDescendantsByLocalName(doc, 'row');

  const sheetFormatNodes = getDescendantsByLocalName(doc, 'sheetFormatPr');
  const defaultHeightAttr = sheetFormatNodes[0]?.getAttribute('defaultRowHeight');
  const defaultHeightPx = ptToPx(
    defaultHeightAttr ? parseFloat(defaultHeightAttr) : DEFAULT_ROW_HEIGHT_PT
  );

  const heights = {};
  rowNodes.forEach((row) => {
    const r = parseInt(row.getAttribute('r'), 10);
    const ht = row.getAttribute('ht');
    if (!ht || Number.isNaN(r)) return;
    heights[r] = ptToPx(parseFloat(ht));
  });

  const offsets = [0];
  for (let i = 0; i < 100; i++) {
    const rowNumber1Based = i + 1;
    const h = heights[rowNumber1Based] ?? defaultHeightPx;
    offsets.push(offsets[i] + h);
  }
  return offsets;
}

function isVegetarianOrVegan(text) {
  const value = normalizeText(text);

  return (
    value.includes('vegetariano') ||
    value.includes('vegetariana') ||
    value.includes('vegano') ||
    value.includes('vegana')
  );
}

function isAllergyText(text) {
  const value = normalizeText(text);
  if (!value) return false;

  return (
    value.includes('alerg') ||
    value.includes('intoler') ||
    value.includes('celiac') ||
    value.includes('celiaca') ||
    value.includes('gluten') ||
    value.includes('lactosa') ||
    value.includes('mani') ||
    value.includes('frutos secos') ||
    value.includes('marisco') ||
    value.includes('mariscos') ||
    value.includes('pimenton') ||
    value.includes('patologia')
  );
}

function buildGuestData(name, rawObservation, seatNumber) {
  const observation = cleanText(rawObservation);
  const hasAllergy = isAllergyText(observation);
  const isVegan = isVegetarianOrVegan(observation);

  return {
    seatNumber,
    name: cleanText(name),
    observation,
    isVegan,
    hasAllergy,
    allergies: hasAllergy ? observation : '',
  };
}

async function getSheetXmlPath(zip, wantedSheetName) {
  const workbookFile = zip.file('xl/workbook.xml');
  const relsFile = zip.file('xl/_rels/workbook.xml.rels');

  if (!workbookFile || !relsFile) return null;

  const workbookXml = await workbookFile.async('text');
  const relsXml = await relsFile.async('text');

  const workbookDoc = parseXml(workbookXml);
  const relsDoc = parseXml(relsXml);

  const sheets = getDescendantsByLocalName(workbookDoc, 'sheet');
  const targetSheet = sheets.find(
    (sheet) => normalizeText(sheet.getAttribute('name')) === normalizeText(wantedSheetName)
  );

  if (!targetSheet) return null;

  const relId = getAttributeByLocalName(targetSheet, 'id');
  if (!relId) return null;

  const relationships = getDescendantsByLocalName(relsDoc, 'Relationship');
  const relationship = relationships.find((rel) => rel.getAttribute('Id') === relId);

  if (!relationship) return null;

  const target = relationship.getAttribute('Target');
  if (!target) return null;

  return resolvePath('xl/workbook.xml', target);
}

async function getDrawingXmlPaths(zip, sheetXmlPath) {
  if (!sheetXmlPath) return [];

  const sheetFile = zip.file(sheetXmlPath);
  if (!sheetFile) return [];

  const fileName = sheetXmlPath.split('/').pop();
  const relsPath = `${sheetXmlPath.replace(/\/[^/]+$/, '')}/_rels/${fileName}.rels`;
  const relsFile = zip.file(relsPath);

  if (!relsFile) return [];

  const sheetXml = await sheetFile.async('text');
  const relsXml = await relsFile.async('text');

  const sheetDoc = parseXml(sheetXml);
  const relsDoc = parseXml(relsXml);

  const drawingNodes = [
    ...getDescendantsByLocalName(sheetDoc, 'drawing'),
    ...getDescendantsByLocalName(sheetDoc, 'legacyDrawing'),
  ];

  if (!drawingNodes.length) return [];

  const relIds = drawingNodes
    .map((node) => getAttributeByLocalName(node, 'id'))
    .filter(Boolean);

  const relationships = getDescendantsByLocalName(relsDoc, 'Relationship');

  return relIds
    .map((relId) => relationships.find((rel) => rel.getAttribute('Id') === relId))
    .filter(Boolean)
    .map((rel) => rel.getAttribute('Target'))
    .filter((target) => target && target.endsWith('.xml'))
    .map((target) => resolvePath(sheetXmlPath, target));
}

function parseTableNumberFromText(text) {
  const clean = cleanText(text);

  let match = clean.match(/mesa\s+novios\s+(\d+)/i);
  if (match) return parseInt(match[1], 10);

  match = clean.match(/mesa\s+(\d+)/i);
  if (match) return parseInt(match[1], 10);

  match = clean.match(/\b(\d{1,3})\s*invi/i);
  if (match) return parseInt(match[1], 10);

  return null;
}

function isTableLikeText(text) {
  const value = normalizeText(text);

  return (
    /mesa\s+\d+/i.test(text) ||
    /mesa\s+novios\s+\d+/i.test(text) ||
    /\b\d{1,3}\s*invi/i.test(text) ||
    value.includes('invi. x m') ||
    value.includes('invi x m')
  );
}

function classifyObject(text) {
  const value = normalizeText(text);

  if (isTableLikeText(text)) {
    return { type: 'table', subtype: 'table' };
  }
  if (value.includes('pista de baile')) {
    return { type: 'room', subtype: 'dance-floor' };
  }
  if (value.includes('barra')) {
    return { type: 'room', subtype: 'bar' };
  }
  if (value.includes('bano') || value.includes('baño')) {
    return { type: 'room', subtype: 'bathroom' };
  }
  if (value.includes('cocina')) {
    return { type: 'room', subtype: 'kitchen' };
  }
  if (value.includes('entrada')) {
    return { type: 'room', subtype: 'entrance' };
  }
  if (value.includes('cabina') && value.includes('foto')) {
    return { type: 'room', subtype: 'photo-booth' };
  }
  if (value.includes('deco')) {
    return { type: 'room', subtype: 'deco' };
  }
  if (
    value.includes('te y cafe') ||
    value.includes('té y café') ||
    value.includes('te') ||
    value.includes('cafe') ||
    value.includes('café')
  ) {
    return { type: 'room', subtype: 'coffee' };
  }
  if (value.includes('audio') || value.includes('dj')) {
    return { type: 'room', subtype: 'dj' };
  }

  return { type: 'room', subtype: 'label' };
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isJunkText(text) {
  return /^\d+$/.test(cleanText(text));
}

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

function resolveTableOverlaps(tableItems, roomItems, iterations = 60) {
  for (let iter = 0; iter < iterations; iter++) {
    let moved = false;

    for (let i = 0; i < tableItems.length; i++) {
      for (let j = i + 1; j < tableItems.length; j++) {
        const a = tableItems[i];
        const b = tableItems[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
        const minDist = (a.width + b.width) / 2 + 8;

        if (dist < minDist) {
          const overlap = (minDist - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          moved = true;
        }
      }
    }

    for (const table of tableItems) {
      for (const room of roomItems) {
        const closestX = Math.max(room.x - room.width / 2, Math.min(table.x, room.x + room.width / 2));
        const closestY = Math.max(room.y - room.height / 2, Math.min(table.y, room.y + room.height / 2));
        const dx = table.x - closestX;
        const dy = table.y - closestY;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
        const minDist = table.width / 2 + 6;

        if (dist < minDist) {
          const overlap = minDist - dist;
          const nx = dx / dist;
          const ny = dy / dist;
          table.x += nx * overlap;
          table.y += ny * overlap;
          moved = true;
        }
      }
    }

    if (!moved) break;
  }
}

function extractAnchorsFromDrawingXml(drawingXml, colOffsetsPx, rowOffsetsPx) {
  const anchors = [];

  const anchorRegex = /<(?:[a-zA-Z0-9_-]+:)?(?:twoCellAnchor|oneCellAnchor|absoluteAnchor|sp)\b[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?(?:twoCellAnchor|oneCellAnchor|absoluteAnchor|sp)>/g;

  let match;
  let index = 0;

  while ((match = anchorRegex.exec(drawingXml)) !== null) {
    const anchorContent = match[1];

    const textParts = [];
    const textRegex = /<(?:[a-zA-Z0-9_-]+:)?t\b[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?t>/g;
    let textMatch;

    while ((textMatch = textRegex.exec(anchorContent)) !== null) {
      const text = cleanText(textMatch[1]);
      if (text) textParts.push(text);
    }

    const text = textParts.join(' ').trim();
    if (!text || isJunkText(text)) continue;

    let rawLeft = 0;
    let rawTop = 0;
    let rawRight = 1;
    let rawBottom = 1;
    let forcedRotation = false;

    const fromMatch = anchorContent.match(
      /<(?:[a-zA-Z0-9_-]+:)?from>[\s\S]*?<(?:[a-zA-Z0-9_-]+:)?col>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?col>[\s\S]*?<(?:[a-zA-Z0-9_-]+:)?colOff>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?colOff>[\s\S]*?<(?:[a-zA-Z0-9_-]+:)?row>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?row>[\s\S]*?<(?:[a-zA-Z0-9_-]+:)?rowOff>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?rowOff>[\s\S]*?<\/(?:[a-zA-Z0-9_-]+:)?from>/i
    );

    const toMatch = anchorContent.match(
      /<(?:[a-zA-Z0-9_-]+:)?to>[\s\S]*?<(?:[a-zA-Z0-9_-]+:)?col>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?col>[\s\S]*?<(?:[a-zA-Z0-9_-]+:)?colOff>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?colOff>[\s\S]*?<(?:[a-zA-Z0-9_-]+:)?row>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?row>[\s\S]*?<(?:[a-zA-Z0-9_-]+:)?rowOff>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?rowOff>[\s\S]*?<\/(?:[a-zA-Z0-9_-]+:)?to>/i
    );

    const extMatch = anchorContent.match(
      /<(?:[a-zA-Z0-9_-]+:)?ext\b[^>]*cx="(\d+)"[^>]*cy="(\d+)"/i
    );

    if (fromMatch) {
      const colIndex = toNumber(fromMatch[1], 0);
      const colOffEmu = toNumber(fromMatch[2], 0);
      const rowIndex = toNumber(fromMatch[3], 0);
      const rowOffEmu = toNumber(fromMatch[4], 0);

      const colBasePx = colOffsetsPx[colIndex] ?? colIndex * 64;
      const rowBasePx = rowOffsetsPx[rowIndex] ?? rowIndex * 20;

      rawLeft = colBasePx + colOffEmu / EMU_PER_PIXEL;
      rawTop = rowBasePx + rowOffEmu / EMU_PER_PIXEL;

      if (toMatch) {
        const toColIndex = toNumber(toMatch[1], colIndex);
        const toColOffEmu = toNumber(toMatch[2], 0);
        const toRowIndex = toNumber(toMatch[3], rowIndex);
        const toRowOffEmu = toNumber(toMatch[4], 0);

        const toColBasePx = colOffsetsPx[toColIndex] ?? toColIndex * 64;
        const toRowBasePx = rowOffsetsPx[toRowIndex] ?? toRowIndex * 20;

        rawRight = toColBasePx + toColOffEmu / EMU_PER_PIXEL;
        rawBottom = toRowBasePx + toRowOffEmu / EMU_PER_PIXEL;

        const rotMatch = anchorContent.match(/<a:xfrm[^>]*\brot="(-?\d+)"/i);
        if (rotMatch) {
          const rotDeg = (((parseInt(rotMatch[1], 10) / 60000) % 360) + 360) % 360;
          const isRotated90 = (rotDeg > 45 && rotDeg < 135) || (rotDeg > 225 && rotDeg < 315);

          if (isRotated90) {
            const centerX = (rawLeft + rawRight) / 2;
            const centerY = (rawTop + rawBottom) / 2;
            const halfW = (rawRight - rawLeft) / 2;
            const halfH = (rawBottom - rawTop) / 2;
            rawLeft = centerX - halfH;
            rawRight = centerX + halfH;
            rawTop = centerY - halfW;
            rawBottom = centerY + halfW;
            forcedRotation = true;
          }
        }
      } else if (extMatch) {
        const widthPx = toNumber(extMatch[1], 0) / EMU_PER_PIXEL;
        const heightPx = toNumber(extMatch[2], 0) / EMU_PER_PIXEL;
        rawRight = rawLeft + Math.max(1, widthPx);
        rawBottom = rawTop + Math.max(1, heightPx);
      } else {
        rawRight = rawLeft + 60;
        rawBottom = rawTop + 60;
      }
    } else {
      continue;
    }

    const colorMatch = anchorContent.match(
      /<(?:[a-zA-Z0-9_-]+:)?srgbClr\b[^>]*val="([0-9A-Fa-f]{6})"/i
    );
    const fillColor = colorMatch ? `#${colorMatch[1]}` : null;

    anchors.push({
      id: `anchor_${index++}`,
      text,
      rawLeft,
      rawTop,
      rawRight,
      rawBottom,
      fillColor,
      anchorType: 'shape',
      usedToAnchor: Boolean(toMatch),
      forcedRotation,
      ...classifyObject(text),
    });
  }

  return anchors;
}

function normalizeAnchorsToCanvas(anchors) {
  if (!anchors.length) return { anchors: [], canvasWidth: MAP_WIDTH, canvasHeight: MAP_HEIGHT };

  const minLeft = percentile(anchors.map((a) => a.rawLeft), 0);
  const maxRight = percentile(anchors.map((a) => a.rawRight), 1);
  const minTop = percentile(anchors.map((a) => a.rawTop), 0);
  const maxBottom = percentile(anchors.map((a) => a.rawBottom), 1);

  const rawWidth = maxRight - minLeft || 1;
  const rawHeight = maxBottom - minTop || 1;
  const usableWidth = MAP_WIDTH - MAP_PADDING_X * 2;
  const usableHeight = MAP_HEIGHT - MAP_PADDING_Y * 2;

  const scale = Math.min(usableWidth / rawWidth, usableHeight / rawHeight);

  const scaledWidth = rawWidth * scale;
  const scaledHeight = rawHeight * scale;
  const offsetX = MAP_PADDING_X;
  const offsetY = MAP_PADDING_Y;

  const result = anchors.map((anchor) => {
    const centerRawX = (anchor.rawLeft + anchor.rawRight) / 2;
    const centerRawY = (anchor.rawTop + anchor.rawBottom) / 2;
    const rawObjectWidth = Math.max(0.8, anchor.rawRight - anchor.rawLeft);
    const rawObjectHeight = Math.max(0.8, anchor.rawBottom - anchor.rawTop);

    const clampedX = Math.min(Math.max(centerRawX, minLeft), maxRight);
    const clampedY = Math.min(Math.max(centerRawY, minTop), maxBottom);

    const centerX = offsetX + (clampedX - minLeft) * scale;
    const centerY = offsetY + (clampedY - minTop) * scale;

    const isTable = anchor.type === 'table';
    const isDanceFloor = anchor.subtype === 'dance-floor';
    const tableSizeFactor = 0.95;
    const roomSizeFactor = isDanceFloor ? 0.95 : 0.72;

    const width = Math.max(
      isTable ? 100 : 40,
      rawObjectWidth * scale * (isTable ? tableSizeFactor : roomSizeFactor)
    );
    const height = Math.max(
      isTable ? 100 : 26,
      rawObjectHeight * scale * (isTable ? tableSizeFactor : roomSizeFactor)
    );

    return {
      ...anchor,
      x: Math.round(centerX),
      y: Math.round(centerY),
      width: Math.round(width),
      height: Math.round(height),
      rotation:
        anchor.forcedRotation ||
        (!anchor.usedToAnchor &&
          (height > width * 1.7 || normalizeText(anchor.text).includes('mesa novios')))
          ? -90
          : 0,
      tableNumber: anchor.type === 'table' ? parseTableNumberFromText(anchor.text) : null,
    };
  });

  const tableItems = result.filter((a) => a.type === 'table');
  const roomItems = result.filter((a) => a.type === 'room');
  resolveTableOverlaps(tableItems, roomItems);

  tableItems.forEach((item) => {
    item.x = Math.min(Math.max(item.x, item.width / 2 + 5), MAP_WIDTH - item.width / 2 - 5);
    item.y = Math.min(Math.max(item.y, item.height / 2 + 5), MAP_HEIGHT - item.height / 2 - 5);
  });

  return {
    anchors: result,
    canvasWidth: Math.round(scaledWidth + MAP_PADDING_X * 2),
    canvasHeight: Math.round(scaledHeight + MAP_PADDING_Y * 2),
  };
}

function isTableHeaderCell(cell) {
  return /MESA\s+\d+/i.test(cleanText(cell));
}

function isEndOfTableRow(guestNumber, name, observation) {
  const values = [guestNumber, name, observation].map(normalizeText);
  return values.some((value) => value.includes('total invitados por mesa'));
}

export default function DocumentUpload({
  onTablesLoaded,
  onRoomObjectsLoaded,
  onCanvasSizeLoaded,
  eventId,
}) {
  const [loading, setLoading] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });

      const definitivoName = findSheetName(workbook.SheetNames, ['Definitivo']);

      if (!definitivoName) {
        alert('No se encontro la hoja "Definitivo"');
        return;
      }

      const definitivoSheet = workbook.Sheets[definitivoName];
      const json = XLSX.utils.sheet_to_json(definitivoSheet, {
        header: 1,
        raw: false,
        defval: '',
      });

      const tables = [];
      const usedTableNumbers = new Set();

      for (let rowIndex = 0; rowIndex < json.length; rowIndex++) {
        const row = json[rowIndex];
        if (!row) continue;

        for (let col = 0; col < row.length; col++) {
          const cell = cleanText(row[col]);
          if (!isTableHeaderCell(cell)) continue;

          const mesaMatch = cell.match(/MESA\s+(\d+)/i);
          const mesaNum = mesaMatch ? parseInt(mesaMatch[1], 10) : null;
          if (!mesaNum || usedTableNumbers.has(mesaNum)) continue;

          const groupName = cleanText(json[rowIndex + 1]?.[col]);

          const currentMesa = {
            number: mesaNum,
            group: groupName,
            guests: [],
          };

          let dataRowIndex = rowIndex + 3;

          while (dataRowIndex < json.length) {
            const dataRow = json[dataRowIndex];
            if (!dataRow) break;

            const possibleNewHeader = cleanText(dataRow[col]);
            const guestNumber = cleanText(dataRow[col]);
            const name = cleanText(dataRow[col + 1]);
            const observation = cleanText(dataRow[col + 2]);

            if (isEndOfTableRow(guestNumber, name, observation)) {
              break;
            }

            if (dataRowIndex > rowIndex + 3 && isTableHeaderCell(possibleNewHeader)) {
              break;
            }

            if (
              name &&
              !/^\d+$/.test(name) &&
              !normalizeText(name).includes('nombre invitado') &&
              !/mesa\s+\d+/i.test(name)
            ) {
              currentMesa.guests.push(
                buildGuestData(
                  name,
                  observation,
                  guestNumber || currentMesa.guests.length + 1
                )
              );
            }

            dataRowIndex++;
          }

          if (currentMesa.guests.length > 0) {
            tables.push(currentMesa);
            usedTableNumbers.add(mesaNum);
          }
        }
      }

      let positions = {};
      let roomObjects = [];
      let canvasWidth = MAP_WIDTH;
      let canvasHeight = MAP_HEIGHT;

      const salonName = findSheetName(workbook.SheetNames, ['Salon', 'Salón']);

      if (salonName) {
        try {
          const sheetXmlPath = await getSheetXmlPath(zip, salonName);
          const sheetFileForOffsets = sheetXmlPath ? zip.file(sheetXmlPath) : null;
          const sheetXmlTextForOffsets = sheetFileForOffsets
            ? await sheetFileForOffsets.async('text')
            : '';
          const colOffsetsPx = sheetXmlTextForOffsets
            ? buildColumnOffsetsPx(sheetXmlTextForOffsets)
            : [];
          const rowOffsetsPx = sheetXmlTextForOffsets
            ? buildRowOffsetsPx(sheetXmlTextForOffsets)
            : [];
          const drawingXmlPaths = await getDrawingXmlPaths(zip, sheetXmlPath);

          const allAnchors = [];

          for (const drawingXmlPath of drawingXmlPaths) {
            const drawingFile = zip.file(drawingXmlPath);
            if (!drawingFile) continue;

            const drawingXml = await drawingFile.async('text');
            allAnchors.push(...extractAnchorsFromDrawingXml(drawingXml, colOffsetsPx, rowOffsetsPx));
          }

          const { anchors: normalizedAnchors, canvasWidth: cw, canvasHeight: ch } =
            normalizeAnchorsToCanvas(allAnchors);

          canvasWidth = cw;
          canvasHeight = ch;

          positions = normalizedAnchors
            .filter((item) => item.type === 'table' && item.tableNumber)
            .reduce((acc, item) => {
              acc[item.tableNumber] = {
                x: item.x,
                y: item.y,
                diameter: Math.min(item.width, item.height),
              };
              return acc;
            }, {});

          roomObjects = normalizedAnchors
            .filter((item) => item.type === 'room' && !isJunkText(item.text))
            .map((item, index) => ({
              id: `room_${index}`,
              label: item.text,
              subtype: item.subtype,
              x: item.x,
              y: item.y,
              width: item.width,
              height: item.height,
              rotation: item.rotation,
              fillColor: item.fillColor,
            }));

          localStorage.setItem(`canvasSize_${eventId}`, JSON.stringify({ canvasWidth, canvasHeight }));
        } catch (error) {
          console.warn('Error al leer plano del salon:', error);
        }
      }

      const sortedTables = [...tables].sort((a, b) => a.number - b.number);

      const formattedTables = sortedTables.map((table, index) => {
        const pos = positions[table.number];

        return {
          id: `excel_${Date.now()}_${index}`,
          number: table.number,
          group: table.group,
          guests: table.guests.map((g) => g.name),
          hasVegan: table.guests.some((g) => g.isVegan),
          hasAllergy: table.guests.some((g) => g.hasAllergy),
          x: pos?.x ?? 150 + (index % 6) * 130,
          y: pos?.y ?? 100 + Math.floor(index / 6) * 120,
          diameter: pos?.diameter ?? 100,
          fullData: table.guests,
        };
      });

      onTablesLoaded(formattedTables);

      if (onRoomObjectsLoaded) {
        onRoomObjectsLoaded(roomObjects);
      }

      if (onCanvasSizeLoaded) {
        onCanvasSizeLoaded(canvasWidth, canvasHeight);
      }

      localStorage.setItem(`tables_${eventId}`, JSON.stringify(formattedTables));
      localStorage.setItem(`roomObjects_${eventId}`, JSON.stringify(roomObjects));
      localStorage.setItem(`canvasSize_${eventId}`, JSON.stringify({ canvasWidth, canvasHeight }));

      alert(
        `Mesas cargadas: ${formattedTables.length}\n` +
          `Mesas con posicion real: ${Object.keys(positions).length}\n` +
          `Objetos del salon: ${roomObjects.length}`
      );
    } catch (error) {
      console.error(error);
      alert('Error al procesar el archivo: ' + error.message);
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="d-inline-block">
      <input
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFileUpload}
        className="form-control form-control-sm d-inline-block"
        style={{ width: 'auto', display: 'inline-block' }}
        disabled={loading}
      />
      {loading && (
        <span className="ms-2 text-primary">
          <span className="spinner-border spinner-border-sm me-1" role="status"></span>
          Procesando...
        </span>
      )}
    </div>
  );
}