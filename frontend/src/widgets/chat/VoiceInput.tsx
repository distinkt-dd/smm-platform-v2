import { useEffect, useRef, useState } from "react";
import { transcribeAudio } from "../../entities/chat/api/chat-api";

const recordingTypes = [
  "audio/webm;codecs=opus",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];
const recordingLimitMs = 60_000;

type Recording = {
  request: AbortController;
  recorder?: MediaRecorder;
  stream?: MediaStream;
  timer?: ReturnType<typeof setTimeout>;
};

function releaseMicrophone(recording: Recording) {
  clearTimeout(recording.timer);
  recording.stream?.getTracks().forEach((track) => track.stop());
}

export function VoiceInput({
  disabled,
  onTranscript,
}: {
  disabled: boolean;
  onTranscript: (text: string) => void;
}) {
  const active = useRef<Recording | null>(null);
  const [stage, setStage] = useState<
    "idle" | "permission" | "recording" | "processing"
  >("idle");
  const [error, setError] = useState("");

  useEffect(
    () => () => {
      const recording = active.current;
      if (!recording) return;
      recording.request.abort();
      releaseMicrophone(recording);
    },
    [],
  );

  const start = async () => {
    if (active.current) return;
    setError("");
    const mimeType =
      globalThis.MediaRecorder &&
      recordingTypes.find((type) => MediaRecorder.isTypeSupported(type));
    if (!navigator.mediaDevices?.getUserMedia || !mimeType) {
      setError("В этом браузере или на этом адресе запись недоступна.");
      return;
    }

    const recording: Recording = { request: new AbortController() };
    active.current = recording;
    const { signal } = recording.request;
    const finish = () => {
      releaseMicrophone(recording);
      if (signal.aborted) return;
      active.current = null;
      setStage("idle");
    };
    setStage("permission");
    try {
      recording.stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      if (signal.aborted) {
        releaseMicrophone(recording);
        return;
      }
      const recorder = new MediaRecorder(recording.stream, { mimeType });
      recording.recorder = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data);
      };
      recorder.onerror = () => {
        if (signal.aborted) return;
        setError("Запись прервалась. Попробуйте снова.");
        finish();
        recording.request.abort();
      };
      recorder.onstop = async () => {
        releaseMicrophone(recording);
        if (signal.aborted) return;
        setStage("processing");
        try {
          const audio = new Blob(chunks, {
            type: recorder.mimeType.split(";")[0],
          });
          if (!audio.size) throw new Error("Запись пуста. Попробуйте снова.");
          if (audio.size > 10 * 1024 * 1024)
            throw new Error("Запись превышает 10 МБ.");
          const { text } = await transcribeAudio(audio, signal);
          if (!signal.aborted) onTranscript(text);
        } catch (cause) {
          if (!signal.aborted) {
            setError(
              cause instanceof Error
                ? cause.message
                : "Не удалось расшифровать запись.",
            );
          }
        } finally {
          finish();
        }
      };
      recorder.start();
      setStage("recording");
      recording.timer = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, recordingLimitMs);
    } catch {
      if (!signal.aborted)
        setError(
          "Не удалось включить микрофон. Проверьте разрешение браузера.",
        );
      finish();
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={
          stage === "permission" ||
          stage === "processing" ||
          (disabled && stage === "idle")
        }
        className="min-h-12 rounded-control border border-line px-4 font-semibold hover:border-ink-muted disabled:opacity-50"
        onClick={() => {
          const recorder = active.current?.recorder;
          if (recorder?.state === "recording") recorder.stop();
          else void start();
        }}
      >
        {stage === "recording" ? "Закончить запись" : "Диктовать"}
      </button>
      <span role="status" className="text-label text-ink-muted">
        {stage === "permission" && "Ожидаем доступ к микрофону…"}
        {stage === "recording" && "Идёт запись · до 1 минуты"}
        {stage === "processing" && "Распознаём речь…"}
      </span>
      {error && (
        <p role="alert" className="text-caption text-link">
          {error}
        </p>
      )}
    </div>
  );
}
