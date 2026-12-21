// Códigos e tokens. Sempre gerados aqui no servidor: a página dos celulares não tem crypto.randomUUID em http.
import { randomBytes, randomInt } from "node:crypto";

// Sem letras e números que se confundem (O/0, I/1/L, S/5, B/8, Z/2).
const LETRAS = "ACDEFGHJKMNPQRTUVWXY";
const LETRAS_E_NUMEROS = LETRAS + "34679";

const sortear = (alfabeto: string, n: number) => Array.from({ length: n }, () => alfabeto[randomInt(alfabeto.length)]).join("");

export const codigoDaSala = () => sortear(LETRAS, 4);
export const codigoDeVolta = () => sortear(LETRAS, 3) + sortear(LETRAS_E_NUMEROS, 3);
export const tokenDeAparelho = () => randomBytes(24).toString("base64url");
export const idOpaco = () => "r-" + randomBytes(9).toString("base64url");
