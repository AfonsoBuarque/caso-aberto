ALTER TYPE "public"."pausa" ADD VALUE 'guardada';--> statement-breakpoint
CREATE TABLE "pausa_voto" (
	"partida_id" uuid NOT NULL,
	"detetive_id" uuid NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pausa_voto_partida_id_detetive_id_pk" PRIMARY KEY("partida_id","detetive_id")
);
--> statement-breakpoint
ALTER TABLE "rodada" ALTER COLUMN "duracao_ms" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "rodada" ALTER COLUMN "termina_em" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "partida" ADD COLUMN "caso_dados" jsonb;--> statement-breakpoint
ALTER TABLE "pausa_voto" ADD CONSTRAINT "pausa_voto_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pausa_voto" ADD CONSTRAINT "pausa_voto_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;