import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./engine.js";

function drawCompass(context, x, y, radius) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = "rgba(228, 198, 139, 0.3)";
  context.fillStyle = "rgba(228, 198, 139, 0.5)";
  context.lineWidth = 1;
  for (let ring = 1; ring <= 3; ring += 1) {
    context.beginPath();
    context.arc(0, 0, radius * ring / 3, 0, Math.PI * 2);
    context.stroke();
  }
  for (let index = 0; index < 16; index += 1) {
    const angle = index * Math.PI / 8;
    const outer = radius;
    const inner = index % 4 === 0 ? radius * 0.77 : radius * 0.9;
    context.beginPath();
    context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    context.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    context.stroke();
  }
  context.beginPath();
  context.moveTo(0, -radius * 0.65);
  context.lineTo(radius * 0.13, 0);
  context.lineTo(0, radius * 0.65);
  context.lineTo(-radius * 0.13, 0);
  context.closePath();
  context.fill();
  context.restore();
}

export function drawChart(context) {
  const gradient = context.createLinearGradient(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  gradient.addColorStop(0, "#1c4852");
  gradient.addColorStop(0.52, "#173d49");
  gradient.addColorStop(1, "#102e3b");
  context.fillStyle = gradient;
  context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  context.save();
  context.strokeStyle = "rgba(216, 199, 157, 0.075)";
  context.lineWidth = 1;
  for (let x = 20; x < LOGICAL_WIDTH; x += 38) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, LOGICAL_HEIGHT);
    context.stroke();
  }
  for (let y = 18; y < LOGICAL_HEIGHT; y += 38) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(LOGICAL_WIDTH, y);
    context.stroke();
  }

  context.fillStyle = "rgba(168, 181, 139, 0.11)";
  context.strokeStyle = "rgba(211, 191, 142, 0.28)";
  context.lineWidth = 2;
  const islands = [
    [[0, 96], [90, 62], [155, 94], [210, 170], [176, 236], [80, 219], [0, 252]],
    [[1030, 0], [1280, 0], [1280, 184], [1202, 164], [1164, 102], [1088, 77]],
    [[1015, 550], [1084, 518], [1171, 551], [1280, 522], [1280, 720], [1036, 720], [994, 644]],
  ];
  for (const island of islands) {
    context.beginPath();
    context.moveTo(island[0][0], island[0][1]);
    for (const [x, y] of island.slice(1)) context.lineTo(x, y);
    context.closePath();
    context.fill();
    context.stroke();
  }

  context.setLineDash([6, 9]);
  context.strokeStyle = "rgba(231, 189, 111, 0.34)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(112, 477);
  context.bezierCurveTo(286, 333, 372, 559, 518, 384);
  context.bezierCurveTo(641, 239, 752, 449, 882, 275);
  context.bezierCurveTo(1001, 123, 1082, 322, 1207, 246);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = "rgba(238, 221, 175, 0.48)";
  for (const [x, y] of [[112, 477], [518, 384], [882, 275], [1207, 246]]) {
    context.beginPath();
    context.arc(x, y, 4, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  drawCompass(context, 1110, 407, 86);
  context.save();
  context.fillStyle = "rgba(226, 205, 158, 0.44)";
  context.font = "500 12px 'DM Mono', monospace";
  context.textAlign = "center";
  context.fillText("N", 1110, 300);
  context.fillText("E", 1216, 411);
  context.fillText("S", 1110, 517);
  context.fillText("W", 1004, 411);
  context.restore();
}

export function drawSplitLaneChart(context) {
  drawChart(context);
  context.save();
  context.lineWidth = 3;
  context.setLineDash([10, 8]);

  context.strokeStyle = "rgba(227, 181, 107, 0.62)";
  context.beginPath();
  context.moveTo(132, 304);
  context.bezierCurveTo(320, 190, 426, 326, 586, 246);
  context.bezierCurveTo(704, 186, 838, 292, 1008, 205);
  context.stroke();

  context.strokeStyle = "rgba(108, 190, 179, 0.68)";
  context.beginPath();
  context.moveTo(132, 518);
  context.bezierCurveTo(322, 623, 432, 474, 586, 548);
  context.bezierCurveTo(733, 616, 858, 492, 1008, 570);
  context.stroke();
  context.setLineDash([]);

  for (const [x, y, color, label] of [
    [132, 304, "#e3b56b", "NORTH"],
    [132, 518, "#6cbeb3", "SOUTH"],
    [1008, 205, "#e3b56b", "B"],
    [1008, 570, "#6cbeb3", "C"],
  ]) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, 7, 0, Math.PI * 2);
    context.fill();
    context.font = "500 9px 'DM Mono', monospace";
    context.textAlign = "center";
    context.fillText(label, x, y - 16);
  }
  context.restore();
}
