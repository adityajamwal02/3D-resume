import { Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import useViewportActivity from "../hooks/useViewportActivity";
import "./format-preview.css";

export type PreviewKind = "post" | "carousel" | "series" | "video";

/** Longest preview animation; hovering again sooner does not restart it. */
const PLAY_MS = 5000;

const slides = [
  "4,000 log lines. One real error.",
  "Why searching for “error” falls short",
  "How the tool finds the cause",
  "Try it on your last failed build",
];

const logRows = [72, 90, 58, 82, 66, 94, 50];
const CAUSE_ROW = 4;

function Log({ rows = logRows.length }: { rows?: number }) {
  return (
    <span className="mock-log">
      {logRows.slice(0, rows).map((width, index) => (
        <i
          key={index}
          className={index === CAUSE_ROW ? "is-cause" : undefined}
          style={{ width: `${width}%` }}
        />
      ))}
    </span>
  );
}

function Portrait({ size }: { size: number }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}aditya-topmate.webp`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
    />
  );
}

function Post({
  name,
  note,
  hook,
  children,
}: {
  name: string;
  note?: string;
  hook: string;
  children: ReactNode;
}) {
  return (
    <span className="mock-post">
      <span className="mock-author">
        <Portrait size={28} />
        <span>
          <b>{name}</b>
          {note && <small>{note}</small>}
        </span>
      </span>
      <span className="mock-hook">{hook}</span>
      <span className="mock-media">{children}</span>
    </span>
  );
}

const previews: Record<PreviewKind, { label: string; content: ReactNode }> = {
  post: {
    label:
      "Example post by Aditya Jamwal: The build failed at 2 AM. The log is 4,000 lines long. The image shows one line picked out of the log.",
    content: (
      <Post
        name="Aditya Jamwal"
        note="Example post"
        hook="The build failed at 2 AM. The log is 4,000 lines long."
      >
        <Log />
        <span className="mock-tag">Found it: line 2,318</span>
      </Post>
    ),
  },
  carousel: {
    label: `Example carousel with four slides: ${slides.join(" ")}`,
    content: (
      <span className="mock-track">
        {slides.map((slide, index) => (
          <span className="mock-slide" key={slide}>
            <small>
              {index + 1} / {slides.length}
            </small>
            <b>{slide}</b>
          </span>
        ))}
      </span>
    ),
  },
  series: {
    label:
      "Example of two linked posts. Post 1: Meet the tool that reads the log for you. Post 2: One failed build, from log to fix.",
    content: (
      <>
        <Post name="Post 1" hook="Meet the tool that reads the log for you.">
          <Log rows={5} />
        </Post>
        <span className="mock-link" />
        <Post name="Post 2" hook="One failed build, from log to fix.">
          <span className="mock-steps">
            <i>Log</i>
            <i>Cause</i>
            <i>Fix</i>
          </span>
        </Post>
      </>
    ),
  },
  video: {
    label:
      "Example video: a build log on screen with Aditya Jamwal in the corner. Subtitle: This is the line that broke the build.",
    content: (
      <span className="mock-video">
        <Log />
        <Portrait size={84} />
        <span className="mock-subtitle">
          This is the line that broke the build.
        </span>
        <span className="mock-player">
          <Play size={14} fill="currentColor" />
          <span className="mock-progress" />
        </span>
      </span>
    ),
  },
};

/** A small mock-up that plays once when it comes into view, then on hover. */
export default function FormatPreview({
  kind,
  idea,
}: {
  kind: PreviewKind;
  idea: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const { entered } = useViewportActivity(frame, "-15% 0px");
  const [run, setRun] = useState(0);
  const lastRun = useRef(0);
  const { label, content } = previews[kind];

  useEffect(() => {
    if (entered) lastRun.current = performance.now();
  }, [entered, run]);

  return (
    <figure className="format-preview">
      <div
        className="format-preview-frame"
        ref={frame}
        role="img"
        aria-label={label}
        onPointerEnter={(event) => {
          if (
            entered &&
            event.pointerType === "mouse" &&
            performance.now() - lastRun.current > PLAY_MS
          )
            setRun((value) => value + 1);
        }}
      >
        <div
          key={run}
          className={`mock mock-${kind}-frame`}
          data-playing={entered || undefined}
        >
          {content}
        </div>
      </div>
      <figcaption>
        <strong>Post idea</strong> {idea}
      </figcaption>
    </figure>
  );
}
