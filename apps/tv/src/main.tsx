import { createRoot } from "react-dom/client";
import { App } from "./App";
import { EsbocoVisita } from "./Visita";
import { EsbocoRevelacao } from "./Revelacao";
import "./estilo.css";

const esboco = new URLSearchParams(location.search).get("esboco");

createRoot(document.getElementById("raiz")!).render(esboco === "visita" ? <EsbocoVisita /> : esboco === "revelacao" ? <EsbocoRevelacao /> : <App />);
