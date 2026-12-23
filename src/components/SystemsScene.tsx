import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import type { SceneController } from "../scene/createSculptureScene";
import useViewportActivity from "../hooks/useViewportActivity";

const SECONDS_PER_SYSTEM = 11;

// Order matches the formations in createSculptureScene.
const systems = [
  {
    name: "Azure Resource Mover",
    company: "MICROSOFT",
    detail:
      "Each cube is an Azure resource, moving in order from one region to another.",
  },
  {
    name: "Cisco NVM Exporter",
    company: "CISCO",
    detail:
      "Scattered endpoints gather into batches and stream to Splunk, built for 150M+ endpoints.",
  },
  {
    name: "OpenAI Endpoint LB",
    company: "MICROSOFT",
    detail:
      "Requests leave the load balancer and spread across OpenAI model endpoints.",
  },
];

export default function SystemsScene() {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<SceneController | null>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [chosen, setChosen] = useState(false);
  const { active: visible } = useViewportActivity(host);

  useEffect(() => {
    const preferences = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onPreference = () => setPaused(preferences.matches);
    preferences.addEventListener("change", onPreference);
    return () => {
      preferences.removeEventListener("change", onPreference);
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);

  useEffect(() => {
    if (!visible || failed || controller.current) return;
    const element = host.current!;
    let cancelled = false;
    let frame = 0;
    let idle: number | undefined;
    let timer: number | undefined;
    const load = () => {
      if (cancelled || document.hidden) return;
      import("../scene/createSculptureScene")
        .then(({ createSystemScene }) => {
          if (cancelled) return;
          controller.current = createSystemScene(
            element,
            () => {
              setFailed(true);
              setReady(false);
            },
            window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          );
          setReady(true);
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            console.warn(
              "3D scene unavailable; keeping the accessible illustration.",
              error,
            );
            setFailed(true);
          }
        });
    };
    // Let the content paint before allocating the renderer, including on warm reloads.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (typeof window.requestIdleCallback === "function") {
          idle = window.requestIdleCallback(load, { timeout: 1000 });
        } else {
          timer = window.setTimeout(load, 0);
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [visible, failed]);

  useEffect(() => {
    controller.current?.select(active);
  }, [active, ready]);
  useEffect(() => {
    controller.current?.pause(paused);
  }, [paused, ready]);
  // Cycle through the systems until the visitor picks one.
  useEffect(() => {
    if (!ready || failed || paused || chosen || !visible) return;
    const timer = window.setTimeout(
      () => setActive((index) => (index + 1) % systems.length),
      SECONDS_PER_SYSTEM * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [ready, failed, paused, chosen, visible, active]);

  return (
    <div
      className={`systems-scene ${ready ? "scene-ready" : ""}`}
      data-scene-state={failed ? "unavailable" : ready ? "ready" : "deferred"}
    >
      {!ready && (
        <div className="scene-fallback" aria-hidden="true">
          <div className="system-block block-one" />
          <div className="system-block block-two" />
          <div className="system-block block-three" />
        </div>
      )}
      <div
        className="scene-canvas"
        ref={host}
        role="img"
        aria-label={`Animated 3D illustration of ${systems[active].name}. ${systems[active].detail}`}
      />
      <div className="scene-heading" aria-hidden="true">
        <span className="scene-cross">+</span> CONNECTED THINKING{" "}
        <span>AJ—01</span>
      </div>
      <div className="scene-interface">
        {/* Captions share one space so changing them never moves the panel. */}
        <div className="scene-captions" aria-live={chosen ? "polite" : "off"}>
          {systems.map((system, index) => (
            <div
              className="scene-caption"
              data-active={active === index}
              key={system.name}
            >
              <span>
                0{index + 1} / {system.company}
              </span>
              <p>{system.detail}</p>
            </div>
          ))}
        </div>
        <div className="scene-controls">
          <div
            className="layer-selector"
            role="group"
            aria-label="Systems I have built"
          >
            {systems.map((system, index) => (
              <button
                key={system.name}
                aria-pressed={active === index}
                onClick={() => {
                  setChosen(true);
                  setActive(index);
                }}
              >
                {system.name}
              </button>
            ))}
          </div>
          {ready && !failed && (
            <div className="scene-tools" aria-label="Scene controls">
              <button
                className="scene-tool"
                title="Rotate left"
                aria-label="Rotate left"
                onClick={() => controller.current?.rotate(-1)}
              >
                <ArrowLeft size={14} />
              </button>
              <button
                className="scene-tool"
                title={paused ? "Play animation" : "Pause animation"}
                aria-label={paused ? "Play animation" : "Pause animation"}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play size={14} /> : <Pause size={14} />}
              </button>
              <button
                className="scene-tool"
                title="Rotate right"
                aria-label="Rotate right"
                onClick={() => controller.current?.rotate(1)}
              >
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
