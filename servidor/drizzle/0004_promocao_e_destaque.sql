CREATE TABLE "destaque_voto" (
	"eleitor_id" uuid PRIMARY KEY NOT NULL,
	"partida_id" uuid NOT NULL,
	"alvo_id" uuid,
	"votado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "acusacao" ADD COLUMN "provas" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "acusacao" ADD COLUMN "ordem" integer;--> statement-breakpoint
ALTER TABLE "acusacao" ADD COLUMN "pistas_guardadas" smallint;--> statement-breakpoint
ALTER TABLE "partida" ADD COLUMN "ordem_registros" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "destaque_voto" ADD CONSTRAINT "destaque_voto_eleitor_id_detetive_id_fk" FOREIGN KEY ("eleitor_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destaque_voto" ADD CONSTRAINT "destaque_voto_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destaque_voto" ADD CONSTRAINT "destaque_voto_alvo_id_detetive_id_fk" FOREIGN KEY ("alvo_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "acusacao_ordem" ON "acusacao" USING btree ("partida_id","ordem");