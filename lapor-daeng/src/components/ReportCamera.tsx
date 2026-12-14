import { useEffect, useRef, useState } from "react";
import { Camera, SwitchCamera } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type CameraSession = { stream?: MediaStream };
const defaultCamera = { facingMode: { ideal: "environment" } };

function stopCamera(session: CameraSession | null) {
  session?.stream?.getTracks().forEach((track) => track.stop());
}

async function getSwitchTarget(track: MediaStreamTrack): Promise<MediaTrackConstraints | null> {
  const { deviceId, facingMode } = track.getSettings();
  let cameras: MediaDeviceInfo[] = [];
  try {
    cameras = (await navigator.mediaDevices.enumerateDevices()).filter(({ kind }) => kind === "videoinput");
  } catch (reason) {
    console.warn("Daftar kamera tidak tersedia.", reason);
  }
  if (cameras.length === 1) return null;
  if (facingMode === "user" || facingMode === "environment") {
    return { facingMode: { exact: facingMode === "user" ? "environment" : "user" } };
  }
  const current = cameras.findIndex((camera) => camera.deviceId === deviceId);
  const next = cameras[(current + 1) % cameras.length]?.deviceId;
  return cameras.length > 1 && next && next !== deviceId ? { deviceId: { exact: next } } : null;
}

function cameraError(reason: unknown) {
  if (reason instanceof DOMException) {
    if (reason.name === "NotAllowedError") {
      return "Izin kamera ditolak. Izinkan kamera di pengaturan browser atau pilih foto dari galeri.";
    }
    if (reason.name === "NotFoundError") {
      return "Kamera tidak ditemukan. Pilih foto dari galeri.";
    }
  }
  return "Kamera tidak dapat dibuka. Pastikan kamera tidak dipakai aplikasi lain atau pilih foto dari galeri.";
}

export function ReportCamera({
  disabled,
  onPhoto,
}: {
  disabled: boolean;
  onPhoto: (file: File) => void;
}) {
  const sessionRef = useRef<CameraSession | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [switchTarget, setSwitchTarget] = useState<MediaTrackConstraints | null>(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => {
    stopCamera(sessionRef.current);
    sessionRef.current = null;
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (video && stream) {
      const session = sessionRef.current;
      video.srcObject = stream;
      void video.play().catch((reason: unknown) => {
        if (sessionRef.current !== session) return;
        stopCamera(session);
        sessionRef.current = null;
        setStream(null);
        setReady(false);
        setSwitchTarget(null);
        setError(cameraError(reason));
      });
      return () => { video.srcObject = null; };
    }
  }, [stream]);

  const resetCamera = () => {
    stopCamera(sessionRef.current);
    sessionRef.current = null;
    setStream(null);
    setSwitchTarget(null);
    setReady(false);
    setCapturing(false);
    setError("");
  };

  const startCamera = async (target: MediaTrackConstraints, previous?: MediaTrackConstraints) => {
    resetCamera();
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError("Kamera web memerlukan browser yang mendukung dan alamat HTTPS atau localhost. Pilih foto dari galeri jika kamera tidak tersedia.");
      return;
    }

    const session: CameraSession = {};
    sessionRef.current = session;
    let activeStream: MediaStream;
    try {
      activeStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: target });
    } catch (reason) {
      if (sessionRef.current !== session) return;
      if (!previous) {
        setError(cameraError(reason));
        return;
      }
      try {
        activeStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: previous });
      } catch (restoreError) {
        if (sessionRef.current === session) setError(cameraError(restoreError));
        return;
      }
      if (sessionRef.current === session) {
        setError("Tidak bisa beralih ke kamera lain. Kamera sebelumnya tetap digunakan.");
      }
    }

    session.stream = activeStream;
    if (sessionRef.current !== session) {
      stopCamera(session);
      return;
    }
    setStream(activeStream);
    const [track] = activeStream.getVideoTracks();
    if (track) {
      const next = await getSwitchTarget(track);
      if (sessionRef.current === session) setSwitchTarget(next);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) void startCamera(defaultCamera);
    else resetCamera();
  };

  const switchCamera = () => {
    const track = sessionRef.current?.stream?.getVideoTracks()[0];
    if (!track || !switchTarget) return;
    const { deviceId, facingMode } = track.getSettings();
    const previous = deviceId ? { deviceId: { exact: deviceId } } :
      facingMode ? { facingMode: { exact: facingMode } } : defaultCamera;
    void startCamera(switchTarget, previous);
  };

  const capturePhoto = () => {
    const session = sessionRef.current;
    const video = videoRef.current;
    if (!session || !video?.videoWidth || !video.videoHeight ||
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
      !session.stream?.getVideoTracks().some((track) => track.readyState === "live")) {
      setError("Gambar kamera tidak tersedia. Tutup dan buka kembali kamera atau pilih foto dari galeri.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Browser tidak dapat memproses gambar kamera. Pilih foto dari galeri.");
      return;
    }
    setError("");
    setCapturing(true);
    context.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (sessionRef.current !== session) return;
      setCapturing(false);
      if (!blob) {
        setError("Foto tidak dapat disimpan. Coba ambil ulang atau pilih foto dari galeri.");
        return;
      }
      handleOpenChange(false);
      onPhoto(new File([blob], "foto-laporan.jpg", { type: blob.type }));
    }, "image/jpeg", 0.9);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className="h-auto min-h-11 whitespace-normal px-2 py-2 text-xs"
        >
          <Camera className="h-4 w-4 shrink-0" />
          Ambil foto
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Kamera perangkat</DialogTitle>
          <DialogDescription>Arahkan kamera ke kondisi yang ingin dilaporkan.</DialogDescription>
        </DialogHeader>
        {stream && (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            onPlaying={() => setReady(true)}
            className="max-h-[50dvh] w-full rounded-xl bg-black object-contain"
          />
        )}
        {error ? (
          <p role="alert" className="text-sm text-[#96281B]">{error}</p>
        ) : !ready && (
          <p role="status" className="text-sm text-[#5B6B7B]">
            Membuka kamera. Izinkan akses jika browser memintanya.
          </p>
        )}
        <DialogFooter>
          {switchTarget && (
            <Button type="button" variant="outline" disabled={!ready || capturing} onClick={switchCamera}>
              <SwitchCamera className="h-4 w-4" aria-hidden="true" />
              Ganti kamera
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Batal
          </Button>
          <Button type="button" disabled={!ready || capturing} onClick={capturePhoto}>
            Potret
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
