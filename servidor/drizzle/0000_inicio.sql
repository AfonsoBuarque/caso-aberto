CREATE TYPE "public"."alvo_mural" AS ENUM('cartao', 'ligacao');--> statement-breakpoint
CREATE TYPE "public"."etiqueta" AS ENUM('mesma_pessoa', 'mesmo_lugar', 'mesmo_horario', 'nao_bate');--> statement-breakpoint
CREATE TYPE "public"."fase" AS ENUM('entrada', 'abertura', 'rodada_1', 'rodada_2', 'rodada_3', 'acusacao', 'revelacao', 'encerrada', 'abandonada');--> statement-breakpoint
CREATE TYPE "public"."motivo_delegado" AS ENUM('abertura', 'rodada', 'acusacao', 'pista');--> statement-breakpoint
CREATE TYPE "public"."papel_aparelho" AS ENUM('tv', 'celular');--> statement-breakpoint
CREATE TYPE "public"."pausa" AS ENUM('nao', 'tv_caiu', 'tecnica');--> statement-breakpoint
CREATE TYPE "public"."regras_versao" AS ENUM('v1', 'v2');--> statement-breakpoint
CREATE TYPE "public"."situacao_mesa" AS ENUM('ativa', 'saiu', 'assistindo');--> statement-breakpoint
CREATE TYPE "public"."via_compartilhamento" AS ENUM('botao', 'mural');--> statement-breakpoint
CREATE TABLE "acusacao" (
	"detetive_id" uuid PRIMARY KEY NOT NULL,
	"partida_id" uuid NOT NULL,
	"suspeito" text,
	"arma" text,
	"local" text,
	"atualizada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmada_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "aparelho" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"papel" "papel_aparelho" NOT NULL,
	"detetive_id" uuid,
	"token" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"substituido_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "delegado_fala" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"fala_id" text NOT NULL,
	"id_publico" text NOT NULL,
	"motivo" "motivo_delegado" NOT NULL,
	"pista" text,
	"enfileirada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"comecou_em" timestamp with time zone,
	"termina_em" timestamp with time zone,
	"arquivada_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "detetive" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"mesa" smallint NOT NULL,
	"apelido" text NOT NULL,
	"avatar" text NOT NULL,
	"situacao" "situacao_mesa" DEFAULT 'ativa' NOT NULL,
	"com_sinal" boolean DEFAULT true NOT NULL,
	"sem_sinal_desde" timestamp with time zone,
	"codigo_volta" text NOT NULL,
	"anotacoes" text DEFAULT '' NOT NULL,
	"entrou_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evidencia_entregue" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"evidencia_id" text NOT NULL,
	"rodada" smallint NOT NULL,
	"mesa_origem_id" uuid NOT NULL,
	"detentor_id" uuid NOT NULL,
	"liberada_em" timestamp with time zone,
	"compartilhada_em" timestamp with time zone,
	"compartilhada_por_id" uuid,
	"via" "via_compartilhamento",
	"conta_ponto" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jogada" (
	"partida_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"tipo" text NOT NULL,
	"autor_id" uuid,
	"aparelho_id" uuid,
	"id_cliente" bigint,
	"dados" jsonb,
	"resultado" jsonb,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jogada_partida_id_seq_pk" PRIMARY KEY("partida_id","seq")
);
--> statement-breakpoint
CREATE TABLE "mural_cartao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"item" text NOT NULL,
	"numero" smallint NOT NULL,
	"autor_id" uuid NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	"preso_em" timestamp with time zone DEFAULT now() NOT NULL,
	"removido_em" timestamp with time zone,
	"removido_por_id" uuid
);
--> statement-breakpoint
CREATE TABLE "mural_ligacao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"cartao_a_id" uuid NOT NULL,
	"cartao_b_id" uuid NOT NULL,
	"etiqueta" "etiqueta" NOT NULL,
	"autor_id" uuid NOT NULL,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"removida_em" timestamp with time zone,
	"removida_por_id" uuid,
	CONSTRAINT "mural_ligacao_ordem" CHECK ("mural_ligacao"."cartao_a_id" < "mural_ligacao"."cartao_b_id")
);
--> statement-breakpoint
CREATE TABLE "mural_pedido" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"alvo" "alvo_mural" NOT NULL,
	"alvo_id" uuid NOT NULL,
	"pedido_por_id" uuid NOT NULL,
	"pedido_em" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmado_por_id" uuid,
	"confirmado_em" timestamp with time zone,
	"cancelado_em" timestamp with time zone,
	CONSTRAINT "mural_pedido_dois_detetives" CHECK ("mural_pedido"."confirmado_por_id" is null or "mural_pedido"."confirmado_por_id" <> "mural_pedido"."pedido_por_id")
);
--> statement-breakpoint
CREATE TABLE "partida" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"codigo" text NOT NULL,
	"caso_id" text NOT NULL,
	"caso_versao" text NOT NULL,
	"regras_versao" "regras_versao" DEFAULT 'v1' NOT NULL,
	"fase" "fase" DEFAULT 'entrada' NOT NULL,
	"pausa" "pausa" DEFAULT 'nao' NOT NULL,
	"seq" integer DEFAULT 0 NOT NULL,
	"escala_tempo" real DEFAULT 1 NOT NULL,
	"caso_resolvido" boolean,
	"ultimo_pulso_em" timestamp with time zone,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"iniciada_em" timestamp with time zone,
	"encerrada_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "pontuacao" (
	"detetive_id" uuid PRIMARY KEY NOT NULL,
	"partida_id" uuid NOT NULL,
	"pts_suspeito" smallint NOT NULL,
	"pts_arma" smallint NOT NULL,
	"pts_local" smallint NOT NULL,
	"pts_dossie" smallint NOT NULL,
	"pts_caso_resolvido" smallint NOT NULL,
	"total" smallint NOT NULL,
	"acertou_tudo" boolean NOT NULL,
	"conta_na_maioria" boolean NOT NULL,
	"vencedor" boolean NOT NULL,
	"calculada_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pronto" (
	"rodada_id" uuid NOT NULL,
	"detetive_id" uuid NOT NULL,
	"partida_id" uuid NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pronto_rodada_id_detetive_id_pk" PRIMARY KEY("rodada_id","detetive_id")
);
--> statement-breakpoint
CREATE TABLE "rodada" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"fase" "fase" NOT NULL,
	"duracao_ms" integer NOT NULL,
	"comecou_em" timestamp with time zone DEFAULT now() NOT NULL,
	"termina_em" timestamp with time zone NOT NULL,
	"restante_ms_na_pausa" integer,
	"terminou_em" timestamp with time zone,
	"motivo_fim" text
);
--> statement-breakpoint
ALTER TABLE "acusacao" ADD CONSTRAINT "acusacao_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acusacao" ADD CONSTRAINT "acusacao_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aparelho" ADD CONSTRAINT "aparelho_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aparelho" ADD CONSTRAINT "aparelho_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delegado_fala" ADD CONSTRAINT "delegado_fala_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detetive" ADD CONSTRAINT "detetive_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia_entregue" ADD CONSTRAINT "evidencia_entregue_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia_entregue" ADD CONSTRAINT "evidencia_entregue_mesa_origem_id_detetive_id_fk" FOREIGN KEY ("mesa_origem_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia_entregue" ADD CONSTRAINT "evidencia_entregue_detentor_id_detetive_id_fk" FOREIGN KEY ("detentor_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia_entregue" ADD CONSTRAINT "evidencia_entregue_compartilhada_por_id_detetive_id_fk" FOREIGN KEY ("compartilhada_por_id") REFERENCES "public"."detetive"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jogada" ADD CONSTRAINT "jogada_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_cartao" ADD CONSTRAINT "mural_cartao_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_cartao" ADD CONSTRAINT "mural_cartao_autor_id_detetive_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_cartao" ADD CONSTRAINT "mural_cartao_removido_por_id_detetive_id_fk" FOREIGN KEY ("removido_por_id") REFERENCES "public"."detetive"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_ligacao" ADD CONSTRAINT "mural_ligacao_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_ligacao" ADD CONSTRAINT "mural_ligacao_cartao_a_id_mural_cartao_id_fk" FOREIGN KEY ("cartao_a_id") REFERENCES "public"."mural_cartao"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_ligacao" ADD CONSTRAINT "mural_ligacao_cartao_b_id_mural_cartao_id_fk" FOREIGN KEY ("cartao_b_id") REFERENCES "public"."mural_cartao"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_ligacao" ADD CONSTRAINT "mural_ligacao_autor_id_detetive_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_ligacao" ADD CONSTRAINT "mural_ligacao_removida_por_id_detetive_id_fk" FOREIGN KEY ("removida_por_id") REFERENCES "public"."detetive"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_pedido" ADD CONSTRAINT "mural_pedido_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_pedido" ADD CONSTRAINT "mural_pedido_pedido_por_id_detetive_id_fk" FOREIGN KEY ("pedido_por_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mural_pedido" ADD CONSTRAINT "mural_pedido_confirmado_por_id_detetive_id_fk" FOREIGN KEY ("confirmado_por_id") REFERENCES "public"."detetive"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pontuacao" ADD CONSTRAINT "pontuacao_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pontuacao" ADD CONSTRAINT "pontuacao_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pronto" ADD CONSTRAINT "pronto_rodada_id_rodada_id_fk" FOREIGN KEY ("rodada_id") REFERENCES "public"."rodada"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pronto" ADD CONSTRAINT "pronto_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pronto" ADD CONSTRAINT "pronto_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rodada" ADD CONSTRAINT "rodada_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "aparelho_token" ON "aparelho" USING btree ("token");--> statement-breakpoint
CREATE UNIQUE INDEX "aparelho_ativo_por_mesa" ON "aparelho" USING btree ("detetive_id") WHERE "aparelho"."substituido_em" is null;--> statement-breakpoint
CREATE INDEX "aparelho_partida" ON "aparelho" USING btree ("partida_id");--> statement-breakpoint
CREATE UNIQUE INDEX "delegado_fala_unica" ON "delegado_fala" USING btree ("partida_id","fala_id");--> statement-breakpoint
CREATE UNIQUE INDEX "detetive_mesa" ON "detetive" USING btree ("partida_id","mesa");--> statement-breakpoint
CREATE UNIQUE INDEX "detetive_apelido" ON "detetive" USING btree ("partida_id",lower("apelido"));--> statement-breakpoint
CREATE UNIQUE INDEX "detetive_codigo_volta" ON "detetive" USING btree ("partida_id","codigo_volta");--> statement-breakpoint
CREATE UNIQUE INDEX "evidencia_por_partida" ON "evidencia_entregue" USING btree ("partida_id","evidencia_id");--> statement-breakpoint
CREATE INDEX "evidencia_detentor" ON "evidencia_entregue" USING btree ("partida_id","detentor_id");--> statement-breakpoint
CREATE UNIQUE INDEX "jogada_idempotente" ON "jogada" USING btree ("aparelho_id","id_cliente");--> statement-breakpoint
CREATE UNIQUE INDEX "mural_item_preso" ON "mural_cartao" USING btree ("partida_id","item") WHERE "mural_cartao"."removido_em" is null;--> statement-breakpoint
CREATE INDEX "mural_cartao_partida" ON "mural_cartao" USING btree ("partida_id");--> statement-breakpoint
CREATE UNIQUE INDEX "mural_ligacao_unica" ON "mural_ligacao" USING btree ("cartao_a_id","cartao_b_id","etiqueta") WHERE "mural_ligacao"."removida_em" is null;--> statement-breakpoint
CREATE INDEX "mural_ligacao_partida" ON "mural_ligacao" USING btree ("partida_id");--> statement-breakpoint
CREATE INDEX "mural_pedido_partida" ON "mural_pedido" USING btree ("partida_id");--> statement-breakpoint
CREATE UNIQUE INDEX "partida_codigo_aberta" ON "partida" USING btree ("codigo") WHERE "partida"."fase" not in ('encerrada', 'abandonada');--> statement-breakpoint
CREATE INDEX "pronto_partida" ON "pronto" USING btree ("partida_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rodada_fase" ON "rodada" USING btree ("partida_id","fase");