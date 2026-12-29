"use client";
import { useRef, useState } from "react";
import { howToEarn, isEarned, type Look, type Part, PART_IDS, PARTS, readLook, writeLook } from "@/lib/avatar";
import { saveProfile, useProfile, useSession } from "@/lib/session";
import { call, useLive } from "@/lib/together";
import { useAll } from "@/lib/vault";
import { Face } from "./face";
import { Camera } from "./icons";
import { Button, Problem } from "./ui";

const TITLES: Record<Part, string> = {
  skin: "Skin", hair: "Hair", tint: "Hair colour", eyes: "Eyes", brows: "Brows", nose: "Nose", mouth: "Mouth",
  mark: "Details", glasses: "Glasses", outfit: "Clothes", extra: "Extras", back: "Background", frame: "Frame",
};
const LISTS: Part[] = ["skin", "hair", "tint", "eyes", "brows", "nose", "mouth", "mark", "glasses", "outfit", "extra", "back", "frame"];

/** The signed-in person's own face. */
export function MyFace({ className }: { className?: string }) {
  const { avatar, photo } = useProfile();
  const { session } = useSession();
  // eslint-disable-next-line @next/next/no-img-element -- a small picture kept in their own notes, not on a server
  if (photo) return <img src={photo} alt="" className={`shrink-0 rounded-full object-cover ${className ?? "size-11"}`} />;
  return <Face code={avatar} seed={session?.uid ?? ""} className={className} />;
}

/** Cuts the middle square out and makes it small. Drawing it again also drops the place and time phones hide in photos. */
async function smallPhoto(file: File): Promise<string> {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 256, 256);
  g.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, 256, 256);
  picture.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

function OwnPhoto() {
  const { photo } = useProfile();
  const picker = useRef<HTMLInputElement>(null);
  const [problem, warn] = useState("");
  return (
    <div className="mt-6 border-t border-line pt-5">
      <h3 className="text-[19px]">Use your own photo</h3>
      <p className="mt-1 text-[15px] text-ink-2">Only you see your photo. Friends, classes and leaderboards always see your avatar.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {photo && <MyFace className="size-14" />}
        <Button look="soft" onClick={() => picker.current?.click()}>
          <Camera className="size-5" /> {photo ? "Change photo" : "Choose a photo"}
        </Button>
        {photo && (
          <Button look="plain" onClick={() => saveProfile({ photo: "" })}>
            Remove photo
          </Button>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Your photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          warn("");
          if (file)
            smallPhoto(file).then(
              (photo) => saveProfile({ photo }),
              () => warn("We could not open that picture. Try a JPG or PNG."),
            );
        }}
      />
      {problem && <Problem text={problem} className="mt-3" />}
    </div>
  );
}

export function AvatarBuilder({ onDone }: { onDone: () => void }) {
  const { avatar, name } = useProfile();
  const { session, accounts } = useSession();
  const online = accounts && !!session && session.provider !== "guest";
  const arena = useLive<{ finished: number }>("arena", { scope: "world", subject: "maths", monthly: false }, 600_000, online);
  const earned = { answers: useAll("attempt").length, challenges: arena.data?.finished ?? 0 };
  const [look, set] = useState<Look>(() => readLook(avatar, session?.uid ?? ""));
  const [part, choose] = useState<Part>("hair");
  const [hint, tell] = useState("");
  const [busy, wait] = useState(false);

  function shuffle() {
    const next = { ...look };
    for (const p of PART_IDS) {
      if (p === "skin" || p === "frame") continue;
      const free = PARTS[p].map((_, i) => i).filter((i) => isEarned(p, i, earned));
      next[p] = free[Math.floor(Math.random() * free.length)];
    }
    next.mark = 0;
    set(next);
    tell("");
  }
  async function save() {
    wait(true);
    const code = writeLook(look);
    saveProfile({ avatar: code });
    // The server has the last word on what is earned. If it cannot be reached, Together sends this later.
    if (online)
      await call<string>("hello", { name, avatar: code })
        .then((kept) => kept && kept !== code && saveProfile({ avatar: kept }))
        .catch(() => {});
    onDone();
  }

  return (
    <div>
      <div className="flex flex-col items-center gap-3">
        <Face look={look} className="size-40" label="Your avatar" />
        <Button look="soft" onClick={shuffle}>
          Surprise me
        </Button>
      </div>
      <div className="-mx-6 mt-5 flex gap-2 overflow-x-auto px-6 py-1 [scrollbar-width:none] sm:-mx-8 sm:px-8" role="group" aria-label="Part to change">
        {LISTS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={part === p}
            onClick={() => {
              choose(p);
              tell("");
            }}
            className="press min-h-11 shrink-0 rounded-full bg-wash px-4 text-[15px] font-medium aria-pressed:bg-ink aria-pressed:text-bg"
          >
            {TITLES[p]}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2" role="group" aria-label={TITLES[part]}>
        {PARTS[part].map((label, i) => {
          const open = isEarned(part, i, earned);
          return (
            <button
              key={label}
              type="button"
              aria-pressed={look[part] === i}
              aria-disabled={!open}
              aria-label={open ? label : `${label}. Locked. ${howToEarn(part, i)}`}
              onClick={() => {
                if (!open) return tell(`${label}: ${howToEarn(part, i).toLowerCase()} to unlock this.`);
                tell("");
                set({ ...look, [part]: i });
              }}
              className="press grid content-start justify-items-center gap-1 rounded-2xl border border-transparent p-1.5 text-center text-[13px] leading-tight aria-pressed:border-ink aria-pressed:bg-wash"
            >
              <Face look={{ ...look, [part]: i }} className={`w-full max-w-20 ${open ? "" : "opacity-40 grayscale"}`} />
              <span className={open ? "" : "text-ink-3"}>{open ? label : "Locked"}</span>
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className={hint ? "mt-4 rounded-2xl bg-gold-wash px-4 py-3 text-[15px]" : "sr-only"}>
        {hint}
      </p>
      <Button size="lg" className="mt-5 w-full" disabled={busy} onClick={() => void save()}>
        {busy ? "Saving" : "Save avatar"}
      </Button>
      <OwnPhoto />
    </div>
  );
}
