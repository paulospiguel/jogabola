import { Canvas } from "@react-three/fiber";
import {
  Component,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import { IntlProvider, useTranslations } from "use-intl";
import { Avatar, CameraControls, type Look } from "./Avatar";
import { Editor } from "./Editor";
import { messages } from "./messages";
import "./style.css";

const avatarIds = ["jb-001", "jb-002", "jb-003", "jb-004"] as const;
type AvatarId = (typeof avatarIds)[number];
interface AssetData {
  manifest: {
    id: string;
    version: string;
    model: string;
    thumbnail: string;
    quality: string;
    appearance: { skinColor: string; kitColor: string; trimColor: string };
  };
  quality: { triangles: number; bytes: number };
}

class PreviewBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function supportsWebGL() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function App({ asset }: { asset: AssetData }) {
  const t = useTranslations("Factory");
  const assetRoot = `./assets/${asset.manifest.id}`;
  const base = asset.manifest.appearance;
  const [look, setLook] = useState<Look>({
    jersey: base.kitColor,
    shorts: base.kitColor,
    socks: base.kitColor,
    skin: base.skinColor,
    trim: base.trimColor,
    hair: true,
    name: t("demoName"),
    number: "10",
    body: 0,
    jaw: 0,
    badge: null,
  });
  const [ready, setReady] = useState(false);
  const [canRender, setCanRender] = useState(supportsWebGL);
  const viewport = useRef<HTMLElement>(null);
  useEffect(() => {
    const container = viewport.current;
    const contextLost = () => setCanRender(false);
    container?.addEventListener("webglcontextlost", contextLost, true);
    return () =>
      container?.removeEventListener("webglcontextlost", contextLost, true);
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const [auto, setAuto] = useState(false);
  const [animate, setAnimate] = useState(false);
  const [cameraView, setCameraView] = useState({ angle: 0.22 });
  function view(angle: number) {
    setAuto(false);
    setCameraView({ angle });
  }

  const fallback = (
    <div className="preview-fallback">
      <img src={`${assetRoot}/${asset.manifest.thumbnail}`} alt={t("thumb")} />
      <output>{t("viewError")}</output>
    </div>
  );

  return (
    <div className="studio">
      <section className="viewer" aria-label={t("player")}>
        <div className="viewer-header">
          <h2>{t("player")}</h2>
          <span className="status">
            <i aria-hidden="true" />
            {t("review")}
          </span>
        </div>
        <figure
          ref={viewport}
          className="viewport"
          aria-label={t("figure")}
          data-ready={ready}
        >
          <PreviewBoundary fallback={fallback}>
            {canRender ? (
              <Canvas
                frameloop={auto || animate ? "always" : "demand"}
                dpr={[1, 1.75]}
                camera={{
                  fov: 34,
                  position: [0.8, 1.28, 3.55],
                  near: 0.1,
                  far: 20,
                }}
                gl={{ alpha: true, antialias: true }}
                fallback={fallback}
              >
                <hemisphereLight args={["#eef6ff", "#55504a", 1.5]} />
                <directionalLight position={[2, 3, 4]} intensity={2.25} />
                <directionalLight
                  position={[-2, 2, -3]}
                  intensity={1.6}
                  color="#c0ffe8"
                />
                <Suspense fallback={null}>
                  <Avatar
                    url={`${assetRoot}/${asset.manifest.model}`}
                    look={look}
                    animate={animate}
                    onReady={onReady}
                  />
                </Suspense>
                <CameraControls auto={auto} view={cameraView} />
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.017, 0]}>
                  <circleGeometry args={[0.68, 64]} />
                  <meshStandardMaterial color="#1e3434" roughness={0.96} />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.014, 0]}>
                  <ringGeometry args={[0.685, 0.69, 64]} />
                  <meshBasicMaterial color="#426158" />
                </mesh>
              </Canvas>
            ) : (
              fallback
            )}
          </PreviewBoundary>
          {canRender && !ready && (
            <output className="load-state">{t("loading")}</output>
          )}
        </figure>
        <div className="viewer-controls">
          <div className="button-group">
            <button className="press" onClick={() => view(0)}>
              {t("front")}
            </button>
            <button className="press" onClick={() => view(Math.PI)}>
              {t("back")}
            </button>
          </div>
          <div className="button-group">
            <button
              className="press"
              aria-pressed={auto}
              onClick={() => setAuto(!auto)}
            >
              {t("rotate")}
            </button>
            <button
              className="press"
              aria-pressed={animate}
              onClick={() => setAnimate(!animate)}
            >
              {t("animate")}
            </button>
          </div>
        </div>
        <footer className="viewer-footer">
          <span>
            {t("stats", {
              triangles: asset.quality.triangles,
              size: asset.quality.bytes / 1_000_000,
            })}
          </span>
          <a className="press" href={`${assetRoot}/${asset.manifest.quality}`}>
            {t("quality")}
          </a>
          <a
            className="press"
            href={`${assetRoot}/${asset.manifest.model}`}
            download={`${asset.manifest.id}.glb`}
          >
            {t("download")}
          </a>
          <a className="press" href={`${assetRoot}/manifest.json`}>
            {t("manifest")}
          </a>
        </footer>
      </section>

      <Editor look={look} setLook={setLook} showBack={() => view(Math.PI)} />
    </div>
  );
}

function Bootstrap() {
  const t = useTranslations("Factory");
  const [id, setId] = useState<AvatarId>(() => {
    const requested = new URLSearchParams(location.search).get("avatar");
    return avatarIds.find(id => id === requested) ?? "jb-001";
  });
  const [asset, setAsset] = useState<AssetData>();
  const current = asset?.manifest.id === id ? asset : undefined;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    async function read(file: string) {
      const response = await fetch(`./assets/${id}/${file}`, {
        signal: request.signal,
      });
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    }
    async function load() {
      const manifest: AssetData["manifest"] = await read("manifest.json");
      const quality: AssetData["quality"] = await read(manifest.quality);
      if (!request.signal.aborted) setAsset({ manifest, quality });
    }
    load().catch(() => {
      if (!request.signal.aborted) setFailed(true);
    });
    return () => request.abort();
  }, [id]);

  function selectAvatar(next: string) {
    const selection = avatarIds.find(id => id === next);
    if (!selection || selection === id) return;
    setFailed(false);
    setId(selection);
    const url = new URL(location.href);
    url.searchParams.set("avatar", selection);
    history.replaceState(null, "", url);
  }

  return (
    <main>
      <header className="masthead">
        <h1>{t("title")}</h1>
        <label className="avatar-select">
          {t("selectAvatar")}
          <select
            className="press"
            value={id}
            onChange={event => selectAvatar(event.target.value)}
          >
            {avatarIds.map((value, index) => (
              <option key={value} value={value}>
                {value.toUpperCase()} · {t(`player${index + 1}`)}
              </option>
            ))}
          </select>
        </label>
      </header>
      {current ? (
        <App key={id} asset={current} />
      ) : (
        <output>{t(failed ? "viewError" : "loading")}</output>
      )}
    </main>
  );
}

const requested = new URLSearchParams(location.search).get("lang");
const locale =
  requested === "en" || requested === "es" || requested === "fr"
    ? requested
    : "pt";
document.documentElement.lang = locale === "pt" ? "pt-PT" : locale;
const mount = document.getElementById("root");
if (!mount) throw new Error("Missing playground root");
createRoot(mount).render(
  <IntlProvider
    locale={locale === "pt" ? "pt-PT" : locale}
    messages={messages[locale]}
    timeZone="Europe/Lisbon"
  >
    <Bootstrap />
  </IntlProvider>,
);
