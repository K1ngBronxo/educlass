import { useEffect, useRef, useState } from "react";
type Props = { onRun: (on: boolean) => void };
export function Reader({ seed, onRun }: Props & { seed: string }) {
  const [text, set] = useState(""),
    [status, tell] = useState("");
  const token = useRef(0);
  function stop() {
    token.current++;
    window.speechSynthesis?.cancel();
    onRun(false);
    tell("");
  }
  useEffect(() => {
    set(seed);
    tell("");
    return () => {
      token.current++;
      window.speechSynthesis?.cancel();
    };
  }, [seed]);
  function start() {
    if (!window.speechSynthesis) return tell("Speech is unavailable in this browser.");
    stop();
    const key = token.current;
    const chunks = text.trim().match(/[\s\S]{1,180}(?:\s|$)|[\s\S]{1,180}/g) ?? [];
    function say(i: number) {
      if (key !== token.current) return;
      if (i === chunks.length) return stop();
      const phrase = new SpeechSynthesisUtterance(chunks[i]);
      phrase.onend = () => say(i + 1);
      phrase.onerror = () => {
        if (key === token.current) {
          stop();
          tell("Check your device’s speech voices.");
        }
      };
      speechSynthesis.speak(phrase);
    }
    onRun(true);
    tell("Reading…");
    say(0);
  }
  return (
    <>
      <textarea
        aria-label="Text to read"
        rows={7}
        placeholder="Paste notes here"
        value={text}
        onChange={(e) => {
          stop();
          set(e.target.value);
        }}
      />
      <div className="flex gap-2">
        <button disabled={!text.trim()} onClick={start}>
          Read aloud
        </button>
        <button onClick={stop}>Stop</button>
      </div>
      <p role="status">{status} Uses your device’s speech service.</p>
    </>
  );
}
export function Timer({ onRun, onFinish }: Props & { onFinish: () => void }) {
  const [duration, choose] = useState(1500),
    [left, set] = useState(1500),
    [end, run] = useState(0);
  const callback = useRef(onRun);
  callback.current = onRun;
  useEffect(() => {
    if (!end) return;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      set(next);
      if (!next) {
        run(0);
        callback.current(false);
        onFinish();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [end]);
  function reset(n: number) {
    run(0);
    set(n);
    choose(n);
    onRun(false);
  }
  return (
    <>
      <div className="flex gap-2">
        {[1500, 300, 900].map((n) => (
          <button key={n} aria-pressed={duration === n} onClick={() => reset(n)}>
            {n / 60} min
          </button>
        ))}
      </div>
      <div
        className="mx-auto grid size-52 place-items-center rounded-full"
        style={{ background: "conic-gradient(var(--gold) " + (100 * left) / duration + "%, var(--wash) 0)" }}
      >
        <div className="grid size-48 place-items-center rounded-full bg-bg text-5xl tabular-nums">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </div>
      </div>
      <p role="status">{left ? (duration === 1500 ? "Focus session" : "Study break") : "Time’s up"}</p>
      <div className="flex gap-2">
        <button
          onClick={() => {
            if (!left) set(duration);
            run(end ? 0 : Date.now() + (left || duration) * 1000);
            onRun(!end);
          }}
        >
          {end ? "Pause" : "Start"}
        </button>
        <button onClick={() => reset(duration)}>Reset</button>
      </div>
    </>
  );
}
export function Sound({ onRun }: Props) {
  const audio = useRef<AudioContext | null>(null),
    gain = useRef<GainNode | null>(null);
  const [mode, set] = useState(""),
    [volume, level] = useState(0.2),
    [error, tell] = useState("");
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  function stop() {
    void audio.current?.close();
    audio.current = null;
    gain.current = null;
    set("");
    onRun(false);
  }
  async function play(name: string) {
    stop();
    tell("");
    try {
      const ctx = (audio.current = new AudioContext());
      const noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = name === "Rain" ? 5000 : name === "Waves" ? 850 : 320;
      const output = (gain.current = ctx.createGain());
      output.gain.value = volume;
      if (name === "Waves") {
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.12;
        const depth = ctx.createGain();
        depth.gain.value = 520;
        lfo.connect(depth).connect(filter.frequency);
        lfo.start();
      }
      src.connect(filter).connect(output).connect(ctx.destination);
      src.start();
      set(name);
      onRun(true);
      await ctx.resume();
    } catch {
      stop();
      tell("Audio is unavailable on this device.");
    }
  }
  return (
    <>
      <p>Choose a generated background sound. It keeps playing while you study.</p>
      {["Rain", "Waves", "Soft hum"].map((n) => (
        <button key={n} aria-pressed={mode === n} onClick={() => play(n)}>
          {n}
        </button>
      ))}
      <label>
        Volume
        <input
          type="range"
          min="0"
          max=".6"
          step=".01"
          value={volume}
          onChange={(e) => {
            level(+e.target.value);
            if (gain.current) gain.current.gain.value = +e.target.value;
          }}
        />
      </label>
      <button onClick={stop}>Stop</button>
      <p role="status">{error}</p>
    </>
  );
}
