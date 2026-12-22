#!/bin/bash
# Liga e desliga o Caso Aberto. Nenhum comando daqui apaga os dados (nada usa "down -v").
set -euo pipefail
cd "$(dirname "$0")"

if command -v kiri >/dev/null 2>&1; then DC=(kiri compose); else DC=(docker compose); fi
[ -f .env ] && { set -a; . ./.env; set +a; }
PORTA="${PORTA_JOGO:-8080}"
USUARIO="${PG_USUARIO:-caso}"
BANCO="${PG_BANCO:-caso_aberto}"

descobrir_ip() {
  local placa ip=""
  placa="$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')" || true
  [ -n "$placa" ] && ip="$(ipconfig getifaddr "$placa" 2>/dev/null || true)"
  # Com VPN, a rota padrão é um túnel sem IP de casa: tenta as placas comuns.
  for p in en0 en1 en2 en3 en4 en5; do
    [ -n "$ip" ] && break
    ip="$(ipconfig getifaddr "$p" 2>/dev/null || true)"
  done
  echo "$ip"
}

gravar_ip() {
  local ip
  ip="$(descobrir_ip)"
  mkdir -p runtime
  if [ -z "$ip" ]; then
    echo "Não achei o IP desta máquina. Ela está no Wi-Fi ou no cabo?" >&2
    : > runtime/endereco.txt
    return 1
  fi
  echo "$ip" > runtime/endereco.txt
  echo "$ip"
}

backup() {
  mkdir -p backups
  local arquivo
  arquivo="backups/caso-aberto-$(date +%Y-%m-%d-%H%M%S).dump"
  "${DC[@]}" exec -T postgres pg_dump -U "$USUARIO" -d "$BANCO" -Fc > "$arquivo.parcial"
  "${DC[@]}" exec -T postgres pg_restore --list < "$arquivo.parcial" >/dev/null
  mv "$arquivo.parcial" "$arquivo"
  # Guarda só os 10 últimos (têm apelidos).
  ls -1t backups/caso-aberto-*.dump | tail -n +11 | while read -r velho; do rm -- "$velho"; done
  echo "Backup em $arquivo"
}

case "${1:-ajuda}" in
  iniciar)
    # Caso das partidas novas: ./jogo.sh iniciar teste-00 (padrão: CASO_PADRAO do .env, senão caso-01).
    [ -n "${2:-}" ] && export CASO_PADRAO="$2"
    CASO_PADRAO="${CASO_PADRAO:-caso-01}"
    [ -f "casos/$CASO_PADRAO/jogo/caso.json" ] || { echo "Não achei casos/$CASO_PADRAO/jogo/caso.json." >&2; exit 1; }
    export CASO_PADRAO
    ip="$(gravar_ip)" || ip="localhost"
    "${DC[@]}" up -d --build --wait
    echo
    echo "Caso das partidas novas: $CASO_PADRAO (as salvas continuam no caso delas)"
    echo "TV:       http://localhost:$PORTA/tv/"
    echo "Celulares: http://$ip:$PORTA/m/ (ou o QR code da TV)"
    echo "Teste no celular: http://$ip:$PORTA/saude"
    ;;
  ip)
    echo "Endereço do QR: http://$(gravar_ip):$PORTA. A TV troca o QR sozinha em alguns segundos."
    ;;
  parar)
    backup || echo "Não deu para fazer o backup (o banco está desligado?). Parando mesmo assim." >&2
    "${DC[@]}" stop
    ;;
  backup) backup ;;
  restaurar)
    [ -f "${2:-}" ] || { echo "Uso: ./jogo.sh restaurar backups/arquivo.dump" >&2; exit 1; }
    read -r -p "Isto troca todas as partidas de agora pelas do arquivo. Digite SIM para continuar: " r
    [ "$r" = "SIM" ] || { echo "Nada mudou."; exit 1; }
    "${DC[@]}" up -d --wait postgres
    "${DC[@]}" stop servidor
    backup
    "${DC[@]}" exec -T postgres pg_restore -U "$USUARIO" -d "$BANCO" --clean --if-exists --single-transaction < "$2"
    "${DC[@]}" start servidor
    echo "Restaurado."
    ;;
  estado) "${DC[@]}" ps ;;
  registros) "${DC[@]}" logs -f --tail 100 "${2:-servidor}" ;;
  *)
    cat <<'AJUDA'
./jogo.sh iniciar [caso]       descobre o IP, monta e liga tudo (caso padrão: caso-01)
./jogo.sh ip                   o IP da máquina mudou: atualiza o QR sem desligar
./jogo.sh parar                faz um backup e desliga (os dados ficam)
./jogo.sh backup               só o backup, em backups/
./jogo.sh restaurar ARQUIVO    volta um backup (faz outro antes)
./jogo.sh estado               o que está ligado
./jogo.sh registros [serviço]  mensagens do servidor, para achar erro
AJUDA
    ;;
esac
