CREATE TABLE "cuidado" (
	"partida_id" uuid NOT NULL,
	"ausente_id" uuid NOT NULL,
	"cuidador_id" uuid,
	"cuida_desde" timestamp with time zone,
	"proposto_id" uuid,
	"votos" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"proposto_em" timestamp with time zone,
	CONSTRAINT "cuidado_partida_id_ausente_id_pk" PRIMARY KEY("partida_id","ausente_id")
);
--> statement-breakpoint
CREATE TABLE "revisao_registro" (
	"detetive_id" uuid PRIMARY KEY NOT NULL,
	"partida_id" uuid NOT NULL,
	"respostas" jsonb NOT NULL,
	"ordem" integer NOT NULL,
	"registrada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"pistas_guardadas" smallint NOT NULL
);
--> statement-breakpoint
DROP INDEX "rodada_fase";--> statement-breakpoint
ALTER TABLE "acusacao" ADD COLUMN "tentativa" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "acusacao" DROP CONSTRAINT "acusacao_pkey";--> statement-breakpoint
ALTER TABLE "acusacao" ADD CONSTRAINT "acusacao_detetive_id_tentativa_pk" PRIMARY KEY("detetive_id","tentativa");--> statement-breakpoint
ALTER TABLE "cuidado" ADD CONSTRAINT "cuidado_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuidado" ADD CONSTRAINT "cuidado_ausente_id_detetive_id_fk" FOREIGN KEY ("ausente_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuidado" ADD CONSTRAINT "cuidado_cuidador_id_detetive_id_fk" FOREIGN KEY ("cuidador_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuidado" ADD CONSTRAINT "cuidado_proposto_id_detetive_id_fk" FOREIGN KEY ("proposto_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisao_registro" ADD CONSTRAINT "revisao_registro_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisao_registro" ADD CONSTRAINT "revisao_registro_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "revisao_registro_ordem" ON "revisao_registro" USING btree ("partida_id","ordem");--> statement-breakpoint
CREATE UNIQUE INDEX "rodada_aberta" ON "rodada" USING btree ("partida_id") WHERE "rodada"."terminou_em" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "rodada_fase" ON "rodada" USING btree ("partida_id","fase","numero") WHERE "rodada"."fase" <> 'acusacao';