CREATE TABLE "pergunta_feita" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"pergunta_id" text NOT NULL,
	"rodada" integer NOT NULL,
	"ordem" smallint NOT NULL,
	"detetive_id" uuid,
	"mesa" smallint NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL,
	"termina_em" timestamp with time zone NOT NULL,
	"respondida_em" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "pergunta_feita" ADD CONSTRAINT "pergunta_feita_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pergunta_feita" ADD CONSTRAINT "pergunta_feita_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "pergunta_feita_pergunta" ON "pergunta_feita" USING btree ("partida_id","pergunta_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pergunta_feita_ordem" ON "pergunta_feita" USING btree ("partida_id","ordem");--> statement-breakpoint
CREATE UNIQUE INDEX "pergunta_feita_respondendo" ON "pergunta_feita" USING btree ("partida_id") WHERE "pergunta_feita"."respondida_em" is null;