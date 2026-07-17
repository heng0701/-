const nodes = {
  A: { label: "指挥台", x: 0.18, y: 0.64, rssi: -54 },
  B: { label: "中继台", x: 0.5, y: 0.36, rssi: -61 },
  C: { label: "侦测台", x: 0.82, y: 0.62, rssi: -68 }
};

const routes = [
  { target: "A", next: "本机", hops: 0, quality: "100%" },
  { target: "B", next: "B", hops: 1, quality: "92%" },
  { target: "C", next: "B", hops: 2, quality: "86%" }
];

const canvas = document.querySelector("#meshCanvas");
const ctx = canvas.getContext("2d");
const sourceNode = document.querySelector("#sourceNode");
const targetNode = document.querySelector("#targetNode");
const ttlInput = document.querySelector("#ttlInput");
const ttlValue = document.querySelector("#ttlValue");
const messageText = document.querySelector("#messageText");
const sendButton = document.querySelector("#sendButton");
const resetButton = document.querySelector("#resetButton");
const clearLogButton = document.querySelector("#clearLogButton");
const eventLog = document.querySelector("#eventLog");
const routeBadge = document.querySelector("#routeBadge");
const routeTable = document.querySelector("#routeTable");
const latencyMetric = document.querySelector("#latencyMetric");
const throughputMetric = document.querySelector("#throughputMetric");
const lossMetric = document.querySelector("#lossMetric");
const convergeMetric = document.querySelector("#convergeMetric");

let pulse = 0;
let activeRoute = ["A", "B", "C"];

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.floor(rect.width * scale);
  canvas.height = Math.floor(rect.height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}

function nodePosition(id) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: nodes[id].x * rect.width,
    y: nodes[id].y * rect.height
  };
}

function draw() {
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);

  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let x = 30; x < rect.width; x += 58) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, rect.height);
    ctx.stroke();
  }
  for (let y = 30; y < rect.height; y += 58) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(rect.width, y);
    ctx.stroke();
  }

  drawLink("A", "B");
  drawLink("B", "C");
  drawLink("A", "C", true);

  activeRoute.forEach((id, index) => {
    drawNode(id, index);
  });

  Object.keys(nodes)
    .filter((id) => !activeRoute.includes(id))
    .forEach((id) => drawNode(id, 0));

  pulse = (pulse + 0.012) % 1;
  requestAnimationFrame(draw);
}

function drawLink(from, to, faint = false) {
  const start = nodePosition(from);
  const end = nodePosition(to);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.strokeStyle = faint ? "rgba(255,255,255,0.12)" : "rgba(125,211,252,0.42)";
  ctx.lineWidth = faint ? 1 : 3;
  ctx.setLineDash(faint ? [8, 10] : []);
  ctx.stroke();
  ctx.setLineDash([]);

  if (!faint) {
    const x = start.x + (end.x - start.x) * pulse;
    const y = start.y + (end.y - start.y) * pulse;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#36d399";
    ctx.fill();
  }
}

function drawNode(id, index) {
  const pos = nodePosition(id);
  const isActive = activeRoute.includes(id);
  const radius = isActive ? 32 : 28;

  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius + 18 + Math.sin(pulse * Math.PI * 2 + index) * 4, 0, Math.PI * 2);
  ctx.strokeStyle = isActive ? "rgba(54,211,153,0.24)" : "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = isActive ? "#36d399" : "#222a34";
  ctx.fill();
  ctx.strokeStyle = isActive ? "#d9fff0" : "#7dd3fc";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = isActive ? "#08130f" : "#eef3f5";
  ctx.font = "800 22px Microsoft YaHei, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(id, pos.x, pos.y);

  ctx.fillStyle = "#eef3f5";
  ctx.font = "700 15px Microsoft YaHei, sans-serif";
  ctx.fillText(nodes[id].label, pos.x, pos.y + 58);

  ctx.fillStyle = "#9aa8b4";
  ctx.font = "12px Microsoft YaHei, sans-serif";
  ctx.fillText(`${nodes[id].rssi} dBm`, pos.x, pos.y + 78);
}

function setRoute(source, target) {
  if (source === target) {
    activeRoute = [source];
  } else if ((source === "A" && target === "C") || (source === "C" && target === "A")) {
    activeRoute = [source, "B", target];
  } else {
    activeRoute = [source, target];
  }

  routeBadge.textContent = activeRoute.join(" → ");
  document.querySelectorAll(".node-card").forEach((card) => {
    const id = card.dataset.node;
    card.classList.toggle("active", id === source || id === target);
    card.classList.toggle("relay", id !== source && id !== target && activeRoute.includes(id));
  });
}

function addLog(text) {
  const item = document.createElement("li");
  const time = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  item.textContent = `[${time}] ${text}`;
  eventLog.prepend(item);
}

function updateMetrics() {
  const hops = Math.max(activeRoute.length - 1, 0);
  const latency = 96 + hops * 74 + Math.floor(Math.random() * 28);
  const throughput = (14.6 - hops * 1.4 + Math.random()).toFixed(1);
  const loss = (0.8 + hops * 0.7 + Math.random() * 0.6).toFixed(1);
  const converge = 12 + hops * 3 + Math.floor(Math.random() * 3);

  latencyMetric.textContent = `${latency} ms`;
  throughputMetric.textContent = `${throughput} kbps`;
  lossMetric.textContent = `${loss}%`;
  convergeMetric.textContent = `${converge} s`;
}

function renderRouteTable() {
  routeTable.innerHTML = "";
  routes.forEach((route) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${route.target}</td>
      <td>${route.next}</td>
      <td>${route.hops}</td>
      <td>${route.quality}</td>
    `;
    routeTable.appendChild(tr);
  });
}

function sendMessage() {
  const source = sourceNode.value;
  const target = targetNode.value;
  setRoute(source, target);
  updateMetrics();

  const ttl = Number(ttlInput.value);
  const hops = Math.max(activeRoute.length - 1, 0);
  const content = messageText.value.trim() || "空消息";

  addLog(`${source} 发起消息：“${content}”，TTL=${ttl}。`);

  if (ttl < hops) {
    addLog(`TTL 不足，消息在第 ${ttl} 跳停止转发。`);
    return;
  }

  if (activeRoute.length > 1) {
    activeRoute.slice(1, -1).forEach((id) => {
      addLog(`${id} 完成去重检查，转发到下一跳。`);
    });
  }

  addLog(`${target} 收到消息，路径 ${activeRoute.join(" → ")}。`);
}

function resetDemo() {
  sourceNode.value = "A";
  targetNode.value = "C";
  ttlInput.value = "3";
  ttlValue.textContent = "3 跳";
  messageText.value = "节点 A 请求节点 C 回传链路质量。";
  setRoute("A", "C");
  updateMetrics();
  eventLog.innerHTML = "";
  addLog("系统初始化完成，节点 A/B/C 已加入自组网。");
}

ttlInput.addEventListener("input", () => {
  ttlValue.textContent = `${ttlInput.value} 跳`;
});

sourceNode.addEventListener("change", () => setRoute(sourceNode.value, targetNode.value));
targetNode.addEventListener("change", () => setRoute(sourceNode.value, targetNode.value));
sendButton.addEventListener("click", sendMessage);
resetButton.addEventListener("click", resetDemo);
clearLogButton.addEventListener("click", () => {
  eventLog.innerHTML = "";
});

window.addEventListener("resize", resizeCanvas);

resizeCanvas();
renderRouteTable();
resetDemo();
draw();
