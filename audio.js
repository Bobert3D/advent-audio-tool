const file = document.getElementById("file");
const audio = document.getElementById("audio");
const hud = document.getElementById("hud");
const fullscreenBtn = document.getElementById("fullscreenBtn");
const songTitle = document.getElementById("songTitle");
const dropOverlay = document.getElementById("dropOverlay");

let audioCtx;
let analyzer;
let freqData;
let isDrawing = false;
let hideTimer;
let baseHue = 66;

function showHud() {
    hud.classList.remove("hidden");
    clearTimeout(hideTimer);
    if (!audio.paused) {
        hideTimer = setTimeout(() => {
            hud.classList.add("hidden");
        }, 2500);
    }
}

window.addEventListener("mousemove", showHud);

audio.addEventListener("pause", () => {
    clearTimeout(hideTimer);
    hud.classList.remove("hidden");
});

audio.addEventListener("play", showHud);

fullscreenBtn.onclick = () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
    } else {
        document.exitFullscreen();
    }
};

document.addEventListener("fullscreenchange", () => {
    fullscreenBtn.textContent = document.fullscreenElement ? "Exit Fullscreen" : "Fullscreen";
    resizeCanvas();
});

function loadAudioFile(audioFile) {
    if (!audioFile || !audioFile.type.startsWith("audio/")) return;
    audio.src = URL.createObjectURL(audioFile);
    songTitle.textContent = audioFile.name.replace(/\.[^/.]+$/, "");
    baseHue = Math.random() * 360;
    audio.play();
}

file.onchange = () => {
    if (!file.files.length) return;
    loadAudioFile(file.files[0]);
};

audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 256;
        freqData = new Uint8Array(analyzer.frequencyBinCount);
    }

    audioCtx.resume();

    if (!isDrawing) {
        isDrawing = true;
        draw();
    }
};

window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;

    const key = e.key.toLowerCase();

    if (e.code === "Space") {
        e.preventDefault();
        if (!audio.src) return;
        audio.paused ? audio.play() : audio.pause();
    } else if (key === "f") {
        fullscreenBtn.click();
    } else if (key === "c") {
        baseHue = Math.random() * 360;
    } else if (e.code === "ArrowRight" && audio.src) {
        audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5);
    } else if (e.code === "ArrowLeft" && audio.src) {
        audio.currentTime = Math.max(0, audio.currentTime - 5);
    } else if (e.code === "ArrowUp") {
        e.preventDefault();
        audio.volume = Math.min(1, audio.volume + 0.1);
    } else if (e.code === "ArrowDown") {
        e.preventDefault();
        audio.volume = Math.max(0, audio.volume - 0.1);
    }
});

let dragCounter = 0;
window.addEventListener("dragenter", (e) => {
    e.preventDefault();
    dragCounter++;
    dropOverlay.classList.add("active");
});

window.addEventListener("dragover", (e) => {
    e.preventDefault();
});

window.addEventListener("dragleave", (e) => {
    e.preventDefault();
    dragCounter--;
    if (dragCounter === 0) {
        dropOverlay.classList.remove("active");
    }
});

window.addEventListener("drop", (e) => {
    e.preventDefault();
    dragCounter = 0;
    dropOverlay.classList.remove("active");
    if (e.dataTransfer.files.length) {
        loadAudioFile(e.dataTransfer.files[0]);
    }
});
