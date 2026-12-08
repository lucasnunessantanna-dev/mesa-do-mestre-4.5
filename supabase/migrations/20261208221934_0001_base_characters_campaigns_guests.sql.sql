/*
# Base schema: characters, campaigns, players, guest sessions

1. New Tables
- `characters`: player heroes, owned by a user_id; class, hp, mana, coins, clan.
- `campaigns`: game rooms created by a master; 4-digit join code, status, map position, scene.
- `campaign_players`: characters that joined a campaign, with hp/mana snapshot and backstory.
- `room_join_attempts`: rate-limit bookkeeping for join attempts (service role only).
- `guest_sessions`: hashed guest tokens with a rate key and expiry (service role only).
2. Functions (SECURITY DEFINER)
- `my_campaign_ids()`: campaigns where the caller is master or player.
- `create_character(p_name, p_class)`: validated hero creation with class stats.
- `create_campaign(p_name)`: creates a room with a unique 4-digit code.
- `join_campaign(p_code, p_character)`: validates code, capacity (max 6), ownership; rate limited.
- `leave_campaign(p_campaign)`: removes the caller from a room.
- `create_character_with_clan(p_name, p_class, p_clan)`: rolls a clan rarity and applies hp/mana bonus.
- `assign_player_clan()`: trigger copying clan from the character to the room entry.
- `create_guest_session(p_hash, p_rate_key)`: creates a guest session, max 20/hour per rate key.
3. Security
- RLS enabled on all tables.
- characters: owner-only SELECT for authenticated.
- campaigns / campaign_players: member read via my_campaign_ids().
- All mutating logic in SECURITY DEFINER functions; EXECUTE revoked from PUBLIC/anon.
4. Notes
- Recreates the drizzle migrations 0000 (+clan columns) of the original project on this empty database.
- Guest flow: server code calls guest_action with a hashed token; sessions live 30 days.
*/

CREATE TABLE public.characters (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80), class_id text NOT NULL CHECK(class_id IN ('guerreiro','mago','espadachim')), hp integer NOT NULL, mana integer NOT NULL, coins integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.characters TO authenticated; GRANT ALL ON public.characters TO service_role;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
CREATE POLICY characters_owner_read ON public.characters FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE INDEX characters_user_created ON public.characters(user_id,created_at DESC);
CREATE TABLE public.campaigns (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), master_id uuid NOT NULL, name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80), code text NOT NULL UNIQUE CHECK(code ~ '^[0-9]{4}$'), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.campaigns TO authenticated; GRANT ALL ON public.campaigns TO service_role;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE INDEX campaigns_master_created ON public.campaigns(master_id,created_at DESC);
CREATE TABLE public.campaign_players (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE, user_id uuid NOT NULL, character_id uuid NOT NULL REFERENCES public.characters(id), character_name text NOT NULL, class_id text NOT NULL, hp integer NOT NULL, mana integer NOT NULL, joined_at timestamptz NOT NULL DEFAULT now(), UNIQUE(campaign_id,user_id));
GRANT SELECT ON public.campaign_players TO authenticated; GRANT ALL ON public.campaign_players TO service_role;
ALTER TABLE public.campaign_players ENABLE ROW LEVEL SECURITY;
CREATE INDEX campaign_players_user_campaign ON public.campaign_players(user_id,campaign_id);
CREATE INDEX campaign_players_character ON public.campaign_players(character_id);
CREATE FUNCTION public.my_campaign_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT id FROM public.campaigns WHERE master_id=auth.uid() UNION SELECT campaign_id FROM public.campaign_players WHERE user_id=auth.uid() $$;
REVOKE EXECUTE ON FUNCTION public.my_campaign_ids() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.my_campaign_ids() TO authenticated,service_role;
CREATE POLICY campaigns_member_read ON public.campaigns FOR SELECT TO authenticated USING(id IN (select public.my_campaign_ids()));
CREATE POLICY campaign_players_member_read ON public.campaign_players FOR SELECT TO authenticated USING(campaign_id IN (select public.my_campaign_ids()));
CREATE TABLE public.room_join_attempts (user_id uuid PRIMARY KEY, attempted_at timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL DEFAULT 0);
GRANT ALL ON public.room_join_attempts TO service_role;
ALTER TABLE public.room_join_attempts ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.create_character(p_name text,p_class text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_id uuid; v_hp integer; v_mana integer; BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF; IF p_class='guerreiro' THEN v_hp:=120; v_mana:=35; ELSIF p_class='mago' THEN v_hp:=70; v_mana:=130; ELSIF p_class='arqueiro' THEN v_hp:=95; v_mana:=65; ELSE RAISE EXCEPTION 'Classe inválida.'; END IF; INSERT INTO public.characters(user_id,name,class_id,hp,mana) VALUES(auth.uid(),trim(p_name),p_class,v_hp,v_mana) RETURNING id INTO v_id; RETURN v_id; END $$;
REVOKE EXECUTE ON FUNCTION public.create_character(text,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.create_character(text,text) TO authenticated;
CREATE FUNCTION public.create_campaign(p_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_id uuid; v_code text; BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF; FOR i IN 1..100 LOOP v_code:=lpad(floor(random()*10000)::integer::text,4,'0'); BEGIN INSERT INTO public.campaigns(master_id,name,code) VALUES(auth.uid(),trim(p_name),v_code) RETURNING id INTO v_id; RETURN v_id; EXCEPTION WHEN unique_violation THEN CONTINUE; END; END LOOP; RAISE EXCEPTION 'Não foi possível gerar um código. Tente novamente.'; END $$;
REVOKE EXECUTE ON FUNCTION public.create_campaign(text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.create_campaign(text) TO authenticated;
CREATE FUNCTION public.join_campaign(p_code text,p_character uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_campaign public.campaigns; v_character public.characters; v_attempt public.room_join_attempts; BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
INSERT INTO public.room_join_attempts(user_id) VALUES(auth.uid()) ON CONFLICT DO NOTHING;
SELECT * INTO v_attempt FROM public.room_join_attempts WHERE user_id=auth.uid() FOR UPDATE;
IF v_attempt.attempted_at < now()-interval '1 minute' THEN UPDATE public.room_join_attempts SET attempts=0,attempted_at=now() WHERE user_id=auth.uid(); v_attempt.attempts:=0; END IF;
IF v_attempt.attempts>=10 THEN RETURN jsonb_build_object('error','Muitas tentativas. Aguarde um minuto.'); END IF;
UPDATE public.room_join_attempts SET attempts=attempts+1 WHERE user_id=auth.uid();
IF p_code !~ '^[0-9]{4}$' THEN RETURN jsonb_build_object('error','Informe um código de 4 dígitos.'); END IF;
SELECT * INTO v_character FROM public.characters WHERE id=p_character AND user_id=auth.uid(); IF NOT FOUND THEN RETURN jsonb_build_object('error','Escolha um personagem da sua conta.'); END IF;
SELECT * INTO v_campaign FROM public.campaigns WHERE code=p_code FOR UPDATE; IF NOT FOUND THEN RETURN jsonb_build_object('error','Campanha não encontrada. Confira o código.'); END IF;
IF v_campaign.master_id=auth.uid() THEN RETURN jsonb_build_object('error','Você já é o mestre desta campanha. Use outra conta para jogar.'); END IF;
IF EXISTS(SELECT 1 FROM public.campaign_players WHERE campaign_id=v_campaign.id AND user_id=auth.uid()) THEN RETURN jsonb_build_object('campaign_id',v_campaign.id); END IF;
IF (SELECT count(*) FROM public.campaign_players WHERE campaign_id=v_campaign.id)>=6 THEN RETURN jsonb_build_object('error','A sala está cheia: máximo de 6 jogadores.'); END IF;
INSERT INTO public.campaign_players(campaign_id,user_id,character_id,character_name,class_id,hp,mana) VALUES(v_campaign.id,auth.uid(),v_character.id,v_character.name,v_character.class_id,v_character.hp,v_character.mana);
RETURN jsonb_build_object('campaign_id',v_campaign.id); END $$;
REVOKE EXECUTE ON FUNCTION public.join_campaign(text,uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.join_campaign(text,uuid) TO authenticated;
CREATE FUNCTION public.leave_campaign(p_campaign uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF; PERFORM 1 FROM public.campaigns WHERE id=p_campaign FOR UPDATE; DELETE FROM public.campaign_players WHERE campaign_id=p_campaign AND user_id=auth.uid(); END $$;
REVOKE EXECUTE ON FUNCTION public.leave_campaign(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.leave_campaign(uuid) TO authenticated;
ALTER TABLE public.characters ADD COLUMN clan text;
ALTER TABLE public.campaign_players ADD COLUMN clan text;
ALTER TABLE public.characters DROP CONSTRAINT IF EXISTS characters_class_id_check;
ALTER TABLE public.characters ADD CONSTRAINT characters_class_id_check CHECK (class_id IN ('guerreiro','mago','espadachim','arqueiro'));
ALTER TABLE public.characters ADD CONSTRAINT characters_clan_check CHECK (clan IN ('lobo_cinzento','lua_prateada','chama_rubra','viking','bruxo','cacador','bardo','curandeiro','druida','dragao','elemental','vampiro'));
ALTER TABLE public.campaign_players ADD CONSTRAINT campaign_players_clan_check CHECK (clan IN ('lobo_cinzento','lua_prateada','chama_rubra','viking','bruxo','cacador','bardo','curandeiro','druida','dragao','elemental','vampiro'));
CREATE FUNCTION public.create_character_with_clan(p_name text,p_class text,p_clan text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_id uuid; v_roll double precision; v_clan text; v_mult numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  v_id := public.create_character(p_name,p_class);
  v_roll := random();
  IF v_roll < 0.05 THEN
    v_clan := (ARRAY['dragao','elemental','vampiro'])[1+floor(random()*3)::int]; v_mult := 1.35;
  ELSIF v_roll < 0.30 THEN
    v_clan := CASE p_class WHEN 'guerreiro' THEN 'bardo' WHEN 'mago' THEN 'curandeiro' ELSE 'druida' END; v_mult := 1.20;
  ELSE
    v_clan := CASE p_class WHEN 'guerreiro' THEN 'viking' WHEN 'mago' THEN 'bruxo' ELSE 'cacador' END; v_mult := 1.10;
  END IF;
  UPDATE public.characters SET clan=v_clan, hp=round(hp*v_mult), mana=round(mana*v_mult) WHERE id=v_id AND user_id=auth.uid();
  RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.create_character_with_clan(text,text,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.create_character_with_clan(text,text,text) TO authenticated;
CREATE FUNCTION public.assign_player_clan() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN SELECT clan INTO NEW.clan FROM public.characters WHERE id=NEW.character_id; RETURN NEW; END $$;
REVOKE EXECUTE ON FUNCTION public.assign_player_clan() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER campaign_player_clan BEFORE INSERT ON public.campaign_players FOR EACH ROW EXECUTE FUNCTION public.assign_player_clan();
CREATE TABLE public.guest_sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'), rate_key text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days');
GRANT ALL ON public.guest_sessions TO service_role;
ALTER TABLE public.guest_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX guest_sessions_rate_created_idx ON public.guest_sessions(rate_key,created_at);
CREATE FUNCTION public.create_guest_session(p_hash text,p_rate_key text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_id uuid; BEGIN PERFORM pg_advisory_xact_lock(hashtextextended(p_rate_key,0)); IF (SELECT count(*) FROM public.guest_sessions WHERE rate_key=p_rate_key AND created_at>now()-interval '1 hour')>=20 THEN RAISE EXCEPTION 'Muitas sessões. Tente mais tarde.'; END IF; INSERT INTO public.guest_sessions(token_hash,rate_key) VALUES(p_hash,p_rate_key) RETURNING id INTO v_id; RETURN v_id; END $$;
REVOKE ALL ON FUNCTION public.create_guest_session(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_guest_session(text,text) TO service_role;