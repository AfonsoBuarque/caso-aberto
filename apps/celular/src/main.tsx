import { createRoot } from "react-dom/client";
import { App } from "./App";
import { EsbocoVisita } from "./Visita";
import { EsbocoInterrogatorio } from "./Interrogatorio";
import { EsbocoPromocao } from "./Registro";
import { EsbocoAparelho } from "./Aparelho";
import "./estilo.css";

// Esboços sem servidor: /m/?esboco=visita, /m/?esboco=interrogatorio, /m/?esboco=aparelho e /m/?esboco=promocao (pasta, acusação e destaque).
const esboco = new URLSearchParams(location.search).get("esboco");

createRoot(document.getElementById("raiz")!).render(esboco === "visita" ? <EsbocoVisita /> : esboco === "interrogatorio" ? <EsbocoInterrogatorio /> : esboco === "aparelho" ? <EsbocoAparelho /> : esboco === "promocao" ? <EsbocoPromocao /> : <App />);
