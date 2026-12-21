ALTER TYPE "public"."via_compartilhamento" ADD VALUE 'visita';--> statement-breakpoint
CREATE TABLE "visita_acao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"rodada" integer NOT NULL,
	"lembranca_id" text NOT NULL,
	"tipo" text NOT NULL,
	"detetive_id" uuid,
	"item" text,
	"motivo" text,
	"mostrada_em" timestamp with time zone,
	"resolvida_em" timestamp with time zone,
	"resultado" text,
	"fala" text
);
--> statement-breakpoint
CREATE TABLE "visita_voto" (
	"partida_id" uuid NOT NULL,
	"detetive_id" uuid NOT NULL,
	"assunto" text NOT NULL,
	CONSTRAINT "visita_voto_partida_id_detetive_id_assunto_pk" PRIMARY KEY("partida_id","detetive_id","assunto")
);
--> statement-breakpoint
DROP INDEX "rodada_fase";--> statement-breakpoint
-- O índice do código compara com o tipo antigo: sai antes da troca e volta no fim.
DROP INDEX "partida_codigo_aberta";--> statement-breakpoint
ALTER TABLE "partida" ALTER COLUMN "fase" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "partida" ALTER COLUMN "fase" SET DEFAULT 'entrada';--> statement-breakpoint
ALTER TABLE "rodada" ALTER COLUMN "fase" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "partida" ADD COLUMN "rodada" integer;--> statement-breakpoint
ALTER TABLE "partida" ADD COLUMN "vez_mesa" smallint;--> statement-breakpoint
ALTER TABLE "partida" ADD COLUMN "apagada_em" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "rodada" ADD COLUMN "numero" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- "rodada_2" vira fase "rodada" com o número à parte.
UPDATE "partida" SET "rodada" = substring("fase" from 8)::integer, "fase" = 'rodada' WHERE "fase" LIKE 'rodada\_%';--> statement-breakpoint
UPDATE "rodada" SET "numero" = substring("fase" from 8)::integer, "fase" = 'rodada' WHERE "fase" LIKE 'rodada\_%';--> statement-breakpoint
ALTER TABLE "visita_acao" ADD CONSTRAINT "visita_acao_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visita_acao" ADD CONSTRAINT "visita_acao_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visita_voto" ADD CONSTRAINT "visita_voto_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visita_voto" ADD CONSTRAINT "visita_voto_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "visita_acao_partida" ON "visita_acao" USING btree ("partida_id");--> statement-breakpoint
CREATE UNIQUE INDEX "visita_acao_pendente" ON "visita_acao" USING btree ("partida_id") WHERE "visita_acao"."mostrada_em" is not null and "visita_acao"."resolvida_em" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "visita_acao_proposta" ON "visita_acao" USING btree ("partida_id") WHERE "visita_acao"."mostrada_em" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "rodada_fase" ON "rodada" USING btree ("partida_id","fase","numero");--> statement-breakpoint
CREATE UNIQUE INDEX "partida_codigo_aberta" ON "partida" USING btree ("codigo") WHERE "partida"."fase" not in ('encerrada', 'abandonada');--> statement-breakpoint
DROP TYPE "public"."fase";