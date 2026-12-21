import { createRoot } from "react-dom/client";
import { App } from "./App";
import { EsbocoVisita } from "./Visita";
import { EsbocoPromocao } from "./Registro";
import "./estilo.css";

// Esboços sem servidor: /m/?esboco=visita e /m/?esboco=promocao (pasta, acusação e destaque).
const esboco = new URLSearchParams(location.search).get("esboco");

createRoot(document.getElementById("raiz")!).render(esboco === "visita" ? <EsbocoVisita /> : esboco === "promocao" ? <EsbocoPromocao /> : <App />);
