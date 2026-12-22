import { createRoot } from "react-dom/client";
import { App } from "./App";
import { EsbocoVisita } from "./Visita";
import { EsbocoInterrogatorio } from "./Interrogatorio";
import { EsbocoPromocao } from "./Registro";
import "./estilo.css";

// Esboços sem servidor: /m/?esboco=visita, /m/?esboco=interrogatorio e /m/?esboco=promocao (pasta, acusação e destaque).
const esboco = new URLSearchParams(location.search).get("esboco");

createRoot(document.getElementById("raiz")!).render(esboco === "visita" ? <EsbocoVisita /> : esboco === "interrogatorio" ? <EsbocoInterrogatorio /> : esboco === "promocao" ? <EsbocoPromocao /> : <App />);
