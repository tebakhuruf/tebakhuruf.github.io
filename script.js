// Tautan Model Teachable Machine dari pengguna
const URL = "https://teachablemachine.withgoogle.com/models/kmanyOikV/";

let model, webcam, maxPredictions;
let isDetecting = false;

// Variabel untuk fitur suara dan stabilitas
let currentDetected = "";
let stableCount = 0;
const STABLE_THRESHOLD = 15; // Jumlah frame tangan harus diam sebelum AI bersuara
let lastSpokenLetter = "";
let hasStartedDetecting = false;
let indonesianVoice = null;

// Siapkan sistem suara Bahasa Indonesia (perempuan)
function loadVoices() {
    const voices = window.speechSynthesis.getVoices();
    indonesianVoice = voices.find(v => v.lang === 'id-ID' || v.lang === 'id_ID');
}
window.speechSynthesis.onvoiceschanged = loadVoices;
loadVoices();

function speakLetter(letter) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(letter);
    utterance.lang = 'id-ID';
    if (indonesianVoice) {
        utterance.voice = indonesianVoice;
    }
    utterance.rate = 0.9;
    utterance.pitch = 1.3;
    window.speechSynthesis.speak(utterance);
}

async function init() {
    const startBtn = document.getElementById("start-btn");
    const loader = document.getElementById("loader");
    const setupArea = document.getElementById("setup-area");
    
    startBtn.disabled = true;
    startBtn.innerHTML = "Memuat Sistem AI...";
    loader.style.display = "block";

    const modelURL = URL + "model.json";
    const metadataURL = URL + "metadata.json";

    try {
        model = await tmImage.load(modelURL, metadataURL);
        maxPredictions = model.getTotalClasses();
        
        const flip = true; 
        // Render awal 400x400 JS akan di-resize otomatis oleh CSS object-fit: cover
        webcam = new tmImage.Webcam(400, 400, flip); 
        await webcam.setup(); 
        await webcam.play();
        
        document.getElementById("webcam-container").appendChild(webcam.canvas);
        
        setupArea.style.display = "none";
        document.getElementById("game-elements").style.display = "block";
        
        isDetecting = true;
        window.requestAnimationFrame(loop);

    } catch (error) {
        console.error("Gagal memuat:", error);
        loader.style.display = "none";
        startBtn.innerHTML = "Gagal Memuat. Coba Lagi.";
        startBtn.disabled = false;
        alert("Gagal memuat model atau kamera. Pastikan koneksi internet stabil dan izin kamera diberikan.");
    }
}

async function loop() {
    if (webcam && isDetecting) {
        webcam.update();
        await predict();
    }
    window.requestAnimationFrame(loop);
}

async function predict() {
    const prediction = await model.predict(webcam.canvas);
    
    let highestProbability = 0;
    let bestGuess = "-";

    for (let i = 0; i < maxPredictions; i++) {
        if (prediction[i].probability > highestProbability) {
            highestProbability = prediction[i].probability;
            bestGuess = prediction[i].className.toUpperCase();
        }
    }

    const guessDisplay = document.getElementById("current-guess");
    const probDisplay = document.getElementById("prob-display");
    const resultPanel = document.getElementById("result-panel");
    const detectTitle = document.getElementById("detect-title");
    const instructionBox = document.getElementById("instruction-box");

    if (highestProbability > 0.75) {
        if (!hasStartedDetecting) {
            hasStartedDetecting = true;
            detectTitle.innerHTML = "Mendeteksi Huruf";
            // Mereset styling kustom karena kita sekarang mengandalkan CSS responsif penuh
            detectTitle.style.cssText = ""; 
            
            instructionBox.style.display = "none";
            guessDisplay.style.display = "block";
            probDisplay.style.display = "inline-block";
        }

        guessDisplay.innerText = bestGuess;
        probDisplay.innerText = `Akurasi: ${(highestProbability * 100).toFixed(0)}%`;
        
        resultPanel.classList.add("active");
        resultPanel.style.background = "linear-gradient(135deg, #00b09b 0%, #96c93d 100%)";

        if (bestGuess === currentDetected) {
            stableCount++;
            if (stableCount === STABLE_THRESHOLD && bestGuess !== lastSpokenLetter) {
                speakLetter(bestGuess);
                lastSpokenLetter = bestGuess;
            }
        } else {
            currentDetected = bestGuess;
            stableCount = 0;
        }

    } else {
        if (hasStartedDetecting) {
            guessDisplay.innerText = "?";
            probDisplay.innerText = "Bentuk tidak dikenali...";
            
            resultPanel.classList.remove("active");
            resultPanel.style.background = "linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)";
        }

        currentDetected = "";
        stableCount = 0;
        lastSpokenLetter = "";
    }
}
