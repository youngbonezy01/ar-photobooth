// The strip canvas is drawn at 300 pixels per inch, so a 600px solo strip is
// 2in wide (a real photobooth strip) and a 6-person sheet is about 7.2in wide.
const PX_PER_INCH = 300;

// ==========================================
// 1. DOWNLOAD FUNCTION
// ==========================================
function downloadStripAsImage() {
  const canvas = document.getElementById("strip-canvas");
  if (!canvas) {
    console.error("Strip canvas not found");
    return;
  }

  try {
    // Convert the canvas content to a JPEG data URL (0.95 is 95% quality)
    const imgData = canvas.toDataURL("image/jpeg", 0.95);

    // Create a temporary anchor element to trigger the browser download
    const link = document.createElement("a");
    link.href = imgData;
    link.download = "teytals-photobooth.jpg"; // The filename the user will see
    // Append to body, trigger click, and clean up
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error("Failed to download:", err);
    alert("Could not download. If you used external stickers, they may need 'crossOrigin' set to 'anonymous'.");
  }
}

// ==========================================
// 2. PRINT FUNCTION (Improved)
// ==========================================
function printStrip() {
  const canvas = document.getElementById("strip-canvas");
  if (!canvas) return;

  try {
    const imgData = canvas.toDataURL("image/png"); // PNG is better for printing
    
    // Open a clean, blank window just for printing
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Print Photo Strip</title>
          <style>
            body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #fff; }
            img { max-width: 100%; max-height: 95vh; object-fit: contain; }
            @media print {
              body { margin: 0; background: #fff; }
              img { max-width: 100%; max-height: 100vh; }
              @page { margin: 0; }
            }
          </style>
        </head>
        <body>
          <img src="${imgData}" onload="setTimeout(() => { window.print(); window.close(); }, 300)" />
        </body>
        </html>
      `);
      printWindow.document.close();
    } else {
      alert("Pop-up blocked! Please allow pop-ups for this site to print the strip.");
    }
  } catch (err) {
    console.error("Failed to print:", err);
    alert("Could not prepare the strip for printing.");
  }
}

// ==========================================
// 3. START OVER FUNCTION
// ==========================================
function startOver() {
  // A. Clear the canvas
  const canvas = document.getElementById("strip-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // B. Reset your global state (adjust 'state' to match your actual variable name in state.js)
  if (typeof window.state !== "undefined") {
    window.state.shots = [];
    window.state.currentShot = 1;
    // Add other resets if needed, e.g., window.state.stickers = [];
  }

  // C. Hide all screens, show the start screen
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.remove("active");
  });
  
  const startScreen = document.getElementById("screen-start");
  if (startScreen) {
    startScreen.classList.add("active");
  }

  // D. Restart the camera preview (uncomment/adjust based on your camera.js functions)
  if (typeof window.startCameraPreview === "function") {
    window.startCameraPreview();
  } else if (typeof window.initCamera === "function") {
    window.initCamera();
  }
  
  console.log("App reset to start screen.");
}

// ==========================================
// 4. UPLOAD FUNCTION (Kept from your original code)
// ==========================================
async function uploadFinalSheet(canvasElement) {
  const imageData = canvasElement.toDataURL("image/jpeg", 0.9);
  console.log("Uploading secure photo...");

  try {
    const response = await fetch("/export_final_image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_data: imageData }),
    });

    const result = await response.json();

    if (response.ok) {
      console.log("Success! Image URL:", result.image_url);
      window.open(result.image_url, "_blank");
    } else {
      console.error("Upload failed:", result.error);
      alert("Sorry, there was an error saving your photo.");
    }
  } catch (error) {
    console.error("Network error:", error);
    alert("Network error. Please try again.");
  }
}

// ==========================================
// 5. WIRE UP THE BUTTONS (THIS WAS MISSING!)
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  const btnDownload = document.getElementById("btn-download-image");
  const btnPrint = document.getElementById("btn-print");
  const btnStartOver = document.getElementById("btn-start-over");

  if (btnDownload) {
    btnDownload.addEventListener("click", downloadStripAsImage);
  }

  if (btnPrint) {
    btnPrint.addEventListener("click", printStrip);
  }

  if (btnStartOver) {
    btnStartOver.addEventListener("click", startOver);
  }
});