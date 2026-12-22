import { createRoot } from "react-dom/client";
import { App } from "./App";
import { EsbocoVisita } from "./Visita";
import { EsbocoInterrogatorio } from "./Interrogatorio";
import { EsbocoAparelho } from "./Aparelho";
import { EsbocoRevelacao } from "./Revelacao";
import { EsbocoMural } from "./mural/EsbocoMural";
import "./estilo.css";

const esboco = new URLSearchParams(location.search).get("esboco");

createRoot(document.getElementById("raiz")!).render(esboco === "visita" ? <EsbocoVisita /> : esboco === "interrogatorio" ? <EsbocoInterrogatorio /> : esboco === "aparelho" ? <EsbocoAparelho /> : esboco === "revelacao" ? <EsbocoRevelacao /> : esboco === "mural" ? <EsbocoMural /> : <App />);
