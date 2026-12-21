import { lerConfig } from "./config.ts";
import { subirServidor } from "./servidor.ts";

const servidor = await subirServidor(lerConfig());

let saindo = false;
for (const sinal of ["SIGINT", "SIGTERM"] as const) {
  process.on(sinal, async () => {
    if (saindo) return;
    saindo = true;
    await servidor.parar();
    process.exit(0);
  });
}
