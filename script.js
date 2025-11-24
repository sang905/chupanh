// Danh sách file khung tạo dáng mặc định
const poseImages = ["poses/pose1.png", "poses/pose2.png", "poses/pose3.png"];

const video = document.getElementById("camera");
const poseOverlay = document.getElementById("poseOverlay");
const canvas = document.getElementById("snapshot");
const statusEl = document.getElementById("status");

const prevPoseBtn = document.getElementById("prevPoseBtn");
const nextPoseBtn = document.getElementById("nextPoseBtn");
const poseLabel = document.getElementById("poseLabel");

const opacityRange = document.getElementById("opacityRange");

const switchCameraBtn = document.getElementById("switchCameraBtn");
const captureBtn = document.getElementById("captureBtn");
const downloadBtn = document.getElementById("downloadBtn");

const poseUploadInput = document.getElementById("poseUpload");

let currentPoseIndex = 0;
let currentStream = null;
let useFrontCamera = false;

// Trạng thái khi dùng hình upload
let isUsingUploadedPose = false;
let uploadedPoseUrl = null;

// ====== Khởi động camera ======
async function startCamera() {
  try {
    if (currentStream) {
      currentStream.getTracks().forEach((t) => t.stop());
    }

    const constraints = {
      video: {
        facingMode: useFrontCamera ? "user" : "environment",
      },
      audio: false,
    };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    currentStream = stream;
    video.srcObject = stream;
    statusEl.textContent = "Camera đã mở – hãy tạo dáng theo khung.";
  } catch (error) {
    console.error("Không mở được camera:", error);
    statusEl.textContent =
      "Không mở được camera. Hãy kiểm tra quyền truy cập (HTTPS / quyền camera).";
  }
}

// ====== Đổi khung mặc định ======
function updatePose() {
  isUsingUploadedPose = false;
  if (uploadedPoseUrl) {
    URL.revokeObjectURL(uploadedPoseUrl);
    uploadedPoseUrl = null;
  }
  poseOverlay.src = poseImages[currentPoseIndex];
  poseLabel.textContent = `Khung ${currentPoseIndex + 1}`;
}

prevPoseBtn.addEventListener("click", () => {
  currentPoseIndex =
    currentPoseIndex === 0 ? poseImages.length - 1 : currentPoseIndex - 1;
  updatePose();
});

nextPoseBtn.addEventListener("click", () => {
  currentPoseIndex = (currentPoseIndex + 1) % poseImages.length;
  updatePose();
});

// ====== Đổi độ mờ khung ======
opacityRange.addEventListener("input", () => {
  poseOverlay.style.opacity = opacityRange.value;
});

// ====== Đổi camera trước / sau ======
switchCameraBtn.addEventListener("click", async () => {
  useFrontCamera = !useFrontCamera;
  await startCamera();
});

// ====== Upload hình làm khung ======
poseUploadInput.addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  if (uploadedPoseUrl) {
    URL.revokeObjectURL(uploadedPoseUrl);
  }
  uploadedPoseUrl = url;
  isUsingUploadedPose = true;

  poseOverlay.src = uploadedPoseUrl;
  poseLabel.textContent = "Khung: Hình tải lên";
  statusEl.textContent =
    "Đã tải hình làm khung. Hãy căn người theo dáng trong ảnh và bấm chụp.";
});

// ====== Chụp ảnh ======
captureBtn.addEventListener("click", () => {
  if (!currentStream) {
    statusEl.textContent = "Chưa có camera. Vui lòng cho phép truy cập camera.";
    return;
  }

  const videoTrack = currentStream.getVideoTracks()[0];
  const settings = videoTrack.getSettings();
  const width = settings.width || video.videoWidth || 720;
  const height = settings.height || video.videoHeight || 1280;

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");

  // Vẽ frame từ video
  ctx.drawImage(video, 0, 0, width, height);

  // Vẽ overlay khung tạo dáng lên canvas
  const overlayImage = new Image();
  overlayImage.src = poseOverlay.src;
  overlayImage.onload = () => {
    ctx.globalAlpha = parseFloat(opacityRange.value);
    ctx.drawImage(overlayImage, 0, 0, width, height);
    ctx.globalAlpha = 1.0;

    canvas.classList.remove("hidden");
    statusEl.textContent = "Đã chụp xong! Bấm 'Tải ảnh' để lưu.";
    downloadBtn.disabled = false;
  };

  overlayImage.onerror = () => {
    statusEl.textContent =
      "Không tải được overlay. Vẫn chụp được ảnh nhưng không có khung.";
    canvas.classList.remove("hidden");
    downloadBtn.disabled = false;
  };
});

// ====== Tải ảnh xuống ======
downloadBtn.addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/jpeg", 0.95);
  const time = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  link.download = `posecam-${time}.jpg`;
  link.click();
});

// ====== Khởi tạo ======
window.addEventListener("load", () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    statusEl.textContent =
      "Trình duyệt không hỗ trợ camera (getUserMedia). Hãy dùng Chrome / Edge / Safari mới.";
    return;
  }
  updatePose();
  startCamera();
});
