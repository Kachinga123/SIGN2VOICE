
const video = document.getElementById("camera");
const cameraStatus = document.getElementById("cameraStatus");
const translation = document.getElementById("translation");

const startButton = document.getElementById("startCamera");
const stopButton = document.getElementById("stopCamera");
const speakButton = document.getElementById("speakButton");
const clearButton = document.getElementById("clearButton");

let cameraStream = null;

// START CAMERA
startButton.addEventListener("click", async () => {
    try {
        cameraStatus.textContent = "Opening camera...";

        if (!navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia) {
            throw new Error("Camera access is unavailable. Use localhost or HTTPS.");
        }

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
        });

        video.srcObject = cameraStream;
        await video.play();

        cameraStatus.textContent = "Camera is working successfully.";

    } catch (error) {
        cameraStatus.textContent = "Camera error: " + error.message;
        console.error("Camera error:", error);
    }
});

// STOP CAMERA
stopButton.addEventListener("click", () => {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    video.srcObject = null;
    cameraStatus.textContent = "Camera stopped.";
});

// SPEAK ENGLISH
function speakEnglish() {
    const message = translation.textContent;

    if (!message ||
        message === "Your translation will appear here.") {
        alert("No translation available yet.");
        return;
    }

    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-GB";
    speech.rate = 0.9;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
}

speakButton.addEventListener("click", speakEnglish);

// CLEAR TRANSLATION
clearButton.addEventListener("click", () => {
    translation.textContent = "Your translation will appear here.";
    window.speechSynthesis.cancel();
});

// DEMO PHRASES
document.querySelectorAll(".demo").forEach(button => {
    button.addEventListener("click", () => {
        translation.textContent = button.dataset.text;
        speakEnglish();
    });
});
