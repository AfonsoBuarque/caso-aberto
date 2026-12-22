CREATE TABLE "senha_acao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partida_id" uuid NOT NULL,
	"rodada" integer NOT NULL,
	"tipo" text NOT NULL,
	"detetive_id" uuid,
	"palpite" text,
	"normal" text,
	"certa" boolean,
	"em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "senha_acao" ADD CONSTRAINT "senha_acao_partida_id_partida_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "senha_acao" ADD CONSTRAINT "senha_acao_detetive_id_detetive_id_fk" FOREIGN KEY ("detetive_id") REFERENCES "public"."detetive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "senha_acao_partida" ON "senha_acao" USING btree ("partida_id");--> statement-breakpoint
CREATE UNIQUE INDEX "senha_acao_palpite" ON "senha_acao" USING btree ("partida_id","rodada","normal") WHERE "senha_acao"."normal" is not null;