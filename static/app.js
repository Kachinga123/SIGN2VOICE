let lastAnnouncedHands = 0;
// ==========================================
// SIGN2VOICE - KENYAN SIGN LANGUAGE PROJECT
// ==========================================

// CAMERA ELEMENTS
const video = document.getElementById("camera");
const canvas = document.getElementById("outputCanvas");
const canvasCtx = canvas.getContext("2d");

// INTERFACE ELEMENTS
const cameraStatus = document.getElementById("cameraStatus");
const translation = document.getElementById("translation");

const startButton = document.getElementById("startCamera");
const stopButton = document.getElementById("stopCamera");
const speakButton = document.getElementById("speakButton");
const clearButton = document.getElementById("clearButton");

// CAMERA AND AI VARIABLES
let cameraStream = null;
let handLandmarker = null;
let aiReady = false;
let detectionAnimationId = null;

// KSL DATA RECORDING VARIABLES
let recordedSamples = [];
let isRecording = false;
let currentSignLabel = "";


// ==========================================
// LOAD MEDIAPIPE AI MODEL
// ==========================================

async function loadHandModel() {

    try {

        cameraStatus.textContent =
            "Loading AI hand detection...";

        const visionModule = await import(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm"
        );

        const vision =
            await visionModule.FilesetResolver.forVisionTasks(
                "/static/wasm"
            );

        handLandmarker =
            await visionModule.HandLandmarker.createFromOptions(
                vision,
                {
                    baseOptions: {
                        modelAssetPath:
                            "/static/models/hand_landmarker.task"
                    },

                    runningMode: "VIDEO",
                    numHands: 2
                }
            );

        aiReady = true;

        cameraStatus.textContent =
            "AI hand detection loaded successfully.";

    } catch (error) {

        aiReady = false;

        cameraStatus.textContent =
            "Camera works, but AI could not load: " +
            error.message;

        console.error("AI loading error:", error);
    }
}


// ==========================================
// RECORD KSL HAND LANDMARKS
// ==========================================

function recordLandmarks(landmarks) {

    if (!isRecording || landmarks.length === 0) {
        return;
    }

    const sample = {

        label: currentSignLabel,

        timestamp: Date.now(),

        hands: landmarks.map(hand =>

            hand.map(point => ({

                x: point.x,
                y: point.y,
                z: point.z

            }))

        )
    };

    recordedSamples.push(sample);
}


// ==========================================
// DETECT HANDS AND DRAW LANDMARKS
// ==========================================

function detectHands() {

    if (!cameraStream || !aiReady || !handLandmarker) {
        return;
    }

    if (video.readyState >= 2) {

        try {

            // GET AI HAND DETECTION RESULTS
            const results = handLandmarker.detectForVideo(
                video,
                performance.now()
            );

            const numberOfHands = results.landmarks.length;

   if (numberOfHands !== lastAnnouncedHands) {
    if (numberOfHands === 1) {
        speakSign2Voice("One hand raised.");
    } 
    else if (numberOfHands === 2) {
        speakSign2Voice("Two hands raised.");
    }

    lastAnnouncedHands = numberOfHands;
}


            // RECORD LANDMARKS WHEN RECORDING IS ACTIVE
            recordLandmarks(results.landmarks);

            // MATCH CANVAS SIZE TO CAMERA VIDEO
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            // CLEAR PREVIOUS DRAWINGS
            canvasCtx.clearRect(
                0,
                0,
                canvas.width,
                canvas.height
            );

            // DRAW RED DOTS ON DETECTED HAND LANDMARKS
            for (const landmarks of results.landmarks) {

                for (const point of landmarks) {

                    canvasCtx.beginPath();

                    canvasCtx.arc(
                        point.x * canvas.width,
                        point.y * canvas.height,
                        5,
                        0,
                        2 * Math.PI
                    );

                    canvasCtx.fillStyle = "#ff0000";
                    canvasCtx.fill();
                }
            }

            // DISPLAY DETECTION STATUS
            if (numberOfHands === 0) {

                cameraStatus.textContent =
                    "AI ready. Show your hands to the camera.";

            } else {

                cameraStatus.textContent =
                    numberOfHands +
                    " hand(s) detected successfully!";
            }

        } catch (error) {

            console.error("Detection error:", error);

            cameraStatus.textContent =
                "Hand detection error.";
        }
    }

    // CONTINUE DETECTION
    detectionAnimationId =
        requestAnimationFrame(detectHands);
}


// ==========================================
// START CAMERA
// ==========================================

startButton.addEventListener("click", async () => {

    try {

        if (cameraStream) {
            return;
        }

        cameraStatus.textContent =
            "Opening camera...";

        if (!navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia) {

            throw new Error(
                "Camera access is unavailable. Use localhost or HTTPS."
            );
        }

        cameraStream =
            await navigator.mediaDevices.getUserMedia({

                video: true,
                audio: false

            });

        video.srcObject = cameraStream;

        await video.play();

        cameraStatus.textContent =
            "Camera is working successfully.";

        // LOAD AI MODEL
        if (!aiReady) {

            await loadHandModel();
        }

        // START HAND DETECTION
        if (aiReady) {

            detectHands();
        }

    } catch (error) {

        cameraStatus.textContent =
            "Camera error: " + error.message;

        console.error("Camera error:", error);
    }
});


// ==========================================
// STOP CAMERA
// ==========================================

stopButton.addEventListener("click", () => {

    // STOP DETECTION
    if (detectionAnimationId) {

        cancelAnimationFrame(detectionAnimationId);

        detectionAnimationId = null;
    }

    // STOP CAMERA STREAM
    if (cameraStream) {

        cameraStream.getTracks().forEach(track => {
            track.stop();
        });

        cameraStream = null;
    }

    video.srcObject = null;

    // STOP RECORDING
    isRecording = false;

    // CLEAR CANVAS
    canvasCtx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    cameraStatus.textContent =
        "Camera stopped.";

    recordingStatus.textContent =
        "Recording is inactive.";
});


// ==========================================
// ENGLISH SPEECH
// ==========================================

function speakEnglish() {

    const message = translation.textContent;

    if (!message ||
        message === "Your translation will appear here.") {

        alert("No translation available yet.");

        return;
    }

    const speech =
        new SpeechSynthesisUtterance(message);

    speech.lang = "en-GB";
    speech.rate = 0.9;

    window.speechSynthesis.cancel();

    window.speechSynthesis.speak(speech);
}

speakButton.addEventListener("click", speakEnglish);


// ==========================================
// CLEAR TRANSLATION
// ==========================================

clearButton.addEventListener("click", () => {

    translation.textContent =
        "Your translation will appear here.";

    window.speechSynthesis.cancel();
});


// ==========================================
// DEMO PHRASES
// ==========================================

document.querySelectorAll(".demo").forEach(button => {

    button.addEventListener("click", () => {

        translation.textContent =
            button.dataset.text;

        speakEnglish();
    });

});


// ==========================================
// KSL RECORDING CONTROLS
// ==========================================

const signLabelInput =
    document.getElementById("signLabel");

const startRecordingButton =
    document.getElementById("startRecording");

const stopRecordingButton =
    document.getElementById("stopRecording");

const downloadDatasetButton =
    document.getElementById("downloadDataset");

const recordingStatus =
    document.getElementById("recordingStatus");


// ==========================================
// START RECORDING
// ==========================================

startRecordingButton.addEventListener("click", () => {

    const label = signLabelInput.value.trim();

    if (!label) {

        alert("Please enter the name of the sign first.");

        return;
    }

    if (!aiReady || !cameraStream) {

        alert("Please start the camera and wait for AI detection.");

        return;
    }

    currentSignLabel = label.toUpperCase();

    isRecording = true;

    recordingStatus.textContent =
        "Recording sign: " + currentSignLabel;

});


// ==========================================
// STOP RECORDING
// ==========================================

stopRecordingButton.addEventListener("click", () => {

    isRecording = false;

    recordingStatus.textContent =
        "Recording stopped. Samples collected: " +
        recordedSamples.length;

});


// ==========================================
// DOWNLOAD DATASET
// ==========================================

downloadDatasetButton.addEventListener("click", () => {

    if (recordedSamples.length === 0) {

        alert("No samples recorded yet.");

        return;
    }

    const data =
        JSON.stringify(recordedSamples, null, 2);

    const file = new Blob(
        [data],
        {
            type: "application/json"
        }
    );

    const url = URL.createObjectURL(file);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        "SIGN2VOICE_KSL_Dataset.json";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);

});

// SIGN2VOICE speech test
function speakSign2Voice(text) {
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-US";
    speech.rate = 0.9;
    window.speechSynthesis.speak(speech);
}

console.log("SIGN2VOICE speech system ready!");
speakSign2Voice("SIGN2VOICE speech system is working!");