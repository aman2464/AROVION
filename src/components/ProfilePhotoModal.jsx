import { useEffect, useRef, useState } from "react";
import {
  X,
  Camera,
  Image as ImageIcon,
  Trash2,
  Edit3,
  ArrowLeft,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

export default function ProfilePhotoModal({
  avatarUrl,
  fullName = "AROVION Member",
  removing = false,
  onClose,
  onSelectImageForCrop,
  onRemovePhoto,
}) {
  const [view, setView] = useState("zoom"); // "zoom" | "edit" | "camera"
  const [cameraError, setCameraError] = useState("");
  const [startingCamera, setStartingCamera] = useState(false);
  const [facingMode, setFacingMode] = useState("user");

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Stop camera automatically when modal closes or switches away from camera view
  useEffect(() => {
    if (view !== "camera") {
      stopCamera();
    }
    return () => stopCamera();
  }, [view]);

  const startCamera = async (mode = facingMode) => {
    setCameraError("");
    setStartingCamera(true);
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Camera access is not supported in this browser. Please choose a photo from your gallery."
      );
      setStartingCamera(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setCameraError(
          "Camera permission was denied. Please allow camera access in your browser settings and try again."
        );
      } else {
        setCameraError("Could not access camera: " + (err.message || "Unknown error"));
      }
    } finally {
      setStartingCamera(false);
    }
  };

  const handleOpenCamera = () => {
    setView("camera");
    setTimeout(() => startCamera(facingMode), 60);
  };

  const handleFlipCamera = () => {
    const nextMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");

    // Mirror horizontally for front camera so the captured image matches the preview
    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    stopCamera();
    onSelectImageForCrop(dataUrl);
  };

  const handleGalleryFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      onSelectImageForCrop(ev.target.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleCloseAll = () => {
    stopCamera();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      onClick={handleCloseAll}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-md w-full bg-[#0f172a] border border-white/15 rounded-3xl p-6 shadow-2xl text-white"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            {view !== "zoom" && (
              <button
                type="button"
                onClick={() => setView(view === "camera" ? "edit" : "zoom")}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h3 className="text-lg font-extrabold">
              {view === "zoom" && "Profile Picture"}
              {view === "edit" && "Update Profile Photo"}
              {view === "camera" && "Take a Picture"}
            </h3>
          </div>

          <button
            type="button"
            onClick={handleCloseAll}
            disabled={removing}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hidden Gallery File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleGalleryFileChange}
          className="hidden"
        />

        {/* VIEW 1: ZOOMED PROFILE PICTURE + EDIT / REMOVE */}
        {view === "zoom" && (
          <div className="flex flex-col items-center">
            <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-full overflow-hidden border-4 border-amber-400/90 shadow-2xl bg-gradient-to-br from-amber-500/20 to-emerald-500/20 flex items-center justify-center mb-5">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-7xl font-extrabold text-amber-400">
                  {(fullName || "A").charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <p className="text-sm font-bold text-slate-200 mb-5">{fullName}</p>

            <div className="flex gap-3 w-full">
              <button
                type="button"
                onClick={() => setView("edit")}
                disabled={removing}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Edit3 className="w-4 h-4" />
                Edit Photo
              </button>

              {avatarUrl && (
                <button
                  type="button"
                  onClick={onRemovePhoto}
                  disabled={removing}
                  className="flex-1 py-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {removing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Removing...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" /> Remove Photo
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: EDIT OPTIONS (TAKE PICTURE vs CHOOSE FROM GALLERY) */}
        {view === "edit" && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400 mb-3">
              Choose how you want to set your profile picture. You will be able to crop and adjust it before saving.
            </p>

            <button
              type="button"
              onClick={handleOpenCamera}
              className="w-full p-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-emerald-400/30 hover:border-emerald-400/70 flex items-center gap-4 text-left transition cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <Camera className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-white">Take Picture</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Ask permission to use your camera & capture a live photo
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-amber-400/30 hover:border-amber-400/70 flex items-center gap-4 text-left transition cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <ImageIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-white">
                  Choose from Gallery
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select an existing photo from your device & crop it
                </p>
              </div>
            </button>
          </div>
        )}

        {/* VIEW 3: LIVE CAMERA CAPTURE */}
        {view === "camera" && (
          <div className="space-y-4">
            <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-slate-950 border border-white/15 flex items-center justify-center">
              {startingCamera && (
                <div className="flex flex-col items-center gap-2 text-slate-300 text-xs">
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
                  <span>Requesting camera permission...</span>
                </div>
              )}

              {cameraError && (
                <div className="p-5 text-center space-y-3">
                  <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                  >
                    Try Again
                  </button>
                </div>
              )}

              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  facingMode === "user" ? "-scale-x-100" : ""
                } ${startingCamera || cameraError ? "hidden" : "block"}`}
              />

              {/* Circular alignment guide */}
              {!startingCamera && !cameraError && (
                <div className="absolute inset-6 rounded-full border-2 border-dashed border-amber-400/60 pointer-events-none" />
              )}
            </div>

            {!cameraError && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  disabled={startingCamera}
                  className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-4 h-4" /> Flip
                </button>

                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  disabled={startingCamera}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-lg"
                >
                  <Camera className="w-4 h-4" /> Capture & Crop
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}