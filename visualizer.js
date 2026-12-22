const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

canvas.ondblclick = () => {
    fullscreenBtn.click();
};

let phase = 0;
let lastBeatTime = 0;
let runningBassAvg = 0;

const cols = 72;
const rows = 46;
const beatCooldown = 220;
const terrainHistory = [];
let smoothedHeights = new Float32Array(cols);

function draw() {
    requestAnimationFrame(draw);
    analyzer.getByteFrequencyData(freqData);
    phase += 0.04;

    let energySum = 0;
    for (let i = 0; i < 40; i++) {
        energySum += freqData[i];
    }
    const currentEnergy = energySum / 40;
    runningBassAvg = runningBassAvg * 0.95 + currentEnergy * 0.05;

    const now = performance.now();
    if (currentEnergy > runningBassAvg * 1.12 && currentEnergy > 35 && now - lastBeatTime > beatCooldown) {
        baseHue = (baseHue + 45 + Math.random() * 270) % 360;
        lastBeatTime = now;
    }

    const currentRow = new Float32Array(cols);

    for (let i = 0; i < cols; i++) {
        const mirrorIndex = Math.abs(i - cols / 2);
        const freqBin = Math.floor((mirrorIndex / (cols / 2)) * 45);
        const rawAudio = (freqData[freqBin] || 0) / 255;
        const dramaticBoost = Math.pow(rawAudio, 1.15) * 4.5;

        const hillShape =
            Math.sin(i * 0.24 + phase) * 0.85 +
            Math.cos(i * 0.48 - phase * 0.7) * 0.55 +
            Math.sin(i * 0.12 + phase * 0.4) * 0.65;

        const targetHeight = Math.max(0, (hillShape + 0.85) * (0.18 + dramaticBoost));
        smoothedHeights[i] += (targetHeight - smoothedHeights[i]) * 0.28;
        currentRow[i] = smoothedHeights[i];
    }

    terrainHistory.unshift(currentRow);
    if (terrainHistory.length > rows) {
        terrainHistory.pop();
    }

    ctx.fillStyle = `hsla(${baseHue}, 35%, 4%, 0.42)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const peakScale = canvas.height * 0.35;

    [-1, 1].forEach(dir => {
        const grid = [];

        for (let r = 0; r < terrainHistory.length; r++) {
            const depth = r / rows;
            const perspective = 1 + Math.pow(depth, 1.55) * 2.5;
            const baseDistance = 10 + Math.pow(depth, 1.45) * (centerY - 5);
            const rowPoints = [];

            for (let c = 0; c < cols; c++) {
                const normX = (c / (cols - 1)) * 2 - 1;
                const x = centerX + normX * centerX * perspective;
                const mountainPeak = terrainHistory[r][c] * peakScale * perspective;
                const y = centerY + dir * (baseDistance - mountainPeak);
                rowPoints.push({ x, y, peak: terrainHistory[r][c] });
            }
            grid.push(rowPoints);
        }

        for (let r = grid.length - 1; r >= 0; r--) {
            const depth = r / rows;
            const fade = Math.pow(1 - depth, 1.25);

            const hue = (baseHue + depth * 22) % 360;
            const lightness = 72 - depth * 35;
            const color = `hsla(${hue}, 100%, ${lightness}%, ${fade * 0.9})`;

            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = r < 4 ? 2.6 : 1.0;
            if (r < 2) {
                ctx.shadowBlur = 28;
                ctx.shadowColor = `hsl(${baseHue}, 100%, 70%)`;
            } else {
                ctx.shadowBlur = 0;
            }

            for (let c = 0; c < cols; c++) {
                const pt = grid[r][c];
                if (c === 0) ctx.moveTo(pt.x, pt.y);
                else ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();

            if (r < grid.length - 1) {
                ctx.beginPath();
                ctx.strokeStyle = `hsla(${hue}, 90%, ${lightness - 6}%, ${fade * 0.42})`;
                ctx.lineWidth = 0.8;

                for (let c = 0; c < cols; c++) {
                    const pt = grid[r][c];
                    const nextPt = grid[r + 1][c];
                    ctx.moveTo(pt.x, pt.y);
                    ctx.lineTo(nextPt.x, nextPt.y);

                    if (pt.peak > 0.35 && r > 1) {
                        ctx.fillStyle = `hsla(${baseHue}, 100%, 85%, ${fade * 0.9})`;
                        ctx.fillRect(pt.x - 1.4, pt.y - 1.4, 2.8, 2.8);
                    }
                }
                ctx.stroke();
            }
        }
    });

    ctx.shadowBlur = 0;
}
